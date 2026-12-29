export type Lang = 'mr' | 'en';

export type ToolCategory =
  | 'all'
  | 'photo'
  | 'print'
  | 'pdf'
  | 'docs'
  | 'billing'
  | 'calc';

export type ToolId =
  | 'document-scanner'
  | 'photo-resizer'
  | 'passport-studio'
  | 'name-date-photo'
  | 'photo-sign-joiner'
  | 'pvc-card-print'
  | 'biodata-maker'
  | 'wedding-invitation'
  | 'visiting-card'
  | 'pdf-merger'
  | 'pdf-splitter'
  | 'jpg-to-pdf'
  | 'pdf-watermark'
  | 'application-generator'
  | 'affidavit-format'
  | 'job-resume-maker'
  | 'invoice-receipt'
  | 'rate-list'
  | 'age-calculator'
  | 'emi-calculator'
  | 'qr-whatsapp';

export interface ToolDefinition {
  id: ToolId;
  cat: Exclude<ToolCategory, 'all'>;
  nameMr: string;
  nameEn: string;
  descMr: string;
  descEn: string;
  metaMr: string;
  metaEn: string;
  featured?: boolean;
}

export interface CitizenService {
  id: string;
  categoryMr: string;
  categoryEn: string;
  nameMr: string;
  nameEn: string;
  docsMr: string[];
  docsEn: string[];
  timelineMr: string;
  timelineEn: string;
  feeNoteMr: string;
  feeNoteEn: string;
}

export interface OfficialPortal {
  id: string;
  nameMr: string;
  nameEn: string;
  descMr: string;
  descEn: string;
  url: string;
  groupMr: string;
  groupEn: string;
}

export interface RateItem {
  id: string;
  serviceMr: string;
  serviceEn: string;
  unitMr: string;
  unitEn: string;
  rate: number;
}

export const CATEGORIES: { id: ToolCategory; nameMr: string; nameEn: string }[] = [
  { id: 'all', nameMr: 'सर्व टूल्स', nameEn: 'All Tools' },
  { id: 'photo', nameMr: 'फोटो व सही', nameEn: 'Photo & Sign' },
  { id: 'print', nameMr: 'प्रिंट हब व ID कार्ड', nameEn: 'Print Hub & ID' },
  { id: 'pdf', nameMr: 'PDF टूल्स', nameEn: 'PDF Suite' },
  { id: 'docs', nameMr: 'अर्ज व प्रतिज्ञापत्र', nameEn: 'Forms & Docs' },
  { id: 'billing', nameMr: 'बिल व दरपत्रक', nameEn: 'Billing & Rates' },
  { id: 'calc', nameMr: 'कॅल्क्युलेटर व QR', nameEn: 'Calculators & QR' },
];

