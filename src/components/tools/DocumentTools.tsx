import React, { useState } from 'react';
import { Printer, Copy, Check } from 'lucide-react';
import type { Lang, ToolId } from '../../data/catalog';

interface Props {
  toolId: ToolId;
  lang: Lang;
}

export const DocumentTools: React.FC<Props> = ({ toolId, lang }) => {
  if (toolId === 'application-generator') return <ApplicationGenerator lang={lang} />;
  if (toolId === 'affidavit-format') return <AffidavitGenerator lang={lang} />;
  return null;
};

/* ---------------- 1. Maharashtra Govt & Bank Application Generator ---------------- */
const APP_TEMPLATES = [
  {
    id: 'income',
    labelMr: 'उत्पन्न दाखल्यासाठी अर्ज (तहसीलदार)',
    labelEn: 'Income Certificate Application (Tehsildar)',
    toMr: 'मा. तहसीलदार सो.,\nतहसील कार्यालय, तालुका कार्यालय',
    subMr: 'विषय : वार्षिक उत्पन्न दाखला मिळणेबाबत.',
    bodyMr:
      'महोदय,\n\nसविनय अर्ज सादर करण्यात येतो की, मी खालील सही करणार मु. पो. रणदिवेवाडी येथील कायमचा रहिवासी आहे. मला शैक्षणिक / शासकीय योजना कामासाठी मागील आर्थिक वर्षाच्या उत्पन्नाचा दाखला आवश्यक आहे.\n\nमाझे सर्व कुटुंबाचे सर्व मार्गाने मिळणारे एकूण वार्षिक उत्पन्न अंदाजे रु. १,२०,०००/- इतके आहे. सोबत आधार कार्ड, रेशन कार्ड व तलाठी अहवाल जोडला आहे. तरी कृपया मला उत्पन्न दाखला मिळावा, ही विनंती.',
  },
  {
    id: 'domicile',
    labelMr: 'रहिवासी प्रमाणपत्र अर्ज (ग्रामपंचायत/तहसील)',
    labelEn: 'Domicile Certificate Request',
    toMr: 'मा. सरपंच / ग्रामसेवक सो.,\nग्रामपंचायत रणदिवेवाडी',
    subMr: 'विषय : रहिवासी दाखला मिळणेबाबत.',
    bodyMr:
      'महोदय,\n\nउपरोक्त विषयान्वये विनंती की, मी मु. पो. रणदिवेवाडी येथील गेल्या १५ वर्षांपासूनचा कायमचा रहिवासी आहे. मला शासकीय कार्यालयासाठी / महाविद्यालयात सादर करण्यासाठी रहिवासी दाखल्याची आवश्यकता आहे.\n\nतरी आपण मला ग्रामपंचायतीचा रहिवासी दाखला द्यावा, ही नम्र विनंती.',
  },
  {
    id: 'bank-kyc',
    labelMr: 'बँक खाते KYC व आधार लिंक अर्ज',
    labelEn: 'Bank Account KYC & Aadhaar Seeding',
    toMr: 'मा. शाखा व्यवस्थापक सो.,\nबँक शाखा कार्यालय',
    subMr: 'विषय : बँक खात्याचे e-KYC व आधार NPCI लिंक करणेबाबत.',
    bodyMr:
      'महोदय,\n\nमी आपल्या शाखेतील बचत खातेधारक आहे. शासकीय योजनांचे अनुदान (DBT / पी.एम. किसान / लाडकी बहीण) माझ्या खात्यात जमा होण्यासाठी माझे आधार कार्ड NPCI लिंक व खाते KYC अपडेट करणे आवश्यक आहे.\n\nसोबत आधार कार्ड व पासबुकची झेरॉक्स प्रत जोडली आहे. तरी कृपया माझे खाते तात्काळ अपडेट करावे, ही विनंती.',
  },
  {
    id: 'ration',
    labelMr: 'रेशनकार्डमध्ये नाव समाविष्ट / कमी करणे अर्ज',
    labelEn: 'Ration Card Member Update Request',
    toMr: 'मा. पुरवठा अधिकारी सो.,\nतहसील पुरवठा विभाग',
    subMr: 'विषय : शिधापत्रिकेमध्ये (रेशनकार्ड) नवीन नाव समाविष्ट करणेबाबत.',
    bodyMr:
      'महोदय,\n\nमी रणदिवेवाडी येथील रहिवासी असून आमच्या कुटुंबाच्या शिधापत्रिकेत नवीन सदस्याचे नाव समाविष्ट करावयाचे आहे. सोबत सर्व सदस्यांचे आधार कार्ड व आवश्यक पुरावे जोडले आहेत. तरी योग्य ती कार्यवाही करावी, ही विनंती.',
  },
];

