export type ResumeTemplateId =
  | 'ats-classic'
  | 'executive-navy'
  | 'modern-split'
  | 'clean-minimal'
  | 'govt-formal';

export type ResumeLayoutKind =
  | 'classic'
  | 'header-band'
  | 'sidebar-left'
  | 'minimal'
  | 'govt-box';

export type ResumeFontScale = 'compact' | 'standard' | 'large';
export type ResumePhotoShape = 'square' | 'circle';

export interface ResumeTemplate {
  id: ResumeTemplateId;
  layout: ResumeLayoutKind;
  nameMr: string;
  nameEn: string;
  subtitleMr: string;
  subtitleEn: string;
  primary: string;
  accent: string;
  sidebarBg: string;
  tintBg: string;
}

export interface ResumeEducationItem {
  id: string;
  degree: string;
  institute: string;
  year: string;
  score: string;
}

export interface ResumeExperienceItem {
  id: string;
  role: string;
  company: string;
  duration: string;
  location: string;
  highlights: string;
}

export interface ResumeProjectItem {
  id: string;
  title: string;
  subtitle: string;
  description: string;
}

export interface JobResumeData {
  docLang: 'en' | 'mr';
  fullName: string;
  jobTitle: string;
  phone: string;
  email: string;
  location: string;
  linkedin: string;
  photoDataUrl: string | null;
  showPhoto: boolean;
  photoShape: ResumePhotoShape;
  fontSize: ResumeFontScale;
  showObjective: boolean;
  careerObjective: string;
  showExperience: boolean;
  experience: ResumeExperienceItem[];
  showEducation: boolean;
  education: ResumeEducationItem[];
  showSkills: boolean;
  skills: string[];
  showProjects: boolean;
  projects: ResumeProjectItem[];
  showLanguages: boolean;
  languagesKnown: string;
  showPersonal: boolean;
  dob: string;
  maritalStatus: string;
  nationality: string;
  hobbies: string;
  showDeclaration: boolean;
  declarationText: string;
  place: string;
  date: string;
}

export const RESUME_TEMPLATES: ResumeTemplate[] = [
  {
    id: 'ats-classic',
    layout: 'classic',
    nameMr: 'ATS क्लासिक प्रोफेशनल',
    nameEn: 'ATS Classic Standard',
    subtitleMr: 'सिंगल-कॉलम · सर्व नोकऱ्यांसाठी सर्वोत्तम',
    subtitleEn: 'Single-column ATS-friendly layout',
    primary: '#0F172A',
    accent: '#2563EB',
    sidebarBg: '#F8FAFC',
    tintBg: '#EFF6FF',
  },
  {
    id: 'executive-navy',
    layout: 'header-band',
    nameMr: 'एक्झिक्युटिव्ह नेव्ही हेडर',
    nameEn: 'Executive Navy Band',
    subtitleMr: 'गडद नेव्ही हेडर · अनुभवी उमेदवारांसाठी',
    subtitleEn: 'Bold navy header for experienced roles',
    primary: '#1E3A5F',
    accent: '#0284C7',
    sidebarBg: '#F1F5F9',
    tintBg: '#E0F2FE',
  },
  {
    id: 'modern-split',
    layout: 'sidebar-left',
    nameMr: 'मॉडर्न टू-कॉलम स्प्लिट',
    nameEn: 'Modern Two-Column',
    subtitleMr: 'डावी बाजू कौशल्ये व संपर्क · उजवीकडे अनुभव',
    subtitleEn: 'Left skills sidebar + main experience',
    primary: '#0F4C5C',
    accent: '#0D9488',
    sidebarBg: '#F0FDFA',
    tintBg: '#CCFBF1',
  },
  {
    id: 'clean-minimal',
    layout: 'minimal',
    nameMr: 'क्लीन मिनिमल कॉर्पोरेट',
    nameEn: 'Clean Minimal Modern',
    subtitleMr: 'स्वच्छ आधुनिक टायपोग्राफी · IT व खाजगी क्षेत्र',
    subtitleEn: 'Minimalist layout for IT & corporate',
    primary: '#1F2937',
    accent: '#4F46E5',
    sidebarBg: '#F9FAFB',
    tintBg: '#EEF2FF',
  },
  {
    id: 'govt-formal',
    layout: 'govt-box',
    nameMr: 'शासकीय / बँक औपचारिक फॉरमॅट',
    nameEn: 'Formal Govt & Banking CV',
    subtitleMr: 'टेबल फॉरमॅट · बँक, लिपिक व सरकारी नोकरीसाठी',
    subtitleEn: 'Structured tabular CV for Govt & Bank jobs',
    primary: '#1E293B',
    accent: '#7C2D12',
    sidebarBg: '#FAFAF9',
    tintBg: '#F5F5F4',
  },
];