export const TOOLS: ToolDefinition[] = [
  {
    id: 'document-scanner',
    cat: 'print',
    nameMr: 'AI युनिव्हर्सल डॉक्युमेंट स्कॅनर (Front & Back)',
    nameEn: 'AI Universal Document Scanner (Front & Back)',
    descMr: 'आधार, पॅन, मतदान, लायसन्स, पासपोर्ट व दाखल्यांची पुढील-मागील बाजू ऑटो-डिटेक्ट करून ४ कोपरे सरळ क्रॉप, स्पष्ट स्कॅन व JPG/PNG/PDF बनवा.',
    descEn: 'Auto-detect & perspective-crop Front and Back of Aadhaar, PAN, Voter ID, Passport & certificates with manual 4-corner edit and PDF export.',
    metaMr: 'AI + CV ऑटो-क्रॉप · Front & Back',
    metaEn: 'AI + CV Auto-Crop · Front & Back',
    featured: true,
  },
  {
    id: 'pvc-card-print',
    cat: 'print',
    nameMr: 'PAN, आधार व PVC कार्ड प्रिंट (A4)',
    nameEn: 'PAN, Aadhaar & PVC Card Print',
    descMr: 'कोणत्याही ओळखपत्राची पुढील व मागील बाजू अचूक 85.6 × 54 mm आकारात A4 शीटवर प्रिंटसाठी तयार करा.',
    descEn: 'Crop and align front & back of PAN, Aadhaar, Voter or Ayushman cards at exact 85.6 × 54 mm size on A4.',
    metaMr: 'प्रिंट हब · A4 / PVC कट मार्गदर्शक',
    metaEn: 'Print Hub · A4 / PVC Cut Guides',
    featured: true,
  },
  {
    id: 'biodata-maker',
    cat: 'print',
    nameMr: 'मराठी विवाह बायोडाटा मेकर (Marriage Biodata)',
    nameEn: 'Marathi Marriage Biodata Maker (24 Templates)',
    descMr: '८ HD डिझाईन्स + १६ पारंपारिक व आधुनिक टेम्पलेट्स, मसुदा (Draft) सेव्ह व रिस्टोअर, फोटो झूम/क्रॉपसह HD A4 PDF, JPG आणि PNG तयार करा (डाउनलोड ₹2).',
    descEn: 'Marathi marriage biodata studio with 8 HD illustrated designs, 16 classic frames, saved drafts, backup/restore, and watermark-free A4 PDF/JPG/PNG (₹2 download).',
    metaMr: '२४ टेम्पलेट्स · ड्राफ्ट सेव्ह · ₹2 डाउनलोड',
    metaEn: '24 Templates · Draft Save · ₹2 Download',
    featured: true,
  },
  {
    id: 'wedding-invitation',
    cat: 'print',
    nameMr: 'मराठी लग्नपत्रिका मेकर (Wedding Card Maker)',
    nameEn: 'Marathi Wedding Invitation Card Maker (22 HD Templates)',
    descMr: '२२ सुंदर ओरिजिनल मराठी लग्नपत्रिका टेम्पलेट्स (मंडप सीन, पेशवाई, पालखी, येवला पैठणी, राजेशाही, फ्लोरल, गणपती, मोरपंखी, मंदिर, द्विपट्टी) — ड्रॅग-अँड-ड्रॉप एडिटर व HD PNG, JPG, PDF डाउनलोड (₹2).',
    descEn: '22 original HD Marathi wedding invitation templates with drag-and-drop Unicode editor, photo upload, Undo/Redo, and watermark-free PNG, JPG & PDF downloads (₹2).',
    metaMr: '२२ HD टेम्पलेट्स · ₹2 डाउनलोड',
    metaEn: '22 HD Templates · ₹2 Download',
    featured: true,
  },
  {
    id: 'passport-studio',
    cat: 'photo',
    nameMr: 'पासपोर्ट फोटो शीट मेकर (4×6 / A4)',
    nameEn: 'Passport Photo Sheet Studio',
    descMr: 'फोटो अपलोड करताच क्रॉप (Crop), मोफत AI बॅकग्राउंड रिमूव्हर, स्टुडिओ रंग, फोटो बॉर्डर व कटिंग लाईन्ससह 4×6 किंवा A4 शीट बनवा.',
    descEn: 'Auto photo crop, free browser AI background remover, studio colors, custom photo border and 4×6 / A4 print sheets.',
    metaMr: 'AI बॅकग्राउंड · क्रॉप · बॉर्डर',
    metaEn: 'AI BG Remove · Crop · Border',
    featured: true,
  },
  {
    id: 'photo-resizer',
    cat: 'photo',
    nameMr: 'फोटो व सही KB रिसायझर (ऑनलाईन फॉर्मसाठी)',
    nameEn: 'Photo & Signature KB Resizer',
    descMr: 'महाडीबीटी, पोलीस भरती, MPSC, SSC आणि पॅन कार्डसाठी अचूक पिक्सेल व KB मध्ये (20KB/50KB) फोटो साईझ करा.',
    descEn: 'Resize photos, signatures and thumbprints to exact pixel dimensions and target KB for MahaDBT, MPSC & PAN.',
    metaMr: 'अचूक KB नियंत्रण · JPG / PNG',
    metaEn: 'Exact KB Target · JPG / PNG',
    featured: true,
  },
  {
    id: 'name-date-photo',
    cat: 'photo',
    nameMr: 'फोटोवर नाव व तारीख जोडा',
    nameEn: 'Name & Date on Photo',
    descMr: 'सरकारी भरती व परीक्षा फॉर्मसाठी आवश्यक पांढऱ्या पट्टीवर उमेदवाराचे नाव आणि फोटोची तारीख प्रिंट करा.',
    descEn: 'Add clean white strip with candidate name and photo date for police, railway and SSC job applications.',
    metaMr: 'भरती फॉर्म · मानक स्वरुप',
    metaEn: 'Exam Standard · Custom KB',
  },
  {
    id: 'photo-sign-joiner',
    cat: 'photo',
    nameMr: 'फोटो आणि सही एकत्र करा',
    nameEn: 'Photo & Signature Joiner',
    descMr: 'फोटो आणि सही एकाच इमेजमध्ये उभ्या किंवा आडव्या स्वरूपात जोडून फॉर्मवर अपलोड करण्यासाठी तयार करा.',
    descEn: 'Combine passport photo and signature vertically or side-by-side into one single uploadable image.',
    metaMr: 'फोटो + सही · 1 फाइल',
    metaEn: 'Combined Image · Custom Border',
  },
  {
    id: 'visiting-card',
    cat: 'print',
    nameMr: 'व्हिजिटिंग कार्ड मेकर (Visiting Card Maker)',
    nameEn: 'Visiting Card Maker (10 Templates)',
    descMr: '१० आकर्षक व्यावसायिक मराठी टेम्पलेट्स, लोगो व मंडला वॉटरमार्कसह HD डिजीटल व्हिजिटिंग कार्ड (PNG) आणि १० कार्ड्सची A4 प्रिंट PDF तयार करा (डाउनलोड ₹2).',
    descEn: 'Design professional business visiting cards with 10 templates, custom logo, mandala watermark, HD PNG download and 10-up A4 print PDF (₹2 download).',
    metaMr: '१० टेम्पलेट्स · ₹2 डाउनलोड (PNG/PDF)',
    metaEn: '10 Templates · ₹2 Download (PNG/PDF)',
    featured: true,
  },
  {
    id: 'pdf-merger',
    cat: 'pdf',
    nameMr: 'PDF एकत्र करा (PDF Merger)',
    nameEn: 'PDF Merger',
    descMr: 'अनेक PDF कागदपत्रे (उदा. आधार, ७/१२, रेशनकार्ड) क्रमाने जोडून एकच परिपूर्ण PDF फाईल बनवा.',
    descEn: 'Merge multiple PDF documents locally in your browser in seconds with zero server uploads.',
    metaMr: 'PDF स्टुडिओ · क्रमाने जोडणी',
    metaEn: 'PDF Suite · Multi-File',
    featured: true,
  },
  {
    id: 'pdf-splitter',
    cat: 'pdf',
    nameMr: 'PDF पाने वेगळी करा (PDF Splitter)',
    nameEn: 'PDF Splitter & Extractor',
    descMr: 'मोठ्या PDF मधून हवी असलेली पाने (उदा. 1-3, 5) वेगळी काढून नवीन PDF डाउनलोड करा.',
    descEn: 'Extract specific page ranges or individual pages from any PDF file directly in the browser.',
    metaMr: 'PDF स्टुडिओ · पान निवड',
    metaEn: 'PDF Suite · Page Ranges',
  },
  {
    id: 'jpg-to-pdf',
    cat: 'pdf',
    nameMr: 'फोटोवरून PDF बनवा (JPG to PDF)',
    nameEn: 'JPG / PNG to PDF Converter',
    descMr: 'मोबाईलने काढलेले कागदपत्रांचे फोटो निवडून सुटसुटीत A4 आकाराची PDF फाईल तयार करा.',
    descEn: 'Convert scanned document photos (JPG/PNG) into a clean, print-ready multi-page A4 PDF.',
    metaMr: 'कागदपत्र स्कॅन · A4 PDF',
    metaEn: 'Document Scan · A4 PDF',
  },
  {
    id: 'pdf-watermark',
    cat: 'pdf',
    nameMr: 'PDF वर वॉटरमार्क / शिक्का लावा',
    nameEn: 'PDF Watermark Stamp',
    descMr: 'कागदपत्रांच्या सुरक्षिततेसाठी प्रत्येक पानावर "ONLY FOR OFFICE USE" किंवा केंद्राचे नाव वॉटरमार्क लावा.',
    descEn: 'Add diagonal text watermark across every page of a PDF document for secure verification copies.',
    metaMr: 'सुरक्षा · कस्टम मजकूर',
    metaEn: 'Verification · Custom Text',
  },
  {
    id: 'application-generator',
    cat: 'docs',
    nameMr: 'शासकीय व बँक अर्ज जनरेटर (मराठी/English)',
    nameEn: 'Govt & Bank Application Generator',
    descMr: 'रहिवासी, उत्पन्न, ७/१२ दुरुस्ती, रेशनकार्ड, बँक KYC आणि महावितरण अर्जाचे तयार नमुने भरा व प्रिंट करा.',
    descEn: 'Pre-formatted Marathi & English applications for Tehsildar, Gram Panchayat, Bank KYC & MSEDCL.',
    metaMr: 'मराठी व इंग्रजी · A4 प्रिंट',
    metaEn: 'Marathi & English · A4 Print',
    featured: true,
  },
  {
    id: 'affidavit-format',
    cat: 'docs',
    nameMr: 'स्वयंघोषणापत्र व प्रतिज्ञापत्र (Self-Declaration)',
    nameEn: 'Self-Declaration & Affidavit Maker',
    descMr: 'आपले सरकार पोर्टलसाठी आवश्यक रहिवासी, उत्पन्न, शैक्षणिक गॅप व नाव बदलाचे स्वयंघोषणापत्र तयार करा.',
    descEn: 'Generate Maharashtra Aaple Sarkar self-declarations for domicile, income, gap and name affidavit.',
    metaMr: 'आपले सरकार मानक · तात्काळ प्रिंट',
    metaEn: 'Aaple Sarkar Format · Print',
  },
  {
    id: 'job-resume-maker',
    cat: 'docs',
    nameMr: 'नोकरी रेझ्युमे मेकर (Job Resume / CV Maker)',
    nameEn: 'Professional Job Resume Maker (ATS CV)',
    descMr: 'शिक्षण, कामाचा अनुभव, प्रमुख कौशल्ये (MS-CIT, Tally, Typing), प्रकल्प, प्रमाणपत्रे व घोषणापत्रासह ५ प्रोफेशनल ATS टेम्पलेट्समध्ये HD A4 रेझ्युमे PDF तयार करा (डाउनलोड ₹2).',
    descEn: 'Build recruiter-ready resumes with Education, Work Experience, Skills, Projects/Certifications, and Declaration across 5 ATS & modern A4 layouts (₹2 download).',
    metaMr: '५ ATS टेम्पलेट्स · ₹2 डाउनलोड (PDF/JPG)',
    metaEn: '5 ATS Templates · ₹2 Download (PDF/JPG)',
    featured: true,
  },
  {
    id: 'invoice-receipt',
    cat: 'billing',
    nameMr: 'ग्राहक पावती व बिल जनरेटर',
    nameEn: 'Customer Receipt & Bill Maker',
    descMr: 'केंद्रातील कामांची पक्की पावती ग्राहकाच्या नावासह, सेवा तपशील व केंद्राच्या शिक्क्यासह प्रिंट करा.',
    descEn: 'Create clean itemized service receipts and bills with Randivewadi Seva Kendra header for customers.',
    metaMr: 'बिलिंग · ग्राहक पावती',
    metaEn: 'Billing · Printable Receipt',
  },
  {
    id: 'rate-list',
    cat: 'billing',
    nameMr: 'केंद्राचे अधिकृत सेवा दरपत्रक (Rate Board)',
    nameEn: 'Seva Kendra Service Rate Board',
    descMr: 'रणदिवेवाडी केंद्राचे दरपत्रक संपादित करा, या डिव्हाइसवर सेव्ह ठेवा आणि भिंतीवर लावण्यासाठी A4 प्रिंट काढा.',
    descEn: 'Manage, save locally and print a transparent official rate board for Aaple Sarkar & CSC services.',
    metaMr: 'केंद्र व्यवस्थापन · लोकल सेव्ह',
    metaEn: 'Shop Display · Saved Locally',
  },
  {
    id: 'age-calculator',
    cat: 'calc',
    nameMr: 'परीक्षा वयोमर्यादा कॅल्क्युलेटर (Age)',
    nameEn: 'Exam Cut-off Age Calculator',
    descMr: 'जन्मतारखेवरून ठराविक परीक्षा तारखेपर्यंत अचूक वय (वर्षे, महिने, दिवस) मोजा.',
    descEn: 'Calculate exact years, months and days between birth date and any government exam cut-off date.',
    metaMr: 'परीक्षा गणना · अचूक दिवस',
    metaEn: 'Exam Utility · Exact Days',
  },
  {
    id: 'emi-calculator',
    cat: 'calc',
    nameMr: 'कर्ज हप्ता (EMI) व गुण टक्केवारी कॅल्क्युलेटर',
    nameEn: 'Loan EMI & Percentage / CGPA',
    descMr: 'पीक कर्ज, वाहन किंवा घर कर्जाचा मासिक हप्ता (EMI) तसेच १०वी/१२वी गुण टक्केवारी व CGPA काढा.',
    descEn: 'Calculate monthly loan EMI with interest breakdown alongside academic marks percentage and CGPA.',
    metaMr: 'आर्थिक व शैक्षणिक गणना',
    metaEn: 'Finance & Academic Math',
  },
  {
    id: 'qr-whatsapp',
    cat: 'calc',
    nameMr: 'UPI QR कोड व थेट WhatsApp संदेश',
    nameEn: 'UPI QR Generator & Direct WhatsApp',
    descMr: 'दुकानासाठी UPI पेमेंट QR कोड बनवा आणि नंबर सेव्ह न करता थेट WhatsApp चॅट उघडा.',
    descEn: 'Generate instant scannable UPI payment or URL QR codes and open WhatsApp without saving contacts.',
    metaMr: 'पेमेंट QR · WhatsApp टूल',
    metaEn: 'UPI QR · Quick Chat',
  },
];