const ApplicationGenerator: React.FC<{ lang: Lang }> = ({ lang }) => {
  const [tplId, setTplId] = useState('income');
  const [applicant, setApplicant] = useState('श्री. रमेश पांडुरंग रणदिवे');
  const [address, setAddress] = useState('मु. पो. रणदिवेवाडी, महाराष्ट्र');
  const [mobile, setMobile] = useState('9823000000');
  const [dateStr, setDateStr] = useState('14/11/2026');
  const current = APP_TEMPLATES.find((t) => t.id === tplId) || APP_TEMPLATES[0];
  const [toText, setToText] = useState(current.toMr);
  const [subject, setSubject] = useState(current.subMr);
  const [body, setBody] = useState(current.bodyMr);
  const [copied, setCopied] = useState(false);

  const selectTemplate = (id: string) => {
    setTplId(id);
    const t = APP_TEMPLATES.find((item) => item.id === id);
    if (t) {
      setToText(t.toMr);
      setSubject(t.subMr);
      setBody(t.bodyMr);
    }
  };

  const fullText = `दिनांक: ${dateStr}\n\nप्रति,\n${toText}\n\n${subject}\n\n${body}\n\nआपला विश्वासू,\n${applicant}\nपत्ता: ${address}\nमोबाईल: ${mobile}`;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-5 space-y-3 no-print">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            {lang === 'mr' ? 'अर्जाचा प्रकार निवडा' : 'Choose Application Format'}
          </label>
          <select
            value={tplId}
            onChange={(e) => selectTemplate(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            {APP_TEMPLATES.map((t) => (
              <option key={t.id} value={t.id}>
                {lang === 'mr' ? t.labelMr : t.labelEn}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-slate-600 mb-1">{lang === 'mr' ? 'अर्जदाराचे नाव' : 'Applicant Name'}</label>
            <input value={applicant} onChange={(e) => setApplicant(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs text-slate-600 mb-1">{lang === 'mr' ? 'दिनांक' : 'Date'}</label>
            <input value={dateStr} onChange={(e) => setDateStr(e.target.value)} className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-slate-600 mb-1">{lang === 'mr' ? 'पत्ता' : 'Address'}</label>
            <input value={address} onChange={(e) => setAddress(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs text-slate-600 mb-1">{lang === 'mr' ? 'मोबाईल' : 'Mobile'}</label>
            <input value={mobile} onChange={(e) => setMobile(e.target.value)} className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg" />
          </div>
        </div>

        <div>
          <label className="block text-xs text-slate-600 mb-1">{lang === 'mr' ? 'प्रति (To)' : 'Recipient (To)'}</label>
          <textarea rows={2} value={toText} onChange={(e) => setToText(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
        </div>

        <div>
          <label className="block text-xs text-slate-600 mb-1">{lang === 'mr' ? 'विषय' : 'Subject'}</label>
          <input value={subject} onChange={(e) => setSubject(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
        </div>

        <div>
          <label className="block text-xs text-slate-600 mb-1">{lang === 'mr' ? 'अर्जाचा मजकूर (संपादन करण्यायोग्य)' : 'Application Body'}</label>
          <textarea rows={5} value={body} onChange={(e) => setBody(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800"
          >
            <Printer className="w-4 h-4" />
            {lang === 'mr' ? 'A4 अर्ज प्रिंट करा' : 'Print A4 Letter'}
          </button>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(fullText);
              setCopied(true);
              setTimeout(() => setCopied(false), 1800);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-sm font-semibold text-slate-700"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-700" /> : <Copy className="w-4 h-4" />}
            {copied ? (lang === 'mr' ? 'कॉपी झाले' : 'Copied') : lang === 'mr' ? 'कॉपी' : 'Copy'}
          </button>
        </div>
      </div>

      <div className="lg:col-span-7 bg-slate-100 border border-slate-200 rounded-xl p-6">
        <div className="print-sheet bg-white border border-slate-300 p-8 min-h-[520px] text-sm leading-relaxed text-slate-900 space-y-5">
          <div className="text-right font-mono text-xs text-slate-600">दिनांक : {dateStr}</div>
          <div className="whitespace-pre-line font-medium">
            प्रति,{'\n'}
            {toText}
          </div>
          <div className="font-bold underline underline-offset-4">{subject}</div>
          <div className="whitespace-pre-line">{body}</div>
          <div className="pt-8 flex justify-end">
            <div className="text-left space-y-1">
              <p className="font-semibold">आपला विश्वासू,</p>
              <p className="pt-6 font-bold">{applicant}</p>
              <p className="text-xs text-slate-600">{address}</p>
              <p className="text-xs font-mono text-slate-600">मो. {mobile}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ---------------- 2. Self-Declaration & Affidavit Maker ---------------- */
const AffidavitGenerator: React.FC<{ lang: Lang }> = ({ lang }) => {
  const [name, setName] = useState('सौ. सुनिता संजय रणदिवे');
  const [age, setAge] = useState('34');
  const [aadhaarLast4, setAadhaarLast4] = useState('4821');
  const [village, setVillage] = useState('रणदिवेवाडी');
  const [purpose, setPurpose] = useState('उत्पन्न व रहिवासी दाखला');
  const [dateStr, setDateStr] = useState('14/11/2026');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-4 space-y-3 no-print">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">{lang === 'mr' ? 'अर्जदाराचे पूर्ण नाव' : 'Declarant Full Name'}</label>
          <input value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">{lang === 'mr' ? 'वय' : 'Age'}</label>
            <input value={age} onChange={(e) => setAge(e.target.value)} className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">{lang === 'mr' ? 'आधार शेवटचे ४ अंक' : 'Aadhaar Last 4'}</label>
            <input value={aadhaarLast4} onChange={(e) => setAadhaarLast4(e.target.value)} className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg" />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">{lang === 'mr' ? 'गाव / पत्ता' : 'Village / Address'}</label>
          <input value={village} onChange={(e) => setVillage(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">{lang === 'mr' ? 'कोणत्या दाखल्यासाठी' : 'Certificate Purpose'}</label>
          <input value={purpose} onChange={(e) => setPurpose(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">{lang === 'mr' ? 'दिनांक' : 'Date'}</label>
          <input value={dateStr} onChange={(e) => setDateStr(e.target.value)} className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg" />
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800"
        >
          <Printer className="w-4 h-4" />
          {lang === 'mr' ? 'स्वयंघोषणापत्र प्रिंट करा' : 'Print Self-Declaration'}
        </button>
      </div>

      <div className="lg:col-span-8 bg-slate-100 border border-slate-200 rounded-xl p-6">
        <div className="print-sheet bg-white border border-slate-300 p-8 text-sm leading-relaxed text-slate-900 space-y-5">
          <div className="text-center border-b border-slate-300 pb-3">
            <h3 className="text-lg font-bold">स्वयंघोषणापत्र (Self-Declaration)</h3>
            <p className="text-xs text-slate-600">महाराष्ट्र लोकसेवा हक्क अधिनियम अंतर्गत ({purpose})</p>
          </div>
          <p>
            मी <strong>{name}</strong>, वय <strong>{age}</strong> वर्षे, आधार क्र. XXXX-XXXX-<strong>{aadhaarLast4}</strong>, व्यवसाय - शेती/घरगुती, रा. <strong>{village}</strong>, महाराष्ट्र येथील कायमचा रहिवासी आहे.
          </p>
          <p>
            मी याद्वारे सत्य प्रतिज्ञेवर घोषित करतो/करते की, <strong>{purpose}</strong> मिळवण्यासाठी अर्जासोबत सादर केलेली सर्व माहिती व कागदपत्रे ही माझ्या माहितीप्रमाणे पूर्णपणे खरी व बिनचूक आहेत.
          </p>
          <p>
            सदरची माहिती खोटी किंवा चुकीची आढळल्यास भारतीय दंड संहितेनुसार होणाऱ्या कायदेशीर कारवाईस मी स्वतः जबाबदार राहीन याची मला पूर्ण जाणीव आहे.
          </p>
          <div className="pt-10 flex justify-between items-end text-xs">
            <div>
              <p>ठिकाण : {village}</p>
              <p className="mt-1">दिनांक : {dateStr}</p>
            </div>
            <div className="text-center">
              <p className="border-t border-slate-400 pt-1 px-6 font-semibold">अर्जदाराची सही / अंगठा</p>
              <p className="mt-0.5 text-slate-600">({name})</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
