import React, { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import {
  BarChart3,
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Printer,
  RefreshCw,
  Settings,
  Users,
  X,
} from 'lucide-react';
import type { Lang } from '../../data/catalog';
import { t } from '../i18n';
import { usePrintHub } from '../PrintHubContext';

interface PrintHubAdminLayoutProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  titleMr: string;
  titleEn: string;
  onSync?: () => void;
  syncing?: boolean;
  children: React.ReactNode;
}

export function PrintHubAdminLayout({
  lang,
  onChangeLang,
  titleMr,
  titleEn,
  onSync,
  syncing = false,
  children,
}: PrintHubAdminLayoutProps) {
  const { authReady, isAdmin, user, logout } = usePrintHub();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="inline-flex items-center gap-2.5 text-sm font-semibold text-[#0B1F3A]">
          <Loader2 className="w-5 h-5 animate-spin text-[#1D4ED8]" />
          <span>{t(lang, 'अ‍ॅडमिन सत्र तपासत आहे...', 'Verifying admin session...')}</span>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return <Navigate to="/print-hub/admin/login" replace />;
  }

  const navLinks = [
    {
      to: '/print-hub/admin/dashboard',
      icon: <LayoutDashboard className="w-4 h-4" />,
      label: t(lang, 'डॅशबोर्ड', 'Dashboard'),
    },
    {
      to: '/print-hub/admin/print-queue',
      icon: <Printer className="w-4 h-4" />,
      label: t(lang, 'मॅन्युअल प्रिंट क्यू', 'Print Queue'),
    },
    {
      to: '/print-hub/admin/orders',
      icon: <ClipboardList className="w-4 h-4" />,
      label: t(lang, 'सर्व ऑर्डर्स', 'All Orders'),
    },
    {
      to: '/print-hub/admin/payments',
      icon: <CreditCard className="w-4 h-4" />,
      label: t(lang, 'पेमेंट्स (Cash/UPI)', 'Payments'),
    },
    {
      to: '/print-hub/admin/customers',
      icon: <Users className="w-4 h-4" />,
      label: t(lang, 'ग्राहक यादी', 'Customers'),
    },
    {
      to: '/print-hub/admin/reports',
      icon: <BarChart3 className="w-4 h-4" />,
      label: t(lang, 'अहवाल व निर्यात', 'Reports'),
    },
    {
      to: '/print-hub/admin/settings',
      icon: <Settings className="w-4 h-4" />,
      label: t(lang, 'दरपत्रक व सेटिंग्ज', 'Pricing & Settings'),
    },
  ];

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#0B1F3A] text-white">
      <div className="h-16 px-5 flex items-center justify-between border-b border-white/10">
        <Link
          to="/print-hub/admin/dashboard"
          className="font-display font-extrabold text-base tracking-tight flex items-center gap-2.5 whitespace-nowrap"
        >
          <span className="w-8 h-8 rounded-lg bg-[#EA580C] inline-flex items-center justify-center shrink-0">
            <Printer className="w-4 h-4 text-white" />
          </span>
          <span>PRINT HUB Admin</span>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-300 hover:bg-white/10 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {navLinks.map((item) => {
          const active = location.pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#1D4ED8] text-white font-semibold'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/10 space-y-3 text-xs">
        <div className="space-y-0.5">
          <p className="text-slate-400">{t(lang, 'अधिकृत दुकानदार', 'Signed-in Admin')}</p>
          <p className="font-mono text-slate-200 truncate">{user?.email}</p>
        </div>
        <div className="flex items-center justify-between gap-2 pt-1">
          <Link
            to="/print-hub"
            className="text-blue-300 hover:text-white font-semibold whitespace-nowrap"
          >
            {t(lang, 'ग्राहक पोर्टल →', 'Customer Portal →')}
          </Link>
          <button
            type="button"
            onClick={() => void logout()}
            className="inline-flex items-center gap-1 text-slate-300 hover:text-white font-medium cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{t(lang, 'बाहेर पडा', 'Logout')}</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen no-print">
        {SidebarContent}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div className="w-64 h-full shadow-2xl">{SidebarContent}</div>
          <div className="flex-1 bg-slate-950/50" onClick={() => setSidebarOpen(false)} />
        </div>
      )}

      {/* Right Main Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-[11px] text-slate-500 truncate">
                <Link to="/" className="hover:text-[#1D4ED8]">
                  {t(lang, 'सेवा केंद्र', 'Seva Kendra')}
                </Link>{' '}
                / PRINT HUB Admin / {lang === 'mr' ? titleMr : titleEn}
              </p>
              <h1 className="font-display text-base sm:text-lg font-bold text-[#0B1F3A] truncate">
                {lang === 'mr' ? titleMr : titleEn}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {onSync && (
              <button
                type="button"
                onClick={onSync}
                disabled={syncing}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">{t(lang, 'सिंक करा', 'Sync Orders')}</span>
              </button>
            )}

            <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg border border-slate-200">
              <button
                type="button"
                onClick={() => onChangeLang('mr')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                  lang === 'mr' ? 'bg-[#0B1F3A] text-white' : 'text-slate-600'
                }`}
              >
                मराठी
              </button>
              <button
                type="button"
                onClick={() => onChangeLang('en')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                  lang === 'en' ? 'bg-[#0B1F3A] text-white' : 'text-slate-600'
                }`}
              >
                EN
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1400px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