export const CITIZEN_SERVICES: CitizenService[] = [
  {
    id: 'income',
    categoryMr: 'महसूल व दाखले',
    categoryEn: 'Revenue Certificates',
    nameMr: 'उत्पन्न दाखला (१ वर्ष / ३ वर्षे)',
    nameEn: 'Income Certificate (1 Yr / 3 Yr)',
    docsMr: ['आधार कार्ड', 'रेशन कार्ड', 'तलाठी / ग्रामसेवक अहवाल', 'स्वयंघोषणापत्र', 'पासपोर्ट फोटो'],
    docsEn: ['Aadhaar Card', 'Ration Card', 'Talathi / Gramsevak Report', 'Self-Declaration', 'Passport Photo'],
    timelineMr: '७ ते १५ कार्यदिवस',
    timelineEn: '7–15 Working Days',
    feeNoteMr: 'शासकीय शुल्क + सेवा शुल्क लागू',
    feeNoteEn: 'Govt Fee + Service Charge',
  },
  {
    id: 'domicile',
    categoryMr: 'महसूल व दाखले',
    categoryEn: 'Revenue Certificates',
    nameMr: 'रहिवासी व राष्ट्रीयत्व (Domicile & Nationality)',
    nameEn: 'Domicile & Nationality Certificate',
    docsMr: ['आधार कार्ड', 'शाळा सोडल्याचा दाखला (LC) / जन्म दाखला', 'रेशन कार्ड', 'विजेचे बिल / घरपट्टी', 'स्वयंघोषणापत्र'],
    docsEn: ['Aadhaar Card', 'School Leaving / Birth Cert', 'Ration Card', 'Light Bill / Tax Receipt', 'Self-Declaration'],
    timelineMr: '१५ कार्यदिवस',
    timelineEn: '15 Working Days',
    feeNoteMr: 'शासकीय शुल्क + सेवा शुल्क लागू',
    feeNoteEn: 'Govt Fee + Service Charge',
  },
  {
    id: 'caste-ncl',
    categoryMr: 'महसूल व दाखले',
    categoryEn: 'Revenue Certificates',
    nameMr: 'जात प्रमाणपत्र व नॉन-क्रिमिलेअर (NCL)',
    nameEn: 'Caste Certificate & Non-Creamy Layer',
    docsMr: ['अर्जदाराचा व वडिलांचा शाळेचा दाखला', 'रक्तनात्यातील जात पुरावा (१९५०/१९६७ पूर्वीचा)', '३ वर्षांचे उत्पन्न दाखले', 'वंशावळ प्रतिज्ञापत्र'],
    docsEn: ['Applicant & Father School LC', 'Pre-1950/1967 Blood Relative Proof', '3-Year Income Certificates', 'Genealogy Affidavit'],
    timelineMr: '२१ ते ४५ कार्यदिवस',
    timelineEn: '21–45 Working Days',
    feeNoteMr: 'शासकीय नियमांनुसार',
    feeNoteEn: 'As per Govt Norms',
  },
  {
    id: 'land-records',
    categoryMr: 'शेतकरी व जमीन सेवा',
    categoryEn: 'Farmer & Land Services',
    nameMr: 'डिजीटल स्वाक्षरीत ७/१२, ८-अ व पी.एम. किसान',
    nameEn: 'Signed 7/12, 8-A Extract & PM-KISAN',
    docsMr: ['जिल्हा, तालुका व रणदिवेवाडी गाव', 'गट नंबर / सर्व्हे नंबर', 'पी.एम. किसानसाठी आधार + बँक पासबुक + ७/१२'],
    docsEn: ['District, Taluka & Randivewadi Village', 'Gat / Survey Number', 'For PM-KISAN: Aadhaar + Passbook + 7/12'],
    timelineMr: 'तात्काळ सेवा',
    timelineEn: 'Instant Service',
    feeNoteMr: 'तात्काळ डिजिटल प्रत',
    feeNoteEn: 'Instant Digital Print',
  },
  {
    id: 'ration-card',
    categoryMr: 'पुरवठा व ओळखपत्र',
    categoryEn: 'Food & Identity',
    nameMr: 'नवीन रेशनकार्ड, नाव नोंदणी व e-KYC',
    nameEn: 'New Ration Card, Name Add/Delete & e-KYC',
    docsMr: ['सर्व सदस्यांचे आधार कार्ड', 'कुटुंब प्रमुखाचा फोटो', 'गॅस पासबुक व विजेचे बिल', 'आधीच्या कार्डवरून नाव कमी केल्याचा दाखला'],
    docsEn: ['Aadhaar of All Members', 'Head of Family Photo', 'Gas Book & Light Bill', 'Deletion Cert (if transferring)'],
    timelineMr: '१५ ते ३० कार्यदिवस',
    timelineEn: '15–30 Working Days',
    feeNoteMr: 'RCMS पोर्टल द्वारे',
    feeNoteEn: 'Via Maharashtra RCMS',
  },
  {
    id: 'pan-ayushman',
    categoryMr: 'ओळखपत्र व आरोग्य',
    categoryEn: 'Identity & Health',
    nameMr: 'नवीन पॅन कार्ड, दुरुस्ती व आयुष्मान भारत कार्ड',
    nameEn: 'New PAN, Correction & Ayushman Bharat',
    docsMr: ['आधार कार्ड (मोबाईल नंबर लिंक असलेले)', '२ पासपोर्ट फोटो', 'रेशन कार्ड (आयुष्मानसाठी)'],
    docsEn: ['Aadhaar (Mobile Linked)', '2 Passport Photos', 'Ration Card (for Ayushman)'],
    timelineMr: 'तात्काळ e-PAN / १०-१५ दिवस कार्ड',
    timelineEn: 'Instant e-PAN / 10–15 Days Physical',
    feeNoteMr: 'NSDL / UTIITSL / PMJAY',
    feeNoteEn: 'NSDL / UTIITSL / PMJAY',
  },
  {
    id: 'mahadbt',
    categoryMr: 'योजना व शिक्षण',
    categoryEn: 'Schemes & Education',
    nameMr: 'महाडीबीटी शिष्यवृत्ती व शेतकरी योजना अर्ज',
    nameEn: 'MahaDBT Scholarship & Farmer Schemes',
    docsMr: ['आधार कार्ड व बँक खाते लिंक', 'बोनाफाईड सर्टिफिकेट व फी पावती', 'उत्पन्न व जात दाखला', '७/१२ व ८-अ (शेतकरी योजना)'],
    docsEn: ['Aadhaar & NPCI Linked Bank', 'Bonafide & Fee Receipt', 'Income & Caste Cert', '7/12 & 8-A (Agri Schemes)'],
    timelineMr: 'तात्काळ ऑनलाईन अर्ज',
    timelineEn: 'Same-Day Online Filing',
    feeNoteMr: 'प्रिंटेड पोचपावतीसह',
    feeNoteEn: 'With Printed Acknowledgement',
  },
  {
    id: 'csc-banking',
    categoryMr: 'बँकिंग व उपयुक्तता',
    categoryEn: 'Banking & Utilities',
    nameMr: 'आधार पैसे काढणे (AEPS), विमा व लाईट बिल',
    nameEn: 'AEPS Cash Withdrawal, Insurance & Bills',
    docsMr: ['आधार नंबर व अंगठा (बायोमेट्रिक)', 'ग्राहक नंबर (वीज बिल / गॅस बुकिंग)', 'गाडी नंबर (फास्टॅग / विमा)'],
    docsEn: ['Aadhaar Number & Biometric', 'Consumer Number (MSEDCL)', 'Vehicle Reg No. (Insurance/FASTag)'],
    timelineMr: 'तात्काळ व्यवहार व पावती',
    timelineEn: 'Instant Transaction & Receipt',
    feeNoteMr: 'DigiPay / CSC सेवा',
    feeNoteEn: 'DigiPay / CSC Banking',
  },
];

