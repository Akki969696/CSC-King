import React, { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  FileText,
  Lock,
  Printer,
  Search,
  Upload,
} from 'lucide-react';
import type { Lang } from '../../data/catalog';
import { formatINR, t } from '../i18n';
import { usePrintHub } from '../PrintHubContext';
import { PrintHubShell } from '../components/PrintHubShell';
import { QrPosterCard } from '../components/QrPosterCard';

import HERO_IMG from '../../assets/images/printhub_hero_studio_1797159093917.jpg';
import COUNTER_IMG from '../../assets/images/printhub_qr_counter_1797159094273.jpg';

interface PrintHubLandingPageProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
}

export function PrintHubLandingPage({ lang, onChangeLang }: PrintHubLandingPageProps) {
  const navigate = useNavigate();
  const quickFileInputRef = useRef<HTMLInputElement | null>(null);
  const { pricing, settings } = usePrintHub();
  const [heroImgError, setHeroImgError] = useState(false);
  const [counterImgError, setCounterImgError] = useState(false);

  const handleQuickFilesPicked = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    navigate('/print-hub/upload', { state: { initialFiles: Array.from(files) } });
  };

  const rateRows = [
    {
      size: 'A4',
      bwSingle: pricing.a4BwSingle,
      bwDouble: pricing.a4BwDouble,
      colorSingle: pricing.a4ColorSingle,
      colorDouble: pricing.a4ColorDouble,
    },
    {
      size: 'Legal',
      bwSingle: pricing.legalBwSingle,
      bwDouble: pricing.legalBwDouble,
      colorSingle: pricing.legalColorSingle,
      colorDouble: pricing.legalColorDouble,
    },
  ];

  return (
    <PrintHubShell lang={lang} onChangeLang={onChangeLang}>
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 md:py-14 space-y-16">
        {/* Hero Split Section */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <p className="text-xs sm:text-sm font-semibold text-[#1D4ED8]">
              {t(
                lang,
                'CSC King, रणदिवेवाडी · ऑनलाईन डॉक्युमेंट प्रिंटिंग सेवा',
                'CSC King, Randivewadi · Online Document Printing Service'
              )}
            </p>

            <h1
              className="font-display font-extrabold tracking-tight text-[#0B1F3A] leading-[1.12]"
              style={{ fontSize: 'clamp(2.15rem, 3.8vw, 3.35rem)', textWrap: 'balance' }}
            >
              {t(
                lang,
                'मोबाईलवरून PDF व फोटो अपलोड करा आणि दुकानातून झटपट प्रिंट घ्या',
                'Upload PDFs & Photos from Your Phone, Pick Up Crisp Prints Fast'
              )}
            </h1>

            <p className="text-base text-slate-600 leading-relaxed max-w-xl">
              {t(
                lang,
                'पेनड्राईव्ह किंवा WhatsApp शिवाय सुरक्षितपणे कागदपत्रे पाठवा. पाने मोजणी, B&W किंवा Color निवड, A4/Legal साईझ, त्वरित अंदाजित दर आणि Cash किंवा UPI पेमेंट सुविधा एकाच ठिकाणी.',
                'Skip USB drives and messy chat forwards. Upload multiple PDFs or images with automatic page counting, instant price calculation, private storage, and Cash or UPI payment at the counter.'
              )}
            </p>

            {!settings.acceptingOrders && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900 font-medium">
                {t(
                  lang,
                  'सध्या ऑनलाईन ऑर्डर तात्पुरत्या बंद आहेत. कृपया थेट केंद्रावर संपर्क साधा.',
                  'Online ordering is temporarily paused. Please contact the shop counter directly.'
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <input
                ref={quickFileInputRef}
                type="file"
                multiple
                accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                onChange={(e) => {
                  handleQuickFilesPicked(e.target.files);
                  e.target.value = '';
                }}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => quickFileInputRef.current?.click()}
                className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-bold transition-colors whitespace-nowrap shadow-sm cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>{t(lang, 'थेट PDF / फोटो निवडा', 'Pick PDF / Photos Now')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <Link
                to="/print-hub/upload"
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-[#0B1F3A] hover:bg-[#132E54] text-white text-sm font-semibold transition-colors whitespace-nowrap"
              >
                <span>{t(lang, 'डॉक्युमेंट अपलोड पेज', 'Upload Page')}</span>
              </Link>

              <Link
                to="/print-hub/track-order"
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white border border-slate-300 hover:border-[#0B1F3A] text-[#0B1F3A] text-sm font-semibold transition-colors whitespace-nowrap"
              >
                <Search className="w-4 h-4 text-[#1D4ED8]" />
                <span>{t(lang, 'ऑर्डर स्थिती पहा', 'Track Your Order')}</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            {!heroImgError ? (
              <img
                src={HERO_IMG}
                alt={t(lang, 'PRINT HUB ऑनलाईन डॉक्युमेंट प्रिंटिंग स्टुडिओ', 'PRINT HUB Online Document Printing Studio')}
                referrerPolicy="no-referrer"
                onError={() => setHeroImgError(true)}
                className="w-full h-72 lg:h-full object-cover rounded-2xl border border-slate-200 shadow-sm"
              />
            ) : (
              <div className="w-full h-72 lg:h-full rounded-2xl bg-[#0B1F3A] text-white flex flex-col items-center justify-center p-8 text-center space-y-3">
                <Printer className="w-12 h-12 text-[#EA580C]" />
                <p className="font-display text-xl font-bold">PRINT HUB</p>
                <p className="text-sm text-blue-200">Online Document Printing Service</p>
              </div>
            )}
          </div>
        </section>

        {/* Full-Width 4-Column Transparent Proof Strip */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="font-mono text-2xl font-bold text-[#0B1F3A] tabular-nums">
              {formatINR(pricing.a4BwSingle)}
              <span className="text-xs font-sans font-normal text-slate-500">
                /{t(lang, 'पान', 'page')}
              </span>
            </p>
            <p className="text-xs text-slate-600 mt-1">
              {t(lang, 'A4 ब्लॅक अँड व्हाईट सुरुवातीचा दर', 'A4 Black & White Starting Rate')}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="font-mono text-2xl font-bold text-[#1D4ED8] tabular-nums">
              {formatINR(pricing.a4ColorSingle)}
              <span className="text-xs font-sans font-normal text-slate-500">
                /{t(lang, 'पान', 'page')}
              </span>
            </p>
            <p className="text-xs text-slate-600 mt-1">
              {t(lang, 'A4 रंगीत (Color) हाय-डेफिनिशन प्रिंट', 'A4 High-Definition Color Print')}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="font-mono text-2xl font-bold text-[#EA580C] tabular-nums">
              PDF / JPG / PNG
            </p>
            <p className="text-xs text-slate-600 mt-1">
              {t(lang, `प्रति फाईल ${settings.maxFileSizeMb} MB पर्यंत`, `Up to ${settings.maxFileSizeMb} MB per file`)}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="font-mono text-2xl font-bold text-[#0B1F3A] tabular-nums">
              Cash & UPI
            </p>
            <p className="text-xs text-slate-600 mt-1">
              {t(lang, 'किमान ऑर्डर शुल्क', 'Minimum Order Charge')}:{' '}
              <span className="font-mono font-semibold">{formatINR(pricing.minimumOrderCharge)}</span>
            </p>
          </div>
        </section>

        {/* How It Works — 4 Clear Steps */}
        <section className="space-y-6">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#1D4ED8]">
              {t(lang, '01. सोपी कार्यपद्धती', '01. How It Works')}
            </p>
            <h2 className="font-display text-2xl md:text-3xl font-bold text-[#0B1F3A]">
              {t(lang, 'चार सोप्या टप्प्यांत तुमची प्रिंट तयार', 'From Phone to Printed Paper in 4 Steps')}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                num: '01',
                icon: <Upload className="w-5 h-5 text-[#1D4ED8]" />,
                titleMr: 'कागदपत्रे अपलोड करा',
                titleEn: 'Upload Documents',
                descMr: 'एकाच ऑर्डरमध्ये अनेक PDF, JPG किंवा PNG फाईल्स जोडा. पाने आपोआप मोजली जातात.',
                descEn: 'Add multiple PDF, JPG, or PNG files in one order with instant page count & preview.',
              },
              {
                num: '02',
                icon: <FileText className="w-5 h-5 text-[#1D4ED8]" />,
                titleMr: 'प्रिंट सेटिंग्ज निवडा',
                titleEn: 'Choose Print Options',
                descMr: 'B&W किंवा Color, A4/Legal, सिंगल किंवा डबल साईड व प्रती निवडा.',
                descEn: 'Select B&W or Color, paper size, single/double side, copies, and custom page ranges.',
              },
              {
                num: '03',
                icon: <CreditCard className="w-5 h-5 text-[#EA580C]" />,
                titleMr: 'Cash किंवा UPI पेमेंट',
                titleEn: 'Pay via Cash or UPI',
                descMr: 'अचूक दर पहा, ऑर्डर क्रमांक मिळवा आणि काउंटरवर Cash किंवा UPI ने पैसे भरा.',
                descEn: 'Review server-verified pricing, get your unique order number, and pay via Cash or UPI.',
              },
              {
                num: '04',
                icon: <CheckCircle2 className="w-5 h-5 text-emerald-700" />,
                titleMr: 'केंद्रातून प्रिंट घ्या',
                titleEn: 'Collect at Counter',
                descMr: 'OTP द्वारे ऑर्डर स्थिती पहा आणि पूर्ण होताच केंद्रातून प्रिंट घेऊन जा.',
                descEn: 'Track live print queue progress securely with OTP and pick up when marked Completed.',
              },
            ].map((step) => (
              <div key={step.num} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-slate-400">{step.num}</span>
                  {step.icon}
                </div>
                <h3 className="font-display text-base font-bold text-[#0B1F3A]">
                  {lang === 'mr' ? step.titleMr : step.titleEn}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {lang === 'mr' ? step.descMr : step.descEn}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Live Pricing Table + Counter Image Split */}
        <section id="rates" className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-[#1D4ED8]">
                  {t(lang, '02. पारदर्शक दरपत्रक', '02. Transparent Rate Card')}
                </p>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0B1F3A] mt-0.5">
                  {t(lang, 'प्रिंटिंगचे सध्याचे दर (प्रति पान)', 'Current Printing Rates (Per Page)')}
                </h2>
              </div>
              <span className="text-xs font-mono text-slate-600 tabular-nums">
                {t(lang, 'किमान ऑर्डर', 'Min Order')}: {formatINR(pricing.minimumOrderCharge)}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-2.5 pr-4 font-semibold">{t(lang, 'पेपर साईझ', 'Paper Size')}</th>
                    <th className="py-2.5 px-3 font-semibold text-right">
                      {t(lang, 'B&W सिंगल', 'B&W Single')}
                    </th>
                    <th className="py-2.5 px-3 font-semibold text-right">
                      {t(lang, 'B&W डबल', 'B&W Double')}
                    </th>
                    <th className="py-2.5 px-3 font-semibold text-right">
                      {t(lang, 'Color सिंगल', 'Color Single')}
                    </th>
                    <th className="py-2.5 pl-3 font-semibold text-right">
                      {t(lang, 'Color डबल', 'Color Double')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rateRows.map((row) => (
                    <tr key={row.size} className="hover:bg-slate-50/80">
                      <td className="py-3 pr-4 font-bold text-[#0B1F3A]">{row.size}</td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                        {formatINR(row.bwSingle)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                        {formatINR(row.bwDouble)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-[#1D4ED8]">
                        {formatINR(row.colorSingle)}
                      </td>
                      <td className="py-3 pl-3 text-right font-mono tabular-nums font-semibold text-[#1D4ED8]">
                        {formatINR(row.colorDouble)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-[#0B1F3A]" />
                {t(
                  lang,
                  'सर्व फाईल्स खाजगीरित्या सुरक्षित ठेवल्या जातात आणि अंतिम दर सर्व्हरवर तपासला जातो.',
                  'All documents are stored privately and final prices are verified on the server.'
                )}
              </span>
              <Link
                to="/print-hub/upload"
                className="font-bold text-[#EA580C] hover:text-[#C2410C] inline-flex items-center gap-1 whitespace-nowrap"
              >
                <span>{t(lang, 'किंमत मोजा व ऑर्डर द्या', 'Calculate & Order')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            {!counterImgError ? (
              <img
                src={COUNTER_IMG}
                alt={t(lang, 'प्रिंट हब सेवा काउंटर', 'Print Hub Service Counter')}
                referrerPolicy="no-referrer"
                onError={() => setCounterImgError(true)}
                className="w-full h-64 lg:h-full object-cover rounded-2xl border border-slate-200"
              />
            ) : (
              <div className="w-full h-64 lg:h-full rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center">
                <Printer className="w-10 h-10 text-slate-400" />
              </div>
            )}
          </div>
        </section>

        {/* Customer QR Code & Printable Counter Poster */}
        <section className="space-y-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#1D4ED8]">
              {t(lang, '03. QR कोड स्कॅन सेवा', '03. Quick Counter QR Access')}
            </p>
            <h2 className="font-display text-2xl font-bold text-[#0B1F3A]">
              {t(lang, 'दुकानासाठी PRINT HUB ग्राहक QR कोड', 'PRINT HUB Customer QR Code & Counter Poster')}
            </h2>
          </div>

          <QrPosterCard
            targetUrl={settings.qrTargetUrl}
            shopNameMr={settings.shopNameMr}
            shopNameEn={settings.shopNameEn}
            phone={settings.contactPhone}
            lang={lang}
          />
        </section>
      </div>
    </PrintHubShell>
  );
}