export const OBJECTIVE_PRESETS: { labelMr: string; labelEn: string; text: string }[] = [
  {
    labelMr: 'फ्रेशर पदवीधर (Fresher)',
    labelEn: 'Fresher Graduate',
    text: 'Motivated and detail-oriented graduate seeking an entry-level opportunity where I can apply my academic knowledge, computer proficiency, and strong work ethic to contribute to organizational growth.',
  },
  {
    labelMr: 'ऑफिस / कॉम्प्युटर ऑपरेटर',
    labelEn: 'Office / Computer Operator',
    text: 'Dedicated and accurate Computer Operator & Office Assistant with strong command over MS Office, Marathi & English typing, Tally Prime, and record management, seeking a responsible administrative role.',
  },
  {
    labelMr: 'सॉफ्टवेअर / IT डेव्हलपर',
    labelEn: 'Software / IT Developer',
    text: 'Results-driven software developer with hands-on experience in modern web technologies, clean architecture, and problem-solving, looking to build scalable digital products with a high-performing engineering team.',
  },
  {
    labelMr: 'बँकिंग / अकाउंट्स',
    labelEn: 'Banking & Accounts',
    text: 'Analytical commerce graduate skilled in Tally Prime, GST filing, Excel reporting, and customer relations, aiming to deliver accurate financial operations in a reputed bank or corporate firm.',
  },
  {
    labelMr: 'मराठी ऑफिस नमुना',
    labelEn: 'Marathi Office Objective',
    text: 'प्रामाणिक, मेहनती व संगणक साक्षर उमेदवार म्हणून संस्थेच्या प्रगतीसाठी माझ्या कौशल्यांचा व अनुभवाचा प्रभावी उपयोग करून जबाबदारीने कार्य करण्याची इच्छा आहे.',
  },
];

export const SKILL_SUGGESTIONS: string[] = [
  'MS Office (Word, Excel, PowerPoint)',
  'MS-CIT Certified',
  'Marathi Typing (30/40 WPM)',
  'English Typing (40 WPM)',
  'Tally Prime & GST',
  'Advanced Excel',
  'Data Entry & Documentation',
  'Customer Service',
  'HTML, CSS & JavaScript',
  'React & TypeScript',
  'SQL & Databases',
  'Communication & Teamwork',
  'Time Management',
];

export interface ResumeSectionLabels {
  objective: string;
  experience: string;
  education: string;
  skills: string;
  projects: string;
  languages: string;
  personal: string;
  declaration: string;
  degreeCol: string;
  instituteCol: string;
  yearCol: string;
  scoreCol: string;
  dob: string;
  maritalStatus: string;
  nationality: string;
  hobbies: string;
  place: string;
  date: string;
  signature: string;
}

export function getResumeLabels(docLang: 'en' | 'mr'): ResumeSectionLabels {
  if (docLang === 'mr') {
    return {
      objective: 'करिअर उद्दिष्ट',
      experience: 'कामाचा अनुभव',
      education: 'शैक्षणिक पात्रता',
      skills: 'प्रमुख कौशल्ये',
      projects: 'प्रकल्प व प्रमाणपत्रे',
      languages: 'अवगत भाषा',
      personal: 'वैयक्तिक माहिती',
      declaration: 'घोषणापत्र',
      degreeCol: 'परीक्षा / पदवी',
      instituteCol: 'विद्यापीठ / मंडळ',
      yearCol: 'वर्ष',
      scoreCol: 'टक्केवारी / श्रेणी',
      dob: 'जन्मतारीख',
      maritalStatus: 'वैवाहिक स्थिती',
      nationality: 'राष्ट्रीयत्व',
      hobbies: 'छंद',
      place: 'ठिकाण',
      date: 'दिनांक',
      signature: 'सही',
    };
  }
  return {
    objective: 'Career Objective',
    experience: 'Work Experience',
    education: 'Education',
    skills: 'Key Skills',
    projects: 'Projects & Certifications',
    languages: 'Languages Known',
    personal: 'Personal Details',
    declaration: 'Declaration',
    degreeCol: 'Qualification / Degree',
    instituteCol: 'Board / University',
    yearCol: 'Year',
    scoreCol: 'Score / Grade',
    dob: 'Date of Birth',
    maritalStatus: 'Marital Status',
    nationality: 'Nationality',
    hobbies: 'Hobbies',
    place: 'Place',
    date: 'Date',
    signature: 'Signature',
  };
}

