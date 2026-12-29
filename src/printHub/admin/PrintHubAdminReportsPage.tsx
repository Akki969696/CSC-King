import React, { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import type { Lang } from '../../data/catalog';
import { formatDateTime, formatINR, t } from '../i18n';
import { PrintHubAdminLayout } from './PrintHubAdminLayout';
import { usePrintHubAdminData } from './usePrintHubAdminData';

interface Props {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
}

export function PrintHubAdminReportsPage({ lang, onChangeLang }: Props) {
  const { orders, payments, syncing, runSync } = usePrintHubAdminData();
  const [period, setPeriod] = useState<'daily' | 'monthly' | 'all'>('monthly');

  const filtered = useMemo(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();
    const d = now.getDate();

    const matchesDate = (iso: string) => {
      if (period === 'all') return true;
      const dt = new Date(iso);
      if (period === 'monthly') return dt.getFullYear() === y && dt.getMonth() === m;
      return dt.getFullYear() === y && dt.getMonth() === m && dt.getDate() === d;
    };

    const periodOrders = orders.filter((o) => o.status !== 'cancelled' && matchesDate(o.createdAt));
    const periodPayments = payments.filter((p) => matchesDate(p.createdAt));

    let totalSales = 0;
    let pendingDues = 0;
    let totalPages = 0;
    let bwPages = 0;
    let colorPages = 0;

    for (const o of periodOrders) {
      totalSales += o.totalAmount;
      pendingDues += o.balanceDue;
      totalPages += o.totalPrintablePages;
      bwPages += o.bwPages;
      colorPages += o.colorPages;
    }

    let cashCollection = 0;
    let upiCollection = 0;
    for (const p of periodPayments) {
      if (p.status === 'paid' || p.status === 'verified') {
        if (p.method === 'upi') upiCollection += p.amount;
        else cashCollection += p.amount;
      }
    }

    return {
      periodOrders,
      totalSales: Math.round(totalSales * 100) / 100,
      cashCollection: Math.round(cashCollection * 100) / 100,
      upiCollection: Math.round(upiCollection * 100) / 100,
      pendingDues: Math.round(pendingDues * 100) / 100,
      totalPages,
      bwPages,
      colorPages,
    };
  }, [orders, payments, period]);

  const bwPct = filtered.totalPages > 0 ? Math.round((filtered.bwPages / filtered.totalPages) * 100) : 0;
  const colorPct = filtered.totalPages > 0 ? 100 - bwPct : 0;

  const handleExportCsv = () => {
    const header = [
      'Order Number',
      'Date',
      'Customer Name',
      'Phone',
      'Status',
      'Total Pages',
      'BW Pages',
      'Color Pages',
      'Total Amount (INR)',
      'Amount Paid (INR)',
      'Balance Due (INR)',
      'Payment Method',
      'Payment Status',
      'UPI Ref',
    ];
    const escapeCell = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = filtered.periodOrders.map((o) =>
      [
        o.orderNumber,
        o.createdAt,
        o.customerName,
        o.customerPhone,
        o.status,
        o.totalPrintablePages,
        o.bwPages,
        o.colorPages,
        o.totalAmount,
        o.amountPaid,
        o.balanceDue,
        o.paymentMethod,
        o.paymentStatus,
        o.upiTransactionRef || '',
      ]
        .map(escapeCell)
        .join(',')
    );

    const csvContent = [header.map(escapeCell).join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `PRINT-HUB-Report-${period}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <PrintHubAdminLayout
      lang={lang}
      onChangeLang={onChangeLang}
      titleMr="अहवाल व निर्यात (Reports)"
      titleEn="Sales & Print Reports"
      onSync={() => void runSync()}
      syncing={syncing}
    >
      <div className="space-y-6">
        {/* Controls Row */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 no-print">
          <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200">
            {[
              { id: 'daily' as const, mr: 'आजचा (Daily)', en: 'Daily (Today)' },
              { id: 'monthly' as const, mr: 'मासिक (Monthly)', en: 'Monthly' },
              { id: 'all' as const, mr: 'संपूर्ण (All Time)', en: 'All Time' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPeriod(tab.id)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                  period === tab.id ? 'bg-[#0B1F3A] text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {lang === 'mr' ? tab.mr : tab.en}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0B1F3A] hover:bg-[#132E54] text-white text-xs font-bold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t(lang, 'CSV डाउनलोड', 'Export CSV')}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs font-bold cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{t(lang, 'PDF प्रिंट अहवाल', 'Printable PDF Report')}</span>
            </button>
          </div>
        </div>

        {/* Printable Report Header */}
        <div className="hidden print:block border-b-2 border-[#0B1F3A] pb-3 mb-4">
          <h1 className="font-display text-2xl font-extrabold text-[#0B1F3A]">
            PRINT HUB — {period.toUpperCase()} Report
          </h1>
          <p className="text-xs text-slate-600">
            CSC King, रणदिवेवाडी · Generated {new Date().toLocaleString()}
          </p>
        </div>

        {/* Summary Metrics Grid */}
        <section className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500">{t(lang, 'एकूण ऑर्डर्स', 'Orders Count')}</p>
            <p className="font-mono text-2xl font-extrabold text-[#0B1F3A] mt-1 tabular-nums">
              {filtered.periodOrders.length}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500">{t(lang, 'एकूण विक्री मूल्य', 'Total Billed Revenue')}</p>
            <p className="font-mono text-2xl font-extrabold text-[#EA580C] mt-1 tabular-nums">
              {formatINR(filtered.totalSales)}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500">{t(lang, 'येणे बाकी (Pending)', 'Pending Payments')}</p>
            <p className="font-mono text-2xl font-extrabold text-amber-700 mt-1 tabular-nums">
              {formatINR(filtered.pendingDues)}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500">{t(lang, 'रोख संकलन (Cash)', 'Cash Collection')}</p>
            <p className="font-mono text-2xl font-extrabold text-emerald-700 mt-1 tabular-nums">
              {formatINR(filtered.cashCollection)}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500">{t(lang, 'UPI संकलन', 'UPI Collection')}</p>
            <p className="font-mono text-2xl font-extrabold text-[#1D4ED8] mt-1 tabular-nums">
              {formatINR(filtered.upiCollection)}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs text-slate-500">{t(lang, 'एकूण प्रिंट पाने', 'Total Printed Pages')}</p>
            <p className="font-mono text-2xl font-extrabold text-[#0B1F3A] mt-1 tabular-nums">
              {filtered.totalPages}
            </p>
          </div>
        </section>

        {/* B&W vs Color Statistics Bar */}
        <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-sm font-bold text-[#0B1F3A]">
              {t(lang, 'B&W विरुद्ध Color प्रिंट आकडेवारी', 'B&W vs Color Page Statistics')}
            </h2>
            <p className="font-mono text-xs text-slate-600 tabular-nums">
              B&W: {filtered.bwPages} ({bwPct}%) · Color: {filtered.colorPages} ({colorPct}%)
            </p>
          </div>
          <div className="h-3.5 w-full bg-slate-100 rounded-full overflow-hidden flex">
            <div className="bg-[#0B1F3A] h-full transition-all" style={{ width: `${bwPct}%` }} />
            <div className="bg-[#EA580C] h-full transition-all" style={{ width: `${colorPct}%` }} />
          </div>
        </section>

        {/* Detailed Period Orders Table */}
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200">
            <h2 className="font-display text-sm font-bold text-[#0B1F3A]">
              {t(lang, 'तपशीलवार ऑर्डर यादी', 'Itemized Orders in Selected Period')}
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                  <th className="py-2.5 px-4 font-semibold">{t(lang, 'ऑर्डर नं.', 'Order #')}</th>
                  <th className="py-2.5 px-3 font-semibold">{t(lang, 'तारीख', 'Date')}</th>
                  <th className="py-2.5 px-3 font-semibold">{t(lang, 'ग्राहक', 'Customer')}</th>
                  <th className="py-2.5 px-3 font-semibold text-right">B&W / Color</th>
                  <th className="py-2.5 px-3 font-semibold text-right">{t(lang, 'एकूण', 'Total')}</th>
                  <th className="py-2.5 px-3 font-semibold text-right">{t(lang, 'जमा', 'Paid')}</th>
                  <th className="py-2.5 px-4 font-semibold text-right">{t(lang, 'बाकी', 'Due')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.periodOrders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-500">
                      {t(lang, 'या कालावधीत कोणतीही ऑर्डर नाही.', 'No orders recorded in this period.')}
                    </td>
                  </tr>
                ) : (
                  filtered.periodOrders.map((o) => (
                    <tr key={o.id}>
                      <td className="py-2.5 px-4 font-mono font-bold text-[#0B1F3A]">{o.orderNumber}</td>
                      <td className="py-2.5 px-3 font-mono text-slate-500">{formatDateTime(o.createdAt, lang)}</td>
                      <td className="py-2.5 px-3 font-semibold">{o.customerName}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                        {o.bwPages} / {o.colorPages}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums">
                        {formatINR(o.totalAmount)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-emerald-700 tabular-nums">
                        {formatINR(o.amountPaid)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-[#EA580C] tabular-nums">
                        {formatINR(o.balanceDue)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </PrintHubAdminLayout>
  );
}