export const OFFICIAL_PORTALS: OfficialPortal[] = [
  {
    id: 'aaplesarkar',
    nameMr: 'आपले सरकार महाराष्ट्र',
    nameEn: 'Aaple Sarkar Portal',
    descMr: 'उत्पन्न, रहिवासी, जात व सर्व दाखले',
    descEn: 'All Maharashtra citizen certificates',
    url: 'https://aaplesarkar.mahaonline.gov.in/',
    groupMr: 'महाराष्ट्र शासन',
    groupEn: 'Govt of Maharashtra',
  },
  {
    id: 'mahabhulekh',
    nameMr: 'महाभूलेख (७/१२ व ८-अ)',
    nameEn: 'Mahabhulekh 7/12',
    descMr: 'ऑनलाईन ७/१२ व ८-अ उतारा पाहणे',
    descEn: 'Maharashtra land records 7/12 & 8-A',
    url: 'https://bhulekh.mahabhumi.gov.in/',
    groupMr: 'जमीन व शेतकरी',
    groupEn: 'Land & Farmer',
  },
  {
    id: 'digitalseva',
    nameMr: 'CSC डिजिटल सेवा पोर्टल',
    nameEn: 'CSC Digital Seva',
    descMr: 'VLE अधिकृत सेवा व पेमेंट लॉगिन',
    descEn: 'Official CSC VLE service portal',
    url: 'https://digitalseva.csc.gov.in/',
    groupMr: 'CSC केंद्र',
    groupEn: 'CSC Network',
  },
  {
    id: 'mahadbt',
    nameMr: 'महाडीबीटी (MahaDBT)',
    nameEn: 'MahaDBT Portal',
    descMr: 'शेतकरी व विद्यार्थी शिष्यवृत्ती योजना',
    descEn: 'Scholarships & farmer subsidies',
    url: 'https://mahadbt.maharashtra.gov.in/',
    groupMr: 'योजना व शिक्षण',
    groupEn: 'Schemes & Education',
  },
  {
    id: 'myaadhaar',
    nameMr: 'माय आधार (UIDAI)',
    nameEn: 'myAadhaar UIDAI',
    descMr: 'आधार डाउनलोड, पत्ता अपडेट व PVC ऑर्डर',
    descEn: 'Download e-Aadhaar & PVC status',
    url: 'https://myaadhaar.uidai.gov.in/',
    groupMr: 'ओळखपत्र',
    groupEn: 'Identity',
  },
  {
    id: 'rcms',
    nameMr: 'रेशन कार्ड (RCMS महाराष्ट्र)',
    nameEn: 'RCMS Ration Card',
    descMr: 'रेशनकार्ड शोध व नाव दुरुस्ती स्थिती',
    descEn: 'Maharashtra PDS ration card services',
    url: 'https://rcms.mahafood.gov.in/',
    groupMr: 'पुरवठा विभाग',
    groupEn: 'Food & Civil Supplies',
  },
  {
    id: 'pmkisan',
    nameMr: 'पी.एम. किसान (PM-KISAN)',
    nameEn: 'PM-KISAN Samman Nidhi',
    descMr: 'शेतकरी सन्मान निधी हप्ता व e-KYC स्थिती',
    descEn: 'Beneficiary status & e-KYC check',
    url: 'https://pmkisan.gov.in/',
    groupMr: 'जमीन व शेतकरी',
    groupEn: 'Land & Farmer',
  },
  {
    id: 'ayushman',
    nameMr: 'आयुष्मान भारत (PM-JAY)',
    nameEn: 'Ayushman Bharat Beneficiary',
    descMr: '५ लाख रुपये आरोग्य विमा कार्ड यादी',
    descEn: 'Health card search & e-KYC',
    url: 'https://beneficiary.nha.gov.in/',
    groupMr: 'आरोग्य',
    groupEn: 'Health',
  },
  {
    id: 'voters',
    nameMr: 'मतदार सेवा पोर्टल (ECI)',
    nameEn: 'Voters Service Portal',
    descMr: 'नवीन मतदार नोंदणी व EPIC डाउनलोड',
    descEn: 'Voter registration & e-EPIC download',
    url: 'https://voters.eci.gov.in/',
    groupMr: 'ओळखपत्र',
    groupEn: 'Identity',
  },
  {
    id: 'parivahan',
    nameMr: 'परिवहन सारथी सेवा',
    nameEn: 'Parivahan Sewa',
    descMr: 'ड्रायव्हिंग लायसन्स व वाहन RC सेवा',
    descEn: 'Driving licence & vehicle RC services',
    url: 'https://parivahan.gov.in/',
    groupMr: 'वाहतूक',
    groupEn: 'Transport',
  },
  {
    id: 'msedcl',
    nameMr: 'महावितरण (वीज बिल)',
    nameEn: 'MSEDCL Mahavitaran',
    descMr: 'घरगुती व कृषी पंप वीज बिल भरणा',
    descEn: 'Electricity bill view & payment',
    url: 'https://wss.mahadiscom.in/',
    groupMr: 'उपयुक्तता',
    groupEn: 'Utilities',
  },
  {
    id: 'crsorgi',
    nameMr: 'जन्म व मृत्यू नोंदणी (CRS)',
    nameEn: 'Birth & Death CRS',
    descMr: 'अधिकृत जन्म-मृत्यू प्रमाणपत्र पडताळणी',
    descEn: 'Civil registration certificate portal',
    url: 'https://dc.crsorgi.gov.in/',
    groupMr: 'महाराष्ट्र शासन',
    groupEn: 'Govt of Maharashtra',
  },
];