export function createSampleJobResume(
  variant: 'english' | 'fresher' | 'marathi' = 'english'
): JobResumeData {
  if (variant === 'fresher') {
    return {
      docLang: 'en',
      fullName: 'Snehal Vijay Kulkarni',
      jobTitle: 'B.Com Graduate · Accounts & Office Executive (Fresher)',
      phone: '+91 98224 55678',
      email: 'snehal.kulkarni@example.com',
      location: 'Satara, Maharashtra',
      linkedin: 'linkedin.com/in/snehal-kulkarni',
      photoDataUrl: null,
      showPhoto: false,
      photoShape: 'circle',
      fontSize: 'standard',
      showObjective: true,
      careerObjective:
        'Detail-oriented B.Com graduate certified in Tally Prime, GST, and MS-CIT seeking an entry-level Accounts or Office Administration role to contribute accuracy, strong organizational skills, and eager learning.',
      showExperience: false,
      experience: [],
      showEducation: true,
      education: [
        {
          id: 'edu-1',
          degree: 'Bachelor of Commerce (B.Com)',
          institute: 'Shivaji University, Kolhapur',
          year: '2024',
          score: '74.8%',
        },
        {
          id: 'edu-2',
          degree: 'HSC (12th Commerce)',
          institute: 'Maharashtra State Board',
          year: '2021',
          score: '82.5%',
        },
        {
          id: 'edu-3',
          degree: 'SSC (10th)',
          institute: 'Maharashtra State Board',
          year: '2019',
          score: '86.2%',
        },
      ],
      showSkills: true,
      skills: [
        'Tally Prime & GST',
        'MS Office (Word, Excel, PowerPoint)',
        'MS-CIT Certified',
        'Marathi Typing (30 WPM)',
        'English Typing (40 WPM)',
        'Financial Documentation',
      ],
      showProjects: true,
      projects: [
        {
          id: 'proj-1',
          title: 'GCC-TBC Typing & MS-CIT Certification',
          subtitle: 'Maharashtra State Council of Examination · 2023',
          description:
            'Completed Government Commercial Certificate in English (40 WPM) & Marathi (30 WPM) computer typing along with MS-CIT.',
        },
        {
          id: 'proj-2',
          title: 'College Internship — Local CA Office',
          subtitle: '2 Months · Satara',
          description:
            'Assisted with voucher entry in Tally Prime, bank reconciliation statements, and organizing GST invoice records.',
        },
      ],
      showLanguages: true,
      languagesKnown: 'Marathi, Hindi, English',
      showPersonal: true,
      dob: '18 July 2003',
      maritalStatus: 'Unmarried',
      nationality: 'Indian',
      hobbies: 'Reading, Financial News, Badminton',
      showDeclaration: true,
      declarationText:
        'I hereby declare that all the information furnished above is true and correct to the best of my knowledge and belief.',
      place: 'Satara',
      date: new Date().toLocaleDateString('en-IN'),
    };
  }

  if (variant === 'marathi') {
    return {
      docLang: 'mr',
      fullName: 'ओंकार दत्तात्रय जाधव',
      jobTitle: 'संगणक ऑपरेटर व कार्यालयीन सहाय्यक (Office Executive)',
      phone: '+९१ ९८२२१ १ २२३३',
      email: 'omkar.jadhav@example.com',
      location: 'सातारा, महाराष्ट्र',
      linkedin: '',
      photoDataUrl: null,
      showPhoto: true,
      photoShape: 'square',
      fontSize: 'standard',
      showObjective: true,
      careerObjective:
        'प्रामाणिक, मेहनती व संगणक साक्षर उमेदवार म्हणून शासकीय / निमशासकीय किंवा खाजगी संस्थेच्या प्रगतीसाठी माझ्या संगणक, टायपिंग व कार्यालयीन अनुभवाचा प्रभावी उपयोग करून जबाबदारीने कार्य करण्याची इच्छा आहे.',
      showExperience: true,
      experience: [
        {
          id: 'exp-1',
          role: 'संगणक ऑपरेटर व डेटा एंट्री सहाय्यक',
          company: 'महा ई-सेवा व डिजिटल डॉक्युमेंट सेंटर, सातारा',
          duration: 'जून २०२२ – सध्या कार्यरत',
          location: 'सातारा',
          highlights:
            'ऑनलाईन शासकीय अर्ज प्रक्रिया, मराठी व इंग्रजी टायपिंग, एक्सेल अहवाल तयार करणे आणि दैनंदिन ग्राहक सेवा व्यवस्थापन.',
        },
      ],
      showEducation: true,
      education: [
        {
          id: 'edu-1',
          degree: 'बी.ए. (B.A. पदवीधर)',
          institute: 'शिवाजी विद्यापीठ, कोल्हापूर',
          year: '२०२२',
          score: '६८.५%',
        },
        {
          id: 'edu-2',
          degree: 'बारावी (HSC)',
          institute: 'महाराष्ट्र राज्य माध्यमिक व उच्च माध्यमिक मंडळ',
          year: '२०१९',
          score: '७५.२%',
        },
        {
          id: 'edu-3',
          degree: 'दहावी (SSC)',
          institute: 'महाराष्ट्र राज्य मंडळ',
          year: '२०१७',
          score: '८१.४%',
        },
      ],
      showSkills: true,
      skills: [
        'MS-CIT उत्तीर्ण',
        'मराठी टायपिंग (३० व ४० श.प्र.मि.)',
        'इंग्रजी टायपिंग (४० श.प्र.मि.)',
        'MS Word, Excel व PowerPoint',
        'Tally Prime व GST बिलिंग',
        'ऑनलाईन पोर्टल कामकाज',
      ],
      showProjects: true,
      projects: [
        {
          id: 'proj-1',
          title: 'GCC-TBC शासकीय संगणक टायपिंग प्रमाणपत्र',
          subtitle: 'महाराष्ट्र राज्य परीक्षा परिषद, पुणे',
          description:
            'मराठी ३०/४० व इंग्रजी ४० शब्द प्रति मिनिट संगणक टायपिंग प्रथम श्रेणीत उत्तीर्ण.',
        },
      ],
      showLanguages: true,
      languagesKnown: 'मराठी, हिंदी, इंग्रजी',
      showPersonal: true,
      dob: '१४ एप्रिल २०००',
      maritalStatus: 'अविवाहित',
      nationality: 'भारतीय',
      hobbies: 'वाचन, संगणक तंत्रज्ञान, समाजकार्य',
      showDeclaration: true,
      declarationText:
        'वरील नमूद केलेली सर्व माहिती माझ्या माहिती व विश्वासानुसार पूर्णपणे सत्य व अचूक आहे.',
      place: 'सातारा',
      date: new Date().toLocaleDateString('mr-IN'),
    };
  }

  return {
    docLang: 'en',
    fullName: 'Aditya Prakash Deshmukh',
    jobTitle: 'Operations & Computer Executive · MIS & Tally Specialist',
    phone: '+91 98230 11456',
    email: 'aditya.deshmukh@example.com',
    location: 'Pune, Maharashtra',
    linkedin: 'linkedin.com/in/aditya-deshmukh',
    photoDataUrl: null,
    showPhoto: true,
    photoShape: 'circle',
    fontSize: 'standard',
    showObjective: true,
    careerObjective:
      'Dedicated and analytical Operations & Office Executive with 3+ years of experience in MIS reporting, Tally Prime accounting, client documentation, and digital workflows. Seeking a growth-oriented role to drive efficiency and accuracy.',
    showExperience: true,
    experience: [
      {
        id: 'exp-1',
        role: 'Senior Office & MIS Executive',
        company: 'Sahyadri Agro & Logistics Pvt. Ltd.',
        duration: 'Jul 2023 – Present',
        location: 'Pune, MH',
        highlights:
          'Prepared daily Excel MIS dashboards for 4 regional branches, managed GST invoicing in Tally Prime, and reduced document turnaround time by 35%.',
      },
      {
        id: 'exp-2',
        role: 'Computer Operator & Front Office Coordinator',
        company: 'Deccan Citizen Facilitation & Services',
        duration: 'Jun 2021 – Jun 2023',
        location: 'Satara, MH',
        highlights:
          'Handled 60+ daily digital applications with 99% accuracy, maintained digital archives, and drafted Marathi & English official correspondence.',
      },
    ],
    showEducation: true,
    education: [
      {
        id: 'edu-1',
        degree: 'Bachelor of Computer Applications (BCA)',
        institute: 'Savitribai Phule Pune University',
        year: '2021',
        score: '76.4%',
      },
      {
        id: 'edu-2',
        degree: 'HSC (12th Science)',
        institute: 'Maharashtra State Board',
        year: '2018',
        score: '78.0%',
      },
      {
        id: 'edu-3',
        degree: 'SSC (10th)',
        institute: 'Maharashtra State Board',
        year: '2016',
        score: '84.6%',
      },
    ],
    showSkills: true,
    skills: [
      'Advanced Excel & MIS Reporting',
      'Tally Prime & GST',
      'MS Office Suite',
      'Marathi & English Typing (40 WPM)',
      'Digital Documentation',
      'Client Coordination',
    ],
    showProjects: true,
    projects: [
      {
        id: 'proj-1',
        title: 'Digital Invoice & Attendance Tracker (Excel Automation)',
        subtitle: 'Internal Operations Project · 2024',
        description:
          'Built an automated Excel template with formulas and pivot summaries that cut weekly branch reporting time from 4 hours to 30 minutes.',
      },
      {
        id: 'proj-2',
        title: 'Certifications — MS-CIT, GCC-TBC 40 WPM & Tally Prime',
        subtitle: 'MKCL & MSCE Recognized',
        description:
          'Certified in business accounting, GST return preparation, and bilingual office typing.',
      },
    ],
    showLanguages: true,
    languagesKnown: 'English, Marathi, Hindi',
    showPersonal: true,
    dob: '22 November 1999',
    maritalStatus: 'Unmarried',
    nationality: 'Indian',
    hobbies: 'Cricket, Tech Blogs, Travelling',
    showDeclaration: true,
    declarationText:
      'I hereby declare that all the information provided above is true and accurate to the best of my knowledge and belief.',
    place: 'Pune',
    date: new Date().toLocaleDateString('en-IN'),
  };
}

