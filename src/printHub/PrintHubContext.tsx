import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleProvider } from './firebase';
import { DEFAULT_PRINT_HUB_PRICING, DEFAULT_PRINT_HUB_SETTINGS } from './pricing';
import { checkAdminRoleDoc, fetchPublicPrintHubConfig, isUserPrintHubAdmin } from './service';
import type {
  DraftUploadFile,
  OrderDraftContextData,
  PrintHubOrder,
  PrintHubPricingConfig,
  PrintHubShopSettings,
} from './types';

function createDraftId(): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `ord_${Date.now()}_${rand}`;
}

interface PrintHubContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  signInWithGoogle: () => Promise<User | null>;
  logout: () => Promise<void>;
  pricing: PrintHubPricingConfig;
  settings: PrintHubShopSettings;
  configLoading: boolean;
  refreshConfig: () => Promise<void>;
  draft: OrderDraftContextData;
  setDraftFiles: React.Dispatch<React.SetStateAction<DraftUploadFile[]>>;
  updateDraftMeta: (partial: Partial<Omit<OrderDraftContextData, 'files'>>) => void;
  resetDraft: () => void;
  lastCreatedOrder: { order: PrintHubOrder; trackToken: string } | null;
  setLastCreatedOrder: (val: { order: PrintHubOrder; trackToken: string } | null) => void;
}

const PrintHubContext = createContext<PrintHubContextValue | null>(null);

export function PrintHubProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [adminDocFound, setAdminDocFound] = useState(false);

  const [pricing, setPricing] = useState<PrintHubPricingConfig>(DEFAULT_PRINT_HUB_PRICING);
  const [settings, setSettings] = useState<PrintHubShopSettings>(DEFAULT_PRINT_HUB_SETTINGS);
  const [configLoading, setConfigLoading] = useState(true);

  const [draftOrderId, setDraftOrderId] = useState<string>(createDraftId);
  const [files, setDraftFiles] = useState<DraftUploadFile[]>([]);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [preferredPaymentMethod, setPreferredPaymentMethod] = useState<'cash' | 'upi'>('cash');
  const [upiTransactionRef, setUpiTransactionRef] = useState('');
  const [lastCreatedOrder, setLastCreatedOrder] = useState<{
    order: PrintHubOrder;
    trackToken: string;
  } | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser && nextUser.emailVerified) {
        const hasAdmin = await checkAdminRoleDoc(nextUser);
        setAdminDocFound(hasAdmin);
      } else {
        setAdminDocFound(false);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const refreshConfig = useCallback(async () => {
    setConfigLoading(true);
    try {
      const cfg = await fetchPublicPrintHubConfig();
      setPricing(cfg.pricing);
      setSettings(cfg.settings);
    } finally {
      setConfigLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshConfig();
  }, [refreshConfig]);

  const signInWithGoogle = useCallback(async () => {
    const cred = await signInWithPopup(auth, googleProvider);
    if (cred.user && cred.user.emailVerified) {
      const hasAdmin = await checkAdminRoleDoc(cred.user);
      setAdminDocFound(hasAdmin);
    }
    return cred.user;
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
    setAdminDocFound(false);
  }, []);

  const updateDraftMeta = useCallback(
    (partial: Partial<Omit<OrderDraftContextData, 'files'>>) => {
      if (partial.draftOrderId !== undefined) setDraftOrderId(partial.draftOrderId);
      if (partial.customerName !== undefined) setCustomerName(partial.customerName);
      if (partial.customerPhone !== undefined) setCustomerPhone(partial.customerPhone);
      if (partial.notes !== undefined) setNotes(partial.notes);
      if (partial.preferredPaymentMethod !== undefined)
        setPreferredPaymentMethod(partial.preferredPaymentMethod);
      if (partial.upiTransactionRef !== undefined) setUpiTransactionRef(partial.upiTransactionRef);
    },
    []
  );

  const resetDraft = useCallback(() => {
    setDraftFiles((prev) => {
      prev.forEach((f) => {
        if (f.previewUrl.startsWith('blob:')) URL.revokeObjectURL(f.previewUrl);
      });
      return [];
    });
    setDraftOrderId(createDraftId());
    setNotes('');
    setUpiTransactionRef('');
  }, []);

  const isAdmin = isUserPrintHubAdmin(user, adminDocFound);

  return (
    <PrintHubContext.Provider
      value={{
        user,
        authReady,
        isAdmin,
        signInWithGoogle,
        logout,
        pricing,
        settings,
        configLoading,
        refreshConfig,
        draft: {
          draftOrderId,
          files,
          customerName,
          customerPhone,
          notes,
          preferredPaymentMethod,
          upiTransactionRef,
        },
        setDraftFiles,
        updateDraftMeta,
        resetDraft,
        lastCreatedOrder,
        setLastCreatedOrder,
      }}
    >
      {children}
    </PrintHubContext.Provider>
  );
}

export function usePrintHub(): PrintHubContextValue {
  const ctx = useContext(PrintHubContext);
  if (!ctx) throw new Error('usePrintHub must be used within PrintHubProvider');
  return ctx;
}