export const DEFAULT_RATES: RateItem[] = [
  { id: 'r1', serviceMr: 'रहिवासी / उत्पन्न / जात दाखला अर्ज', serviceEn: 'Domicile / Income / Caste Filing', unitMr: 'प्रति अर्ज', unitEn: 'Per Form', rate: 60 },
  { id: 'r2', serviceMr: 'डिजीटल ७/१२ व ८-अ उतारा प्रिंट', serviceEn: 'Digital 7/12 & 8-A Print', unitMr: 'प्रति प्रत', unitEn: 'Per Copy', rate: 25 },
  { id: 'r3', serviceMr: 'PVC कार्ड प्रिंट (आधार / पॅन / मतदान)', serviceEn: 'PVC Card Print (Aadhaar/PAN)', unitMr: 'प्रति कार्ड', unitEn: 'Per Card', rate: 50 },
  { id: 'r4', serviceMr: 'पासपोर्ट साईझ फोटो (८ फोटो सेट)', serviceEn: 'Passport Photos (Set of 8)', unitMr: 'प्रति सेट', unitEn: 'Per Set', rate: 40 },
  { id: 'r5', serviceMr: 'नवीन पॅन कार्ड अर्ज (e-PAN सह)', serviceEn: 'New PAN Card Application', unitMr: 'प्रति अर्ज', unitEn: 'Per Form', rate: 160 },
  { id: 'r6', serviceMr: 'रेशनकार्ड नवीन / नाव दुरुस्ती अर्ज', serviceEn: 'Ration Card New / Update', unitMr: 'प्रति अर्ज', unitEn: 'Per Form', rate: 100 },
  { id: 'r7', serviceMr: 'लॅमिनेशन (A4 साईझ)', serviceEn: 'A4 Document Lamination', unitMr: 'प्रति पान', unitEn: 'Per Sheet', rate: 30 },
  { id: 'r8', serviceMr: 'रंगीत प्रिंट / स्कॅनिंग व PDF', serviceEn: 'Color Print / Scan to PDF', unitMr: 'प्रति पान', unitEn: 'Per Page', rate: 15 },
];

