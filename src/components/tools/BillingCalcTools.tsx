import React, { useEffect, useState } from 'react';
import { Printer, Plus, Trash2, Download, ExternalLink } from 'lucide-react';
import QRCode from 'qrcode';
import { DEFAULT_RATES, type Lang, type RateItem, type ToolId } from '../../data/catalog';
import { downloadDataUrl } from '../../utils/mediaTools';

interface Props {
  toolId: ToolId;
  lang: Lang;
  rates: RateItem[];
  onSaveRates: (rates: RateItem[]) => void;
}

export const BillingCalcTools: React.FC<Props> = ({ toolId, lang, rates, onSaveRates }) => {
  if (toolId === 'invoice-receipt') return <InvoiceReceiptTool lang={lang} />;
  if (toolId === 'rate-list') return <RateBoardTool lang={lang} rates={rates} onSaveRates={onSaveRates} />;
  if (toolId === 'age-calculator') return <AgeCalculatorTool lang={lang} />;
  if (toolId === 'emi-calculator') return <EmiAndPercentTool lang={lang} />;
  if (toolId === 'qr-whatsapp') return <QrAndWhatsappTool lang={lang} />;
  return null;
};

/* ---------------- 1. Customer Bill & Receipt Generator ---------------- */
const InvoiceReceiptTool: React.FC<{ lang: Lang }> = ({ lang }) => {
  const [customer, setCustomer] = useState('श्री. प्रकाश जाधव');
  const [phone, setPhone] = useState('9823000000');
  const [receiptNo, setReceiptNo] = useState('ASK-2026-104');
  const [rows, setRows] = useState([
    { desc: 'उत्पन्न व रहिवासी दाखला ऑनलाईन अर्ज', qty: 2, rate: 60 },
    { desc: 'PVC कार्ड प्रिंट व लॅमिनेशन', qty: 1, rate: 50 },
  ]);

  const total = rows.reduce((acc, r) => acc + r.qty * r.rate, 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-5 space-y-3 no-print">
        <div className="grid grid-cols-2 gap-3">
          <input value={customer} onChange={(e) => setCustomer(e.target.value)} placeholder="Customer Name" className="px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          <input value={receiptNo} onChange={(e) => setReceiptNo(e.target.value)} placeholder="Receipt No" className="px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg" />
        </div>
        <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Mobile" className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg" />

        <div className="space-y-2">
          {rows.map((r, i) => (
            <div key={i} className="grid grid-cols-12 gap-2 items-center">
              <input
                value={r.desc}
                onChange={(e) => setRows(rows.map((row, idx) => (idx === i ? { ...row, desc: e.target.value } : row)))}
                className="col-span-6 px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
              />
              <input
                type="number"
                value={r.qty}
                onChange={(e) => setRows(rows.map((row, idx) => (idx === i ? { ...row, qty: Number(e.target.value) || 1 } : row)))}
                className="col-span-2 px-2 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
              />
              <input
                type="number"
                value={r.rate}
                onChange={(e) => setRows(rows.map((row, idx) => (idx === i ? { ...row, rate: Number(e.target.value) || 0 } : row)))}
                className="col-span-3 px-2 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
              />
              <button type="button" onClick={() => setRows(rows.filter((_, idx) => idx !== i))} className="col-span-1 text-red-600 flex justify-center">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => setRows([...rows, { desc: 'सेवा शुल्क', qty: 1, rate: 50 }])}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:underline"
          >
            <Plus className="w-3.5 h-3.5" />
            {lang === 'mr' ? 'नवीन सेवा ओळ जोडा' : 'Add Service Line'}
          </button>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800"
        >
          <Printer className="w-4 h-4" />
          {lang === 'mr' ? 'पावती प्रिंट करा' : 'Print Receipt'}
        </button>
      </div>

      <div className="lg:col-span-7 bg-slate-100 border border-slate-200 rounded-xl p-6">
        <div className="print-sheet bg-white border border-slate-300 p-6 space-y-5 text-sm">
          <div className="flex justify-between items-start border-b border-slate-300 pb-4">
            <div>
              <h3 className="text-base font-bold text-slate-950">CSC King, रणदिवेवाडी</h3>
              <p className="text-xs text-slate-600">ग्राहक सेवा पावती / Service Receipt</p>
            </div>
            <div className="text-right font-mono text-xs text-slate-600">
              <p>No: {receiptNo}</p>
              <p>Date: {new Date().toLocaleDateString('en-IN')}</p>
            </div>
          </div>
          <div className="text-xs text-slate-700">
            <strong>ग्राहकाचे नाव:</strong> {customer} · <span className="font-mono">{phone}</span>
          </div>
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-300 text-slate-600">
                <th className="py-2 text-left">तपशील</th>
                <th className="py-2 text-right">संख्या</th>
                <th className="py-2 text-right">दर (₹)</th>
                <th className="py-2 text-right">रक्कम (₹)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {rows.map((r, i) => (
                <tr key={i}>
                  <td className="py-2">{r.desc}</td>
                  <td className="py-2 text-right font-mono">{r.qty}</td>
                  <td className="py-2 text-right font-mono">{r.rate}</td>
                  <td className="py-2 text-right font-mono font-semibold">{r.qty * r.rate}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-slate-900 font-bold text-sm">
                <td colSpan={3} className="py-2.5 text-right">एकूण रक्कम :</td>
                <td className="py-2.5 text-right font-mono">₹ {total}</td>
              </tr>
            </tfoot>
          </table>
          <div className="pt-4 flex justify-between text-xs text-slate-500">
            <span>धन्यवाद! पुन्हा भेट द्या.</span>
            <span>अधिकृत केंद्र चालक सही</span>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ---------------- 2. Shop Service Rate Board ---------------- */
const RateBoardTool: React.FC<{ lang: Lang; rates: RateItem[]; onSaveRates: (r: RateItem[]) => void }> = ({
  lang,
  rates,
  onSaveRates,
}) => {
  const [draft, setDraft] = useState<RateItem[]>(rates);
  const [savedNotice, setSavedNotice] = useState(false);

  const save = () => {
    onSaveRates(draft);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <p className="text-xs text-slate-600">
          {lang === 'mr'
            ? 'दरपत्रक बदलून "सेव्ह करा" दाबा. हा डेटा तुमच्या ब्राउझरमध्ये कायम सेव्ह राहील.'
            : 'Edit your shop rates below and save locally in this browser.'}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setDraft([...draft, { id: `r-${Date.now()}`, serviceMr: 'नवीन सेवा', serviceEn: 'New Service', unitMr: 'प्रति अर्ज', unitEn: 'Per Form', rate: 50 }])}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold hover:bg-slate-50"
          >
            <Plus className="w-3.5 h-3.5" />
            {lang === 'mr' ? 'सेवा जोडा' : 'Add Row'}
          </button>
          <button
            type="button"
            onClick={() => setDraft(DEFAULT_RATES)}
            className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold hover:bg-slate-50"
          >
            {lang === 'mr' ? 'मूळ दर' : 'Reset'}
          </button>
          <button
            type="button"
            onClick={save}
            className="px-4 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800"
          >
            {savedNotice ? (lang === 'mr' ? 'सेव्ह झाले!' : 'Saved!') : lang === 'mr' ? 'सेव्ह करा' : 'Save Rates'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800"
          >
            <Printer className="w-3.5 h-3.5" />
            {lang === 'mr' ? 'प्रिंट बोर्ड' : 'Print Board'}
          </button>
        </div>
      </div>

      <div className="print-sheet bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold">CSC King, रणदिवेवाडी — अधिकृत सेवा दरपत्रक</h3>
            <p className="text-xs text-slate-300">ग्राहकांच्या सोयीसाठी पारदर्शक सेवा दर</p>
          </div>
          <span className="font-mono text-xs text-amber-300">INR (₹)</span>
        </div>
        <div className="divide-y divide-slate-200">
          {draft.map((item, idx) => (
            <div key={item.id} className="grid grid-cols-12 gap-3 px-6 py-3 items-center text-sm">
              <div className="col-span-6">
                <input
                  value={lang === 'mr' ? item.serviceMr : item.serviceEn}
                  onChange={(e) => {
                    const val = e.target.value;
                    setDraft(draft.map((r, i) => (i === idx ? { ...r, [lang === 'mr' ? 'serviceMr' : 'serviceEn']: val } : r)));
                  }}
                  className="w-full font-medium text-slate-900 bg-transparent border-b border-transparent focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div className="col-span-3">
                <input
                  value={lang === 'mr' ? item.unitMr : item.unitEn}
                  onChange={(e) => {
                    const val = e.target.value;
                    setDraft(draft.map((r, i) => (i === idx ? { ...r, [lang === 'mr' ? 'unitMr' : 'unitEn']: val } : r)));
                  }}
                  className="w-full text-xs text-slate-500 bg-transparent border-b border-transparent focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div className="col-span-2 text-right">
                <input
                  type="number"
                  value={item.rate}
                  onChange={(e) => setDraft(draft.map((r, i) => (i === idx ? { ...r, rate: Number(e.target.value) || 0 } : r)))}
                  className="w-20 text-right font-mono font-bold text-slate-900 bg-transparent border-b border-transparent focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div className="col-span-1 text-right no-print">
                <button type="button" onClick={() => setDraft(draft.filter((_, i) => i !== idx))} className="text-red-500 hover:text-red-700">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ---------------- 3. Exam Age Calculator ---------------- */
const AgeCalculatorTool: React.FC<{ lang: Lang }> = ({ lang }) => {
  const [dob, setDob] = useState('1998-04-04');
  const [asOf, setAsOf] = useState('2026-11-14');

  const computeAge = () => {
    const start = new Date(dob);
    const end = new Date(asOf);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) return null;

    let years = end.getFullYear() - start.getFullYear();
    let months = end.getMonth() - start.getMonth();
    let days = end.getDate() - start.getDate();

    if (days < 0) {
      months -= 1;
      const prevMonthDays = new Date(end.getFullYear(), end.getMonth(), 0).getDate();
      days += prevMonthDays;
    }
    if (months < 0) {
      years -= 1;
      months += 12;
    }
    const totalDays = Math.floor((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    return { years, months, days, totalDays };
  };

  const age = computeAge();

  return (
    <div className="max-w-xl space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            {lang === 'mr' ? 'जन्म दिनांक (Date of Birth)' : 'Date of Birth'}
          </label>
          <input type="date" value={dob} onChange={(e) => setDob(e.target.value)} className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg bg-white" />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            {lang === 'mr' ? 'परीक्षा कट-ऑफ तारीख (As on Date)' : 'Age As On Date'}
          </label>
          <input type="date" value={asOf} onChange={(e) => setAsOf(e.target.value)} className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg bg-white" />
        </div>
      </div>

      {age ? (
        <div className="grid grid-cols-3 gap-4 bg-slate-50 border border-slate-200 rounded-xl p-6 text-center">
          <div>
            <p className="text-3xl font-bold font-mono text-blue-800">{age.years}</p>
            <p className="text-xs text-slate-600 mt-1">{lang === 'mr' ? 'वर्षे (Years)' : 'Years'}</p>
          </div>
          <div>
            <p className="text-3xl font-bold font-mono text-blue-800">{age.months}</p>
            <p className="text-xs text-slate-600 mt-1">{lang === 'mr' ? 'महिने (Months)' : 'Months'}</p>
          </div>
          <div>
            <p className="text-3xl font-bold font-mono text-blue-800">{age.days}</p>
            <p className="text-xs text-slate-600 mt-1">{lang === 'mr' ? 'दिवस (Days)' : 'Days'}</p>
          </div>
          <div className="col-span-3 pt-3 border-t border-slate-200 text-xs text-slate-600 font-mono">
            {lang === 'mr' ? `एकूण दिवस: ${age.totalDays.toLocaleString('en-IN')} दिवस` : `Total: ${age.totalDays.toLocaleString('en-IN')} days`}
          </div>
        </div>
      ) : (
        <p className="text-xs text-red-600">{lang === 'mr' ? 'योग्य तारखा निवडा.' : 'End date must be after birth date.'}</p>
      )}
    </div>
  );
};

/* ---------------- 4. Loan EMI & Academic Percentage Calculator ---------------- */
const EmiAndPercentTool: React.FC<{ lang: Lang }> = ({ lang }) => {
  const [principal, setPrincipal] = useState(200000);
  const [rate, setRate] = useState(9.5);
  const [months, setMonths] = useState(36);
  const [obtained, setObtained] = useState(485);
  const [totalMarks, setTotalMarks] = useState(600);

  const r = rate / 12 / 100;
  const emi = r > 0 ? (principal * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1) : principal / Math.max(1, months);
  const totalPay = emi * months;
  const interest = totalPay - principal;
  const pct = totalMarks > 0 ? ((obtained / totalMarks) * 100).toFixed(2) : '0.00';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="border border-slate-200 rounded-xl p-5 bg-slate-50 space-y-4">
        <h4 className="text-sm font-bold text-slate-900">
          {lang === 'mr' ? 'कर्ज हप्ता (Loan EMI) कॅल्क्युलेटर' : 'Loan EMI Calculator'}
        </h4>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block text-xs text-slate-600 mb-1">{lang === 'mr' ? 'रक्कम (₹)' : 'Amount (₹)'}</label>
            <input type="number" value={principal} onChange={(e) => setPrincipal(Number(e.target.value) || 0)} className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg bg-white" />
          </div>
          <div>
            <label className="block text-xs text-slate-600 mb-1">{lang === 'mr' ? 'व्याजदर (%)' : 'Rate (%)'}</label>
            <input type="number" step="0.1" value={rate} onChange={(e) => setRate(Number(e.target.value) || 0)} className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg bg-white" />
          </div>
          <div>
            <label className="block text-xs text-slate-600 mb-1">{lang === 'mr' ? 'महिने' : 'Months'}</label>
            <input type="number" value={months} onChange={(e) => setMonths(Number(e.target.value) || 1)} className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg bg-white" />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3 pt-3 border-t border-slate-200 text-xs">
          <div>
            <span className="text-slate-500 block">{lang === 'mr' ? 'मासिक EMI' : 'Monthly EMI'}</span>
            <strong className="text-base font-mono text-blue-800">₹ {Math.round(emi).toLocaleString('en-IN')}</strong>
          </div>
          <div>
            <span className="text-slate-500 block">{lang === 'mr' ? 'एकूण व्याज' : 'Total Interest'}</span>
            <strong className="text-base font-mono text-slate-900">₹ {Math.round(interest).toLocaleString('en-IN')}</strong>
          </div>
          <div>
            <span className="text-slate-500 block">{lang === 'mr' ? 'एकूण भरणा' : 'Total Payable'}</span>
            <strong className="text-base font-mono text-slate-900">₹ {Math.round(totalPay).toLocaleString('en-IN')}</strong>
          </div>
        </div>
      </div>

      <div className="border border-slate-200 rounded-xl p-5 bg-slate-50 space-y-4">
        <h4 className="text-sm font-bold text-slate-900">
          {lang === 'mr' ? 'परीक्षा गुण टक्केवारी (Marks %)' : 'Marks Percentage Calculator'}
        </h4>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-slate-600 mb-1">{lang === 'mr' ? 'मिळालेले गुण' : 'Obtained Marks'}</label>
            <input type="number" value={obtained} onChange={(e) => setObtained(Number(e.target.value) || 0)} className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg bg-white" />
          </div>
          <div>
            <label className="block text-xs text-slate-600 mb-1">{lang === 'mr' ? 'एकूण गुण' : 'Out Of Total'}</label>
            <input type="number" value={totalMarks} onChange={(e) => setTotalMarks(Number(e.target.value) || 1)} className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg bg-white" />
          </div>
        </div>
        <div className="pt-3 border-t border-slate-200 flex items-baseline justify-between">
          <span className="text-xs text-slate-600">{lang === 'mr' ? 'निकाल टक्केवारी:' : 'Calculated Percentage:'}</span>
          <strong className="text-2xl font-mono text-emerald-700">{pct}%</strong>
        </div>
      </div>
    </div>
  );
};

/* ---------------- 5. UPI QR Generator & Direct WhatsApp ---------------- */
const QrAndWhatsappTool: React.FC<{ lang: Lang }> = ({ lang }) => {
  const [upiId, setUpiId] = useState('randivewadicsc@okaxis');
  const [payee, setPayee] = useState('CSC King');
  const [amount, setAmount] = useState('50');
  const [qrUrl, setQrUrl] = useState('');
  const [waPhone, setWaPhone] = useState('9823000000');
  const [waText, setWaText] = useState('नमस्कार, CSC King रणदिवेवाडी मधून संपर्क.');

  useEffect(() => {
    const upiString = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(payee)}${
      amount ? `&am=${encodeURIComponent(amount)}` : ''
    }&cu=INR`;
    QRCode.toDataURL(upiString, { width: 260, margin: 2 }).then(setQrUrl).catch(() => {});
  }, [upiId, payee, amount]);

  const cleanPhone = waPhone.replace(/\D/g, '');
  const fullWaPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
  const waHref = `https://wa.me/${fullWaPhone}?text=${encodeURIComponent(waText)}`;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="border border-slate-200 rounded-xl p-5 bg-slate-50 space-y-4">
        <h4 className="text-sm font-bold text-slate-900">
          {lang === 'mr' ? 'UPI पेमेंट QR कोड जनरेटर' : 'UPI Payment QR Generator'}
        </h4>
        <div className="space-y-3">
          <input value={upiId} onChange={(e) => setUpiId(e.target.value)} placeholder="UPI ID (e.g. name@oksbi)" className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg bg-white" />
          <div className="grid grid-cols-2 gap-3">
            <input value={payee} onChange={(e) => setPayee(e.target.value)} placeholder="Shop Name" className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white" />
            <input value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Amount (optional)" className="px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg bg-white" />
          </div>
        </div>
        {qrUrl && (
          <div className="flex items-center gap-4 pt-2">
            <img src={qrUrl} alt="UPI QR Code" className="w-36 h-36 border border-slate-300 bg-white p-1.5 rounded-lg" />
            <button
              type="button"
              onClick={() => downloadDataUrl(qrUrl, 'seva-kendra-upi-qr.png')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800"
            >
              <Download className="w-4 h-4" />
              {lang === 'mr' ? 'QR डाउनलोड' : 'Download QR'}
            </button>
          </div>
        )}
      </div>

      <div className="border border-slate-200 rounded-xl p-5 bg-slate-50 space-y-4">
        <h4 className="text-sm font-bold text-slate-900">
          {lang === 'mr' ? 'नंबर सेव्ह न करता थेट WhatsApp संदेश' : 'WhatsApp Direct (No Contact Save)'}
        </h4>
        <input value={waPhone} onChange={(e) => setWaPhone(e.target.value)} placeholder="10-digit Mobile Number" className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg bg-white" />
        <textarea rows={3} value={waText} onChange={(e) => setWaText(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white" />
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800"
        >
          <ExternalLink className="w-4 h-4" />
          {lang === 'mr' ? 'WhatsApp चॅट उघडा' : 'Open WhatsApp Chat'}
        </a>
      </div>
    </div>
  );
};
