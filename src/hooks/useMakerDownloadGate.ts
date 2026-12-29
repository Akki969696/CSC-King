import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from '../printHub/firebase';
import {
  checkIsMakerOwnerOrAdmin,
  fetchMyMakerPayments,
  markMakerPaymentConsumed,
  subscribeMyMakerPayments,
  type MakerDownloadPaymentRecord,
} from '../services/makerPaymentService';
import type { MakerDownloadFormat, PaidMakerToolId } from '../utils/makerDownloadGate';

export interface UseMakerDownloadGateResult {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  checkingAccess: boolean;
  modalOpen: boolean;
  pendingFormat: MakerDownloadFormat;
  payments: MakerDownloadPaymentRecord[];
  approvedPayment: MakerDownloadPaymentRecord | null;
  pendingPayment: MakerDownloadPaymentRecord | null;
  rejectedPayment: MakerDownloadPaymentRecord | null;
  requestDownload: (
    format: MakerDownloadFormat,
    executeFn: () => void | Promise<void>
  ) => Promise<void>;
  executeApprovedDownload: () => Promise<void>;
  closeModal: () => void;
  refreshPayments: () => Promise<void>;
}

export function useMakerDownloadGate(toolId: PaidMakerToolId): UseMakerDownloadGateResult {
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingAccess, setCheckingAccess] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [pendingFormat, setPendingFormat] = useState<MakerDownloadFormat>('pdf');
  const [payments, setPayments] = useState<MakerDownloadPaymentRecord[]>([]);

  const pendingActionRef = useRef<(() => void | Promise<void>) | null>(null);

  useEffect(() => {
    let active = true;
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      if (!active) return;
      setUser(nextUser);
      if (nextUser) {
        const admin = await checkIsMakerOwnerOrAdmin(nextUser);
        if (!active) return;
        setIsAdmin(admin);
      } else {
        setIsAdmin(false);
        setPayments([]);
      }
      setAuthReady(true);
    });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  // Subscribe live only while the payment modal is open for a signed-in non-admin user
  useEffect(() => {
    if (!modalOpen || !user || isAdmin) return;
    const unsub = subscribeMyMakerPayments(
      user.uid,
      toolId,
      (records) => {
        setPayments(records);
      },
      () => {
        // Ignore transient listener errors while waiting for status updates
      }
    );
    return () => unsub();
  }, [modalOpen, user, isAdmin, toolId]);

  const approvedPayment =
    payments.find((p) => p.status === 'paid' && !p.consumed) || null;
  const pendingPayment =
    !approvedPayment ? payments.find((p) => p.status === 'pending_verification') || null : null;
  const rejectedPayment =
    !approvedPayment && !pendingPayment
      ? payments.find((p) => p.status === 'rejected') || null
      : null;

  const refreshPayments = useCallback(async () => {
    if (!user || isAdmin) return;
    setCheckingAccess(true);
    try {
      const records = await fetchMyMakerPayments(user.uid, toolId);
      setPayments(records);
    } catch {
      // Keep existing state on read failure
    } finally {
      setCheckingAccess(false);
    }
  }, [user, isAdmin, toolId]);

  const consumeAndRun = useCallback(
    async (payment: MakerDownloadPaymentRecord, fn: () => void | Promise<void>) => {
      await markMakerPaymentConsumed(payment.id);
      setPayments((prev) =>
        prev.map((item) => (item.id === payment.id ? { ...item, consumed: true } : item))
      );
      setModalOpen(false);
      pendingActionRef.current = null;
      await fn();
    },
    []
  );

  const requestDownload = useCallback(
    async (format: MakerDownloadFormat, executeFn: () => void | Promise<void>) => {
      setPendingFormat(format);
      pendingActionRef.current = executeFn;

      const currentUser = auth.currentUser;
      if (currentUser && currentUser.emailVerified) {
        setCheckingAccess(true);
        try {
          const admin = await checkIsMakerOwnerOrAdmin(currentUser);
          setIsAdmin(admin);
          if (admin) {
            pendingActionRef.current = null;
            await executeFn();
            return;
          }
          const records = await fetchMyMakerPayments(currentUser.uid, toolId);
          setPayments(records);
          const unconsumed = records.find((p) => p.status === 'paid' && !p.consumed);
          if (unconsumed) {
            await consumeAndRun(unconsumed, executeFn);
            return;
          }
        } catch {
          // Open modal safely if Firestore check fails
        } finally {
          setCheckingAccess(false);
        }
      }

      setModalOpen(true);
    },
    [toolId, consumeAndRun]
  );

  const executeApprovedDownload = useCallback(async () => {
    const fn = pendingActionRef.current;
    if (!fn) {
      setModalOpen(false);
      return;
    }
    if (isAdmin) {
      setModalOpen(false);
      pendingActionRef.current = null;
      await fn();
      return;
    }
    const unconsumed = payments.find((p) => p.status === 'paid' && !p.consumed);
    if (!unconsumed) return;
    setCheckingAccess(true);
    try {
      await consumeAndRun(unconsumed, fn);
    } finally {
      setCheckingAccess(false);
    }
  }, [isAdmin, payments, consumeAndRun]);

  const closeModal = useCallback(() => {
    setModalOpen(false);
  }, []);

  return {
    user,
    authReady,
    isAdmin,
    checkingAccess,
    modalOpen,
    pendingFormat,
    payments,
    approvedPayment,
    pendingPayment,
    rejectedPayment,
    requestDownload,
    executeApprovedDownload,
    closeModal,
    refreshPayments,
  };
}
