import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, Menu, ShieldCheck, X } from 'lucide-react';
import type { Lang } from '../../data/catalog';
import { t } from '../i18n';
import { usePrintHub } from '../PrintHubContext';

interface PrintHubShellProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  children: React.ReactNode;
}

export function PrintHubShell({ lang, onChangeLang, children }: PrintHubShellProps) {
  const location = useLocation();
  const { settings, user, isAdmin, signInWithGoogle, logout } = usePrintHub();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { to: '/', label: t(lang, 'सेवा केंद्र', 'Seva Kendra') },
    { to: '/print-hub', label: t(lang, 'प्रिंट हब', 'Overview') },
    { to: '/print-hub/upload', label: t(lang, 'फाइल अपलोड', 'Upload') },
    { to: '/print-hub/track-order', label: t(lang, 'ऑर्डर ट्रॅक', 'Track Order') },
    {
      to: isAdmin ? '/print-hub/admin/dashboard' : '/print-hub/admin/login',
      label: t(lang, 'दुकानदार लॉगिन', 'Admin'),
    },
  ];

  const isActive = (to: string) => {
    if (to === '/') return location.pathname === '/';
    if (to === '/print-hub') return location.pathname === '/print-hub';
    return location.pathname.startsWith(to);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      {/* Top Bar: Strict 3-Zone Contract in Navy Blue + White + Orange Accent */}
      <header className="sticky top-0 z-40 bg-[#061A40] text-white border-b border-[#D4AF37]/40 no-print">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Wordmark */}
          <Link
            to="/print-hub"
            className="font-display text-lg font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 flex items-center gap-2.5"
          >
            <img
              src="/assets/aistudio/csc_king_logo_512.webp"
              alt="CSC King"
              decoding="async"
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-lg object-cover border border-[#D4AF37]/75 bg-[#001B63] shrink-0"
            />
            <span>
              CSC <span className="text-[#F5C542]">King</span> PRINT HUB
            </span>
          </Link>

          {/* Zone 2: Clean Typography Nav Links */}
          <nav
            aria-label="Print Hub Navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-200"
          >
            {navItems.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-white hover:underline underline-offset-4 ${
                  isActive(item.to) ? 'text-white font-semibold underline underline-offset-4' : ''
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {/* Zone 3: Single Primary Action + Mobile Menu Trigger */}
          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/print-hub/upload"
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 rounded-lg bg-[#EAB119] hover:bg-[#F5C542] text-[#061A40] text-xs sm:text-sm font-extrabold whitespace-nowrap shrink-0 transition-colors shadow-sm"
            >
              {t(lang, 'प्रिंट ऑर्डर द्या', 'Order Prints')}
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle menu"
              className="md:hidden p-2 rounded-lg text-slate-200 hover:bg-white/10 transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-[#0F294D] border-t border-white/10 px-4 py-3 space-y-1">
            {navItems.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className={`block px-3 py-2.5 rounded-lg text-sm font-medium ${
                  isActive(item.to) ? 'bg-white/15 text-white' : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                {item.label}
              </Link>
            ))}
            <Link
              to="/print-hub/upload"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-center mt-2 px-4 py-2.5 rounded-lg bg-[#EA580C] text-white text-sm font-semibold"
            >
              {t(lang, 'प्रिंट ऑर्डर द्या', 'Order Prints')}
            </Link>
          </div>
        )}
      </header>

      {/* Workspace Context Sub-Bar (Language Toggle, Breadcrumb Back, Optional Account) */}
      <div className="bg-white border-b border-slate-200 no-print">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3 text-slate-600 min-w-0">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 font-medium text-[#1D4ED8] hover:text-[#0B1F3A] whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{t(lang, 'CSC King', 'CSC King')}</span>
            </Link>
            <span aria-hidden="true" className="text-slate-300">/</span>
            <span className="truncate font-medium text-slate-700">
              {t(lang, 'ऑनलाईन डॉक्युमेंट प्रिंटिंग सेवा', 'Online Document Printing Service')}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {user ? (
              <div className="flex items-center gap-2 text-slate-600">
                <span className="hidden sm:inline truncate max-w-[180px]">{user.email}</span>
                {isAdmin && (
                  <Link
                    to="/print-hub/admin/dashboard"
                    className="inline-flex items-center gap-1 text-[#1D4ED8] font-semibold hover:underline whitespace-nowrap"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>{t(lang, 'अ‍ॅडमिन', 'Admin')}</span>
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="text-slate-500 hover:text-slate-900 font-medium cursor-pointer whitespace-nowrap"
                >
                  {t(lang, 'बाहेर पडा', 'Sign Out')}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="text-[#1D4ED8] hover:text-[#0B1F3A] font-semibold cursor-pointer whitespace-nowrap"
              >
                {t(lang, 'Google लॉगिन', 'Sign in with Google')}
              </button>
            )}

            <div
              className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg border border-slate-200"
              role="group"
              aria-label="Language toggle"
            >
              <button
                type="button"
                onClick={() => onChangeLang('mr')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  lang === 'mr' ? 'bg-[#0B1F3A] text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                मराठी
              </button>
              <button
                type="button"
                onClick={() => onChangeLang('en')}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  lang === 'en' ? 'bg-[#0B1F3A] text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                English
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Quiet Footer */}
      <footer className="bg-white border-t border-slate-200 mt-16 no-print">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-xs text-slate-600">
          <div className="space-y-1">
            <p className="font-display font-bold text-[#0B1F3A]">
              {lang === 'mr' ? settings.shopNameMr : settings.shopNameEn}
            </p>
            <p>
              {lang === 'mr' ? settings.addressMr : settings.addressEn} · {t(lang, 'संपर्क', 'Phone')}:{' '}
              <span className="font-mono">+91 {settings.contactPhone}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 font-medium text-slate-700">
            <Link to="/" className="hover:text-[#1D4ED8] transition-colors">
              {t(lang, 'मुख्य वेबसाईट', 'Main Website')}
            </Link>
            <Link to="/print-hub/upload" className="hover:text-[#1D4ED8] transition-colors">
              {t(lang, 'डॉक्युमेंट अपलोड', 'Upload Files')}
            </Link>
            <Link to="/print-hub/track-order" className="hover:text-[#1D4ED8] transition-colors">
              {t(lang, 'ऑर्डर ट्रॅक', 'Track Order')}
            </Link>
            <Link to="/print-hub/admin/login" className="hover:text-[#1D4ED8] transition-colors">
              {t(lang, 'दुकानदार पॅनेल', 'Shopkeeper Admin')}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
