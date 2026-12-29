import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  CreditCard,
  FileText,
  Printer,
  TrendingUp,
} from 'lucide-react';
import type { Lang } from '../../data/catalog';
import {
  formatDateTime,
  formatINR,
  getPaymentStatusLabel,
  getPaymentStatusStyle,
  getStatusLabel,
  getStatusStyle,
  t,
} from '../i18n';
import { PrintHubAdminLayout } from './PrintHubAdminLayout';
import { usePrintHubAdminData } from './usePrintHubAdminData';

interface Props {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
}

export function PrintHubAdminDashboardPage({ lang, onChangeLang }: Props) {
  const { orders, logs, metrics, loading, syncing, runSync } = usePrintHubAdminData();

  return (
    <PrintHubAdminLayout
      lang={lang}
      onChangeLang={onChangeLang}
      titleMr="डॅशबोर्ड (Overview)"
      titleEn="Admin Dashboard"
      onSync={() => void runSync()}
      syncing={syncing}
    >
      <div className="space-y-6">
        {/* Primary KPI Grid */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">{t(lang, 'एकूण ऑर्डर्स', 'Total Orders')}</p>
            <p className="font-mono text-2xl font-extrabold text-[#0B1F3A] mt-1 tabular-nums">
              {metrics.totalOrders}
            </p>
            <p className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
              {t(lang, 'आज', 'Today')}: {metrics.todayOrders} · {t(lang, 'महिना', 'Month')}: {metrics.monthOrders}
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">{t(lang, 'आजची विक्री', "Today's Sales")}</p>
            <p className="font-mono text-2xl font-extrabold text-[#EA580C] mt-1 tabular-nums">
              {formatINR(metrics.todaySales)}
            </p>
            <p className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
              {t(lang, 'मासिक', 'Monthly')}: {formatINR(metrics.monthSales)}
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">{t(lang, 'Cash + UPI संकलन', 'Collected (Cash + UPI)')}</p>
            <p className="font-mono text-2xl font-extrabold text-emerald-700 mt-1 tabular-nums">
              {formatINR(metrics.cashCollected + metrics.upiCollected)}
            </p>
            <p className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
              Cash {formatINR(metrics.cashCollected)} · UPI {formatINR(metrics.upiCollected)}
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">{t(lang, 'येणे बाकी (Pending Dues)', 'Pending Payments')}</p>
            <p className="font-mono text-2xl font-extrabold text-[#1D4ED8] mt-1 tabular-nums">
              {formatINR(metrics.pendingPaymentAmount)}
            </p>
            <p className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
              {metrics.totalPages} {t(lang, 'पाने', 'pages')} ({metrics.bwPages} B&W / {metrics.colorPages} Color)
            </p>
          </div>
        </section>

        {/* Order Status Breakdown Strip */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: t(lang, 'प्रलंबित (Pending)', 'Pending'), value: metrics.pendingOrders, cls: 'text-amber-700' },
            { label: t(lang, 'स्वीकारले (Accepted)', 'Accepted'), value: metrics.acceptedOrders, cls: 'text-[#1D4ED8]' },
            { label: t(lang, 'प्रिंटिंग (Printing)', 'Printing'), value: metrics.printingOrders, cls: 'text-indigo-700' },
            { label: t(lang, 'पूर्ण (Completed)', 'Completed'), value: metrics.completedOrders, cls: 'text-emerald-700' },
          ].map((stat) => (
            <div key={stat.label} className="bg-white border border-slate-200 rounded-xl px-4 py-3.5 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600">{stat.label}</span>
              <span className={`font-mono text-xl font-extrabold tabular-nums ${stat.cls}`}>{stat.value}</span>
            </div>
          ))}
        </section>

        {/* Quick Navigation Action Row */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Link
            to="/print-hub/admin/print-queue"
            className="bg-[#0B1F3A] hover:bg-[#132E54] text-white rounded-xl p-5 flex items-center justify-between transition-colors"
          >
            <div>
              <p className="text-xs text-blue-200 font-medium">{t(lang, 'FIFO प्रिंट वर्कफ्लो', 'FIFO Manual Queue')}</p>
              <p className="font-display text-base font-bold mt-0.5">
                {t(lang, 'मॅन्युअल प्रिंट क्यू उघडा', 'Open Manual Print Queue')}
              </p>
            </div>
            <Printer className="w-6 h-6 text-[#FB923C]" />
          </Link>

          <Link
            to="/print-hub/admin/payments"
            className="bg-white hover:border-[#1D4ED8] border border-slate-200 rounded-xl p-5 flex items-center justify-between transition-colors"
          >
            <div>
              <p className="text-xs text-slate-500 font-medium">{t(lang, 'रोख व UPI पडताळणी', 'Cash & UPI Ledger')}</p>
              <p className="font-display text-base font-bold text-[#0B1F3A] mt-0.5">
                {t(lang, 'पेमेंट्स व्यवस्थापित करा', 'Manage Payments')}
              </p>
            </div>
            <CreditCard className="w-6 h-6 text-[#1D4ED8]" />
          </Link>

          <Link
            to="/print-hub/admin/reports"
            className="bg-white hover:border-[#1D4ED8] border border-slate-200 rounded-xl p-5 flex items-center justify-between transition-colors"
          >
            <div>
              <p className="text-xs text-slate-500 font-medium">{t(lang, 'दैनिक / मासिक CSV व PDF', 'Daily & Monthly Exports')}</p>
              <p className="font-display text-base font-bold text-[#0B1F3A] mt-0.5">
                {t(lang, 'अहवाल पहा', 'View Reports')}
              </p>
            </div>
            <TrendingUp className="w-6 h-6 text-[#EA580C]" />
          </Link>
        </section>

        {/* Recent Orders + Audit Activity Split */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <section className="xl:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#0B1F3A] flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#1D4ED8]" />
                <span>{t(lang, 'ताज्या प्रिंट ऑर्डर्स', 'Recent Print Orders')}</span>
              </h2>
              <Link
                to="/print-hub/admin/orders"
                className="text-xs font-semibold text-[#1D4ED8] hover:underline inline-flex items-center gap-1"
              >
                <span>{t(lang, 'सर्व पहा', 'View All')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {loading ? (
              <div className="p-8 text-center text-sm text-slate-500">
                {t(lang, 'ऑर्डर्स लोड होत आहेत...', 'Loading orders...')}
              </div>
            ) : orders.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <p className="text-sm font-semibold text-[#0B1F3A]">
                  {t(lang, 'अद्याप कोणतीही प्रिंट ऑर्डर नाही', 'No Print Orders Yet')}
                </p>
                <p className="text-xs text-slate-500">
                  {t(
                    lang,
                    'ग्राहकांनी /print-hub वरून फाईल अपलोड करताच त्या येथे त्वरित दिसतील.',
                    'As soon as customers upload documents at /print-hub, orders will appear here in real time.'
                  )}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                      <th className="py-2.5 px-4 font-semibold">{t(lang, 'ऑर्डर नं.', 'Order #')}</th>
                      <th className="py-2.5 px-3 font-semibold">{t(lang, 'ग्राहक', 'Customer')}</th>
                      <th className="py-2.5 px-3 font-semibold text-right">{t(lang, 'पाने', 'Pages')}</th>
                      <th className="py-2.5 px-3 font-semibold text-right">{t(lang, 'रक्कम', 'Amount')}</th>
                      <th className="py-2.5 px-3 font-semibold">{t(lang, 'स्थिती', 'Status')}</th>
                      <th className="py-2.5 px-4 font-semibold">{t(lang, 'पेमेंट', 'Payment')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {orders.slice(0, 10).map((o) => (
                      <tr key={o.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-mono font-bold text-[#0B1F3A] whitespace-nowrap">
                          {o.orderNumber}
                        </td>
                        <td className="py-3 px-3">
                          <p className="font-semibold text-slate-800">{o.customerName}</p>
                          <p className="font-mono text-[11px] text-slate-500">{o.customerPhone}</p>
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                          {o.totalPrintablePages}
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold tabular-nums text-[#0B1F3A]">
                          {formatINR(o.totalAmount)}
                        </td>
                        <td className="py-3 px-3">
                          <span className={`inline-block px-2 py-0.5 rounded border text-[11px] font-semibold ${getStatusStyle(o.status)}`}>
                            {getStatusLabel(o.status, lang)}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span className={`inline-block px-2 py-0.5 rounded border text-[11px] font-semibold ${getPaymentStatusStyle(o.paymentStatus)}`}>
                            {getPaymentStatusLabel(o.paymentStatus, lang)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Activity Audit Logs */}
          <section className="xl:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="font-display text-base font-bold text-[#0B1F3A] flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#EA580C]" />
                <span>{t(lang, 'ऑडिट नोंदी (Activity Logs)', 'Recent Audit Logs')}</span>
              </h2>
            </div>

            {logs.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                {t(lang, 'अद्याप कोणतीही अ‍ॅडमिन नोंद नाही.', 'No admin activity logged yet.')}
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 max-h-[420px] overflow-y-auto">
                {logs.slice(0, 15).map((log) => (
                  <li key={log.id} className="px-4 py-3 text-xs space-y-1">
                    <p className="font-semibold text-[#0B1F3A] leading-snug">{log.summary}</p>
                    <p className="text-[11px] text-slate-500 font-mono">
                      {log.actorEmail} · {formatDateTime(log.createdAt, lang)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </PrintHubAdminLayout>
  );
}
