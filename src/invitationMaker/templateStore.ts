import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { auth, db } from '../printHub/firebase';
import { BUILT_IN_INVITATION_TEMPLATES } from './templates';
import type { InvitationTemplate } from './types';

const CUSTOM_TEMPLATES_STORAGE_KEY = 'randivewadi_invitation_custom_templates_v1';

export function loadLocalCustomTemplates(): InvitationTemplate[] {
  try {
    const raw = localStorage.getItem(CUSTOM_TEMPLATES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is InvitationTemplate =>
        Boolean(item && typeof item.id === 'string' && typeof item.categoryId === 'string')
    );
  } catch {
    return [];
  }
}

export function saveLocalCustomTemplates(list: InvitationTemplate[]): void {
  try {
    localStorage.setItem(CUSTOM_TEMPLATES_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Loads all templates (150 built-in + any admin-added custom templates from Firestore or local cache).
 */
export async function loadAllInvitationTemplates(): Promise<InvitationTemplate[]> {
  const localCustom = loadLocalCustomTemplates();
  let remoteCustom: InvitationTemplate[] = [];

  try {
    const snap = await getDocs(collection(db, 'invitationCustomTemplates'));
    remoteCustom = snap.docs
      .map((d) => {
        const data = d.data() as Partial<InvitationTemplate>;
        if (!data.categoryId || !data.nameMr || !data.palette) return null;
        return {
          ...data,
          id: d.id,
          isCustom: true,
        } as InvitationTemplate;
      })
      .filter((t): t is InvitationTemplate => t !== null);
  } catch {
    // Gracefully fall back to local custom templates when offline or rules not yet updated
  }

  const customMap = new Map<string, InvitationTemplate>();
  for (const t of localCustom) customMap.set(t.id, t);
  for (const t of remoteCustom) customMap.set(t.id, t);

  const mergedCustom = Array.from(customMap.values());
  if (remoteCustom.length > 0) {
    saveLocalCustomTemplates(mergedCustom);
  }

  return [...mergedCustom, ...BUILT_IN_INVITATION_TEMPLATES];
}

export async function saveAdminCustomTemplate(
  template: InvitationTemplate
): Promise<{ syncedToCloud: boolean }> {
  const stamped: InvitationTemplate = {
    ...template,
    isCustom: true,
    createdAt: template.createdAt || new Date().toISOString(),
  };

  const existing = loadLocalCustomTemplates().filter((t) => t.id !== stamped.id);
  saveLocalCustomTemplates([stamped, ...existing]);

  let syncedToCloud = false;
  if (auth.currentUser) {
    try {
      await setDoc(doc(db, 'invitationCustomTemplates', stamped.id), {
        ...stamped,
        updatedBy: auth.currentUser.email || auth.currentUser.uid,
        updatedAt: serverTimestamp(),
      });
      syncedToCloud = true;
    } catch {
      // Keep local copy even if cloud sync requires admin login
    }
  }

  return { syncedToCloud };
}

export async function deleteAdminCustomTemplate(templateId: string): Promise<void> {
  const remaining = loadLocalCustomTemplates().filter((t) => t.id !== templateId);
  saveLocalCustomTemplates(remaining);

  if (auth.currentUser) {
    try {
      await deleteDoc(doc(db, 'invitationCustomTemplates', templateId));
    } catch {
      // Ignore remote delete error if local-only
    }
  }
}