export interface CustomerFeedbackItem {
  id: string;
  nameMr: string;
  nameEn: string;
  roleMr: string;
  roleEn: string;
  rating: 1 | 2 | 3 | 4 | 5;
  reviewMr: string;
  reviewEn: string;
}

export const DEFAULT_FEEDBACK: CustomerFeedbackItem[] = [
  {
    id: 'fb-1',
    nameMr: 'सुनील बाळकृष्ण रणदिवे',
    nameEn: 'Sunil Balkrishna Randive',
    roleMr: 'शेतकरी · रणदिवेवाडी',
    roleEn: 'Farmer · Randivewadi',
    rating: 5,
    reviewMr: 'डिजीटल ७/१२, ८-अ आणि पी.एम. किसान e-KYC एकाच भेटीत पूर्ण झाले. वेळेची मोठी बचत झाली आणि दरही अगदी पारदर्शक आहेत.',
    reviewEn: 'Got my signed 7/12, 8-A extract and PM-KISAN e-KYC completed in a single visit. Saved an entire trip to the taluka office.',
  },
  {
    id: 'fb-2',
    nameMr: 'प्रियांका संदीप पाटील',
    nameEn: 'Priyanka Sandip Patil',
    roleMr: 'महाविद्यालयीन विद्यार्थिनी · रणदिवेवाडी',
    roleEn: 'College Student · Randivewadi',
    rating: 5,
    reviewMr: 'महाडीबीटी शिष्यवृत्ती अर्जासाठी रहिवासी व उत्पन्न दाखला ७ दिवसांत मिळाला. फोटो व कागदपत्रांची PDF साईझ अचूक करून दिली.',
    reviewEn: 'Received my domicile and income certificates within 7 days for the MahaDBT scholarship, with exact KB photo and PDF formatting.',
  },
  {
    id: 'fb-3',
    nameMr: 'दत्तात्रय विठ्ठल कांबळे',
    nameEn: 'Dattatray Vitthal Kamble',
    roleMr: 'ज्येष्ठ नागरिक · रणदिवेवाडी परिसर',
    roleEn: 'Senior Citizen · Randivewadi',
    rating: 5,
    reviewMr: 'आधार, आयुष्मान भारत कार्ड आणि रेशनकार्डची PVC प्रत अतिशय सुबक व स्पष्ट मिळाली. केंद्रातील सहकार्य खूप चांगले आहे.',
    reviewEn: 'Printed PVC copies of our Aadhaar, Ayushman Bharat and ration details cleanly at actual size. Very helpful and patient service.',
  },
  {
    id: 'fb-4',
    nameMr: 'अभिजीत राजेंद्र मोरे',
    nameEn: 'Abhijit Rajendra More',
    roleMr: 'पोलीस भरती उमेदवार · रणदिवेवाडी',
    roleEn: 'Recruitment Applicant · Randivewadi',
    rating: 4,
    reviewMr: 'पोलीस भरती फॉर्मसाठी नावाची पट्टी व तारखेसह फोटो, सही रिसायझर आणि पासपोर्ट शीट काही मिनिटांत तयार करून मिळाले.',
    reviewEn: 'Got my exam photo with name and date strip, signature resized under 20 KB, and a crisp passport photo sheet in minutes.',
  },
];
