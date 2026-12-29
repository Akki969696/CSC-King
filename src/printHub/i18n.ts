import type { Lang } from '../data/catalog';
import type { OrderStatus, PaymentStatus } from './types';

export function t(lang: Lang, mr: string, en: string): string {
  return lang === 'mr' ? mr : en;
}

export function getStatusLabel(status: OrderStatus, lang: Lang): string {
  switch (status) {
    case 'pending':
      return t(lang, 'प्रलंबित (Pending)', 'Pending');
    case 'accepted':
      return t(lang, 'स्वीकारले (Accepted)', 'Accepted');
    case 'printing':
      return t(lang, 'प्रिंटिंग सुरू (Printing)', 'Printing');
    case 'completed':
      return t(lang, 'पूर्ण झाले (Completed)', 'Completed');
    case 'cancelled':
      return t(lang, 'रद्द (Cancelled)', 'Cancelled');
  }
}

export function getStatusStyle(status: OrderStatus): string {
  switch (status) {
    case 'pending':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'accepted':
      return 'bg-blue-50 text-blue-800 border-blue-200';
    case 'printing':
      return 'bg-indigo-50 text-indigo-800 border-indigo-200';
    case 'completed':
      return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    case 'cancelled':
      return 'bg-red-50 text-red-800 border-red-200';
  }
}

export function getPaymentStatusLabel(status: PaymentStatus, lang: Lang): string {
  switch (status) {
    case 'unpaid':
      return t(lang, 'बाकी (Unpaid)', 'Unpaid');
    case 'partial':
      return t(lang, 'अंशतः भरले (Partial)', 'Partial');
    case 'pending_verification':
      return t(lang, 'UPI पडताळणी बाकी', 'Pending UPI Check');
    case 'paid':
      return t(lang, 'पूर्ण भरले (Paid)', 'Paid');
  }
}

export function getPaymentStatusStyle(status: PaymentStatus): string {
  switch (status) {
    case 'paid':
      return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    case 'partial':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'pending_verification':
      return 'bg-orange-50 text-orange-800 border-orange-200';
    case 'unpaid':
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `₹${safe.toLocaleString('en-IN', {
    minimumFractionDigits: safe % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDateTime(iso: string | undefined | null, lang: Lang): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(lang === 'mr' ? 'mr-IN' : 'en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
