import React, { useMemo, useState } from 'react';
import { Search, Users } from 'lucide-react';
import type { Lang } from '../../data/catalog';
import { formatDateTime, formatINR, t } from '../i18n';
import { PrintHubAdminLayout } from './PrintHubAdminLayout';
import { usePrintHubAdminData } from './usePrintHubAdminData';

interface Props {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
}

export function PrintHubAdminCustomersPage({ lang, onChangeLang }: Props) {
  const { customers, orders, loading, syncing, runSync } = usePrintHubAdminData();
  const [search, setSearch] = useState('');
  const [selectedPhone, setSelectedPhone] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) => c.name.toLowerCase().includes(q) || c.phone.includes(q)
    );
  }, [customers, search]);

  const customerOrders = useMemo(() => {
    if (!selectedPhone) return [];
    return orders.filter((o) => o.customerPhone === selectedPhone);
  }, [orders, selectedPhone]);

  return (
    <PrintHubAdminLayout
      lang={lang}
      onChangeLang={onChangeLang}
      titleMr="ग्राहक व्यवस्थापन (Customers)"
      titleEn="Customer Directory"
      onSync={() => void runSync()}
      syncing={syncing}
    >
      <div className="space-y-5">
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t(lang, 'ग्राहकाचे नाव किंवा मोबाईल शोधा...', 'Search customer name or phone...')}
              className="w-full pl-10 pr-4 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/30"
            />
          </div>
          <span className="text-xs font-mono text-slate-600 inline-flex items-center gap-1.5">
            <Users className="w-4 h-4 text-[#1D4ED8]" />
            {customers.length} {t(lang, 'नोंदणीकृत ग्राहक', 'Total Customers')}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
            {loading ? (
              <div className="p-8 text-center text-sm text-slate-500">
                {t(lang, 'ग्राहक यादी लोड होत आहे...', 'Loading customers...')}
              </div>
            ) : filtered.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                {t(lang, 'कोणताही ग्राहक आढळला नाही.', 'No customers found.')}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                      <th className="py-3 px-4 font-semibold">{t(lang, 'ग्राहक', 'Customer')}</th>
                      <th className="py-3 px-3 font-semibold text-right">{t(lang, 'ऑर्डर्स', 'Orders')}</th>
                      <th className="py-3 px-3 font-semibold text-right">{t(lang, 'एकूण खर्च', 'Total Spent')}</th>
                      <th className="py-3 px-4 font-semibold">{t(lang, 'शेवटची ऑर्डर', 'Last Order')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filtered.map((c) => {
                      const active = selectedPhone === c.phone;
                      return (
                        <tr
                          key={c.id}
                          onClick={() => setSelectedPhone(c.phone)}
                          className={`cursor-pointer transition-colors ${
                            active ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                          }`}
                        >
                          <td className="py-3 px-4">
                            <p className="font-bold text-[#0B1F3A]">{c.name}</p>
                            <p className="font-mono text-[11px] text-slate-500">{c.phone}</p>
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-bold tabular-nums">
                            {c.orderCount}
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-bold tabular-nums text-[#0B1F3A]">
                            {formatINR(c.totalSpent)}
                          </td>
                          <td className="py-3 px-4 font-mono text-[11px] text-slate-600">
                            {c.lastOrderNumber || '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <aside className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h2 className="font-display text-base font-bold text-[#0B1F3A]">
              {t(lang, 'ग्राहकाचा ऑर्डर इतिहास', 'Customer Order History')}
            </h2>
            {!selectedPhone ? (
              <p className="text-xs text-slate-500">
                {t(lang, 'इतिहास पाहण्यासाठी डावीकडील यादीतून ग्राहक निवडा.', 'Select a customer on the left to inspect their order history.')}
              </p>
            ) : customerOrders.length === 0 ? (
              <p className="text-xs text-slate-500">
                {t(lang, 'या ग्राहकाच्या ऑर्डर्स आढळल्या नाहीत.', 'No orders found for this customer.')}
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {customerOrders.map((o) => (
                  <div key={o.id} className="py-3 text-xs flex items-center justify-between gap-2">
                    <div>
                      <p className="font-mono font-bold text-[#0B1F3A]">{o.orderNumber}</p>
                      <p className="text-slate-500">
                        {formatDateTime(o.createdAt, lang)} · {o.totalPrintablePages}p
                      </p>
                    </div>
                    <div className="text-right font-mono">
                      <p className="font-bold text-[#0B1F3A]">{formatINR(o.totalAmount)}</p>
                      <p className="text-[11px] text-slate-500">{o.status}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </aside>
        </div>
      </div>
    </PrintHubAdminLayout>
  );
}
