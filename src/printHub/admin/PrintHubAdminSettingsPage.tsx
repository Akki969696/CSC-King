import React, { useEffect, useState } from 'react';
import { CheckCircle2, Save, ShieldCheck } from 'lucide-react';
import type { Lang } from '../../data/catalog';
import { t } from '../i18n';
import { FIREBASE_PROJECT_ID, FIRESTORE_DATABASE_ID } from '../firebase';
import { adminSavePricingConfig, adminSaveShopSettings } from '../service';
import { usePrintHub } from '../PrintHubContext';
import type { PrintHubPricingConfig, PrintHubShopSettings } from '../types';
import { QrPosterCard } from '../components/QrPosterCard';
import { PrintHubAdminLayout } from './PrintHubAdminLayout';

interface Props {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
}

export function PrintHubAdminSettingsPage({ lang, onChangeLang }: Props) {
  const { pricing, settings, refreshConfig } = usePrintHub();

  const [pricingForm, setPricingForm] = useState<PrintHubPricingConfig>(pricing);
  const [settingsForm, setSettingsForm] = useState<PrintHubShopSettings>(settings);
  const [savingPricing, setSavingPricing] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setPricingForm(pricing);
  }, [pricing]);

  useEffect(() => {
    setSettingsForm(settings);
  }, [settings]);

  const handleSavePricing = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPricing(true);
    setStatusMsg('');
    setErrorMsg('');
    try {
      await adminSavePricingConfig(pricingForm);
      await refreshConfig();
      setStatusMsg(t(lang, 'प्रिंटिंग दर यशस्वीरित्या अद्यतनित झाले.', 'Printing rates saved to Firestore and backend pricing engine.'));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save pricing.');
    } finally {
      setSavingPricing(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setStatusMsg('');
    setErrorMsg('');
    try {
      await adminSaveShopSettings(settingsForm);
      await refreshConfig();
      setStatusMsg(t(lang, 'दुकानाची माहिती व UPI सेटिंग्ज जतन झाली.', 'Shop settings and UPI configuration saved successfully.'));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save shop settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const numField = (key: keyof PrintHubPricingConfig, label: string) => (
    <div>
      <label className="block text-[11px] font-semibold text-slate-600 mb-1">{label}</label>
      <input
        type="number"
        step="0.5"
        min="0"
        max="1000"
        value={Number(pricingForm[key] ?? 0)}
        onChange={(e) =>
          setPricingForm((p) => ({ ...p, [key]: Math.max(0, Number(e.target.value) || 0) }))
        }
        className="w-full px-3 py-2 text-sm font-mono font-bold bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/30"
      />
    </div>
  );

  return (
    <PrintHubAdminLayout
      lang={lang}
      onChangeLang={onChangeLang}
      titleMr="दरपत्रक व दुकान सेटिंग्ज (Pricing & Settings)"
      titleEn="Pricing, UPI & Shop Settings"
    >
      <div className="space-y-6">
        {statusMsg && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{statusMsg}</span>
          </div>
        )}
        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-800">
            {errorMsg}
          </div>
        )}

        {/* Pricing Form */}
        <form onSubmit={handleSavePricing} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
                {t(lang, 'प्रिंटिंग दर कॉन्फिगरेशन (₹ प्रति पान)', 'Configurable Print Pricing (₹ per page)')}
              </h2>
              <p className="text-xs text-slate-500">
                {t(
                  lang,
                  'येथे बदललेले दर तात्काळ ग्राहक पोर्टल व सर्व्हर-साईड किंमत मोजणीत लागू होतात.',
                  'Rates saved here immediately update both the customer calculator and trusted backend validation.'
                )}
              </p>
            </div>
            <button
              type="submit"
              disabled={savingPricing}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{savingPricing ? t(lang, 'जतन होत आहे...', 'Saving...') : t(lang, 'दर जतन करा', 'Save Pricing')}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-3 border border-slate-200 rounded-xl p-4">
              <h3 className="font-display text-sm font-bold text-[#0B1F3A]">A4 Paper</h3>
              {numField('a4BwSingle', 'A4 B&W Single (₹)')}
              {numField('a4BwDouble', 'A4 B&W Double (₹/sheet)')}
              {numField('a4ColorSingle', 'A4 Color Single (₹)')}
              {numField('a4ColorDouble', 'A4 Color Double (₹/sheet)')}
            </div>

            <div className="space-y-3 border border-slate-200 rounded-xl p-4">
              <h3 className="font-display text-sm font-bold text-[#0B1F3A]">Legal Paper</h3>
              {numField('legalBwSingle', 'Legal B&W Single (₹)')}
              {numField('legalBwDouble', 'Legal B&W Double (₹/sheet)')}
              {numField('legalColorSingle', 'Legal Color Single (₹)')}
              {numField('legalColorDouble', 'Legal Color Double (₹/sheet)')}
            </div>
          </div>

          <div className="max-w-xs">
            {numField('minimumOrderCharge', t(lang, 'किमान ऑर्डर शुल्क (Minimum Order Charge ₹)', 'Minimum Order Charge (₹)'))}
          </div>
        </form>

        {/* Shop & UPI Settings Form */}
        <form onSubmit={handleSaveSettings} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
                {t(lang, 'दुकान, UPI आयडी व अपलोड मर्यादा', 'Shop Info, UPI ID & Upload Limits')}
              </h2>
              <p className="text-xs text-slate-500">
                {t(lang, 'ग्राहकांना UPI QR कोड आणि QR पोस्टरसाठी ही माहिती वापरली जाते.', 'Used to generate customer UPI payment QRs and counter posters.')}
              </p>
            </div>
            <button
              type="submit"
              disabled={savingSettings}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B1F3A] hover:bg-[#132E54] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{savingSettings ? t(lang, 'जतन होत आहे...', 'Saving...') : t(lang, 'सेटिंग्ज जतन करा', 'Save Settings')}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Shop Name (Marathi)</label>
              <input
                type="text"
                value={settingsForm.shopNameMr}
                onChange={(e) => setSettingsForm((s) => ({ ...s, shopNameMr: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Shop Name (English)</label>
              <input
                type="text"
                value={settingsForm.shopNameEn}
                onChange={(e) => setSettingsForm((s) => ({ ...s, shopNameEn: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Shop UPI ID *</label>
              <input
                type="text"
                required
                value={settingsForm.upiId}
                onChange={(e) => setSettingsForm((s) => ({ ...s, upiId: e.target.value }))}
                placeholder="8530838781@ybl"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">UPI Payee Name *</label>
              <input
                type="text"
                required
                value={settingsForm.upiPayeeName}
                onChange={(e) => setSettingsForm((s) => ({ ...s, upiPayeeName: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Contact Phone</label>
              <input
                type="text"
                value={settingsForm.contactPhone}
                onChange={(e) => setSettingsForm((s) => ({ ...s, contactPhone: e.target.value }))}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                {t(lang, 'QR कोड अपलोड पेज लिंक (Customer QR Upload URL)', 'Customer QR Upload Page URL')}
              </label>
              <input
                type="url"
                value={settingsForm.qrTargetUrl}
                onChange={(e) => setSettingsForm((s) => ({ ...s, qrTargetUrl: e.target.value }))}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Max File Size (MB)</label>
              <input
                type="number"
                min={1}
                max={50}
                value={settingsForm.maxFileSizeMb}
                onChange={(e) =>
                  setSettingsForm((s) => ({ ...s, maxFileSizeMb: Math.max(1, Math.min(50, Number(e.target.value) || 25)) }))
                }
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Max Files Per Order</label>
              <input
                type="number"
                min={1}
                max={20}
                value={settingsForm.maxFilesPerOrder}
                onChange={(e) =>
                  setSettingsForm((s) => ({ ...s, maxFilesPerOrder: Math.max(1, Math.min(20, Number(e.target.value) || 15)) }))
                }
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2.5 text-sm font-semibold text-[#0B1F3A] cursor-pointer">
            <input
              type="checkbox"
              checked={settingsForm.acceptingOrders}
              onChange={(e) => setSettingsForm((s) => ({ ...s, acceptingOrders: e.target.checked }))}
              className="w-4 h-4 rounded"
            />
            <span>{t(lang, 'ऑनलाईन प्रिंट ऑर्डर्स स्वीकारणे सुरू ठेवा', 'Accepting Online Print Orders')}</span>
          </label>
        </form>

        {/* Counter QR Poster Tool */}
        <QrPosterCard
          targetUrl={settingsForm.qrTargetUrl}
          shopNameMr={settingsForm.shopNameMr}
          shopNameEn={settingsForm.shopNameEn}
          phone={settingsForm.contactPhone}
          lang={lang}
        />

        {/* Firebase Configuration Summary */}
        <section className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-600 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-[#1D4ED8] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold text-[#0B1F3A]">Firebase Configuration</p>
            <p className="font-mono text-[11px]">
              Project: {FIREBASE_PROJECT_ID} · Database: {FIRESTORE_DATABASE_ID}
            </p>
          </div>
        </section>
      </div>
    </PrintHubAdminLayout>
  );
}
