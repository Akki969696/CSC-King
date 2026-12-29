import React, { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Loader2, Lock, Printer, ShieldCheck } from 'lucide-react';
import type { Lang } from '../../data/catalog';
import { t } from '../i18n';
import { PRIMARY_ADMIN_EMAIL } from '../firebase';
import { usePrintHub } from '../PrintHubContext';

interface PrintHubAdminLoginPageProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
}

export function PrintHubAdminLoginPage({ lang, onChangeLang }: PrintHubAdminLoginPageProps) {
  const { authReady, user, isAdmin, signInWithGoogle, logout } = usePrintHub();
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (authReady && isAdmin) {
    return <Navigate to="/print-hub/admin/dashboard" replace />;
  }

  const handleLogin = async () => {
    setErrorMsg('');
    setBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : t(lang, 'Google लॉगिन पूर्ण होऊ शकले नाही.', 'Google sign-in could not be completed.')
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      <div className="bg-[#0B1F3A] text-white px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link to="/print-hub" className="font-display font-extrabold text-base flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-lg bg-[#EA580C] inline-flex items-center justify-center">
            <Printer className="w-4 h-4 text-white" />
          </span>
          <span>PRINT HUB</span>
        </Link>

        <div className="inline-flex items-center p-0.5 bg-white/10 rounded-lg">
          <button
            type="button"
            onClick={() => onChangeLang('mr')}
            className={`px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer ${
              lang === 'mr' ? 'bg-white text-[#0B1F3A]' : 'text-slate-200'
            }`}
          >
            मराठी
          </button>
          <button
            type="button"
            onClick={() => onChangeLang('en')}
            className={`px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer ${
              lang === 'en' ? 'bg-white text-[#0B1F3A]' : 'text-slate-200'
            }`}
          >
            English
          </button>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-7 shadow-sm space-y-6">
          <div className="space-y-2 text-center">
            <div className="w-12 h-12 mx-auto rounded-xl bg-[#0B1F3A] text-white flex items-center justify-center">
              <Lock className="w-6 h-6 text-[#FB923C]" />
            </div>
            <h1 className="font-display text-2xl font-extrabold text-[#0B1F3A]">
              {t(lang, 'PRINT HUB दुकानदार लॉगिन', 'PRINT HUB Admin Login')}
            </h1>
            <p className="text-xs text-slate-600 leading-relaxed">
              {t(
                lang,
                'हे पॅनेल फक्त अधिकृत केंद्र संचालकांसाठी राखीव आहे. सार्वजनिक नोंदणी (Public Registration) बंद आहे.',
                'Restricted to authorized shopkeepers only. Public admin registration is disabled.'
              )}
            </p>
          </div>

          {user && !isAdmin && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-2">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">
                    {t(lang, 'हा ईमेल अ‍ॅडमिन म्हणून अधिकृत नाही', 'Unauthorized Account')}
                  </p>
                  <p className="mt-0.5">
                    {t(
                      lang,
                      `तुम्ही ${user.email} ने लॉगिन आहात. कृपया अधिकृत अ‍ॅडमिन ईमेल (${PRIMARY_ADMIN_EMAIL}) ने लॉगिन करा.`,
                      `Signed in as ${user.email}. Please sign in with an authorized admin account (${PRIMARY_ADMIN_EMAIL}).`
                    )}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void logout()}
                className="text-xs font-bold text-[#0B1F3A] underline cursor-pointer"
              >
                {t(lang, 'दुसऱ्या खात्याने लॉगिन करा', 'Sign out & switch account')}
              </button>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
              {errorMsg}
            </div>
          )}

          <button
            type="button"
            disabled={busy || !authReady}
            onClick={() => void handleLogin()}
            className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-xl bg-[#0B1F3A] hover:bg-[#132E54] text-white text-sm font-bold transition-colors cursor-pointer disabled:opacity-60"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4 text-[#FB923C]" />}
            <span>{t(lang, 'Google खात्याने अ‍ॅडमिन लॉगिन करा', 'Sign in with Authorized Google Account')}</span>
          </button>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <Link to="/print-hub" className="inline-flex items-center gap-1 hover:text-[#1D4ED8] font-medium">
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{t(lang, 'PRINT HUB वर परत', 'Back to PRINT HUB')}</span>
            </Link>
            <Link to="/" className="hover:text-[#1D4ED8] font-medium">
              {t(lang, 'सेवा केंद्र मुख्य पृष्ठ', 'Main Website')}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