export function createBlankJobResume(): JobResumeData {
  return {
    docLang: 'en',
    fullName: '',
    jobTitle: '',
    phone: '',
    email: '',
    location: '',
    linkedin: '',
    photoDataUrl: null,
    showPhoto: false,
    photoShape: 'circle',
    fontSize: 'standard',
    showObjective: true,
    careerObjective: '',
    showExperience: true,
    experience: [
      {
        id: 'exp-blank-1',
        role: '',
        company: '',
        duration: '',
        location: '',
        highlights: '',
      },
    ],
    showEducation: true,
    education: [
      {
        id: 'edu-blank-1',
        degree: '',
        institute: '',
        year: '',
        score: '',
      },
    ],
    showSkills: true,
    skills: [],
    showProjects: true,
    projects: [],
    showLanguages: true,
    languagesKnown: '',
    showPersonal: true,
    dob: '',
    maritalStatus: '',
    nationality: 'Indian',
    hobbies: '',
    showDeclaration: true,
    declarationText:
      'I hereby declare that the above-mentioned information is correct up to my knowledge and I bear the responsibility for its accuracy.',
    place: '',
    date: new Date().toLocaleDateString('en-IN'),
  };
}

export function calculateResumeCompleteness(data: JobResumeData): {
  filled: number;
  total: number;
  percent: number;
} {
  const checks = [
    Boolean(data.fullName.trim()),
    Boolean(data.jobTitle.trim()),
    Boolean(data.phone.trim()),
    Boolean(data.email.trim()),
    Boolean(data.location.trim()),
    !data.showObjective || Boolean(data.careerObjective.trim()),
    !data.showEducation || data.education.some((e) => e.degree.trim().length > 0),
    !data.showExperience || data.experience.some((e) => e.role.trim().length > 0),
    !data.showSkills || data.skills.length >= 2,
    !data.showLanguages || Boolean(data.languagesKnown.trim()),
  ];
  const filled = checks.filter(Boolean).length;
  const total = checks.length;
  return {
    filled,
    total,
    percent: Math.round((filled / total) * 100),
  };
}
