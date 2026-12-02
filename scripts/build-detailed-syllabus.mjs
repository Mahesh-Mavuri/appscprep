import fs from 'node:fs';
import path from 'node:path';

/**
 * Parses the exact verbatim Annexure-II text extracted from the 6 2026 Notification PDFs
 * and builds data/syllabus.json with EVERY single detailed topic point and clause preserved.
 */

function readAnn(name) {
  return fs
    .readFileSync(path.join('raw_backup/local_notes/syllabi', `${name}_annexure2.txt`), 'utf8')
    .replace(/--- PAGE \d+ ---\n\d*\n?/g, '\n')
    .replace(/\r\n/g, '\n');
}

function cleanBlock(str) {
  return str.replace(/\s+/g, ' ').trim();
}

function splitClauses(text) {
  // Split long APPSC syllabus paragraphs on numbered items or ' – ' / ' - ' while keeping full meaning
  const normalized = text.replace(/\n+/g, ' ').replace(/\s+/g, ' ').trim();
  const byDash = normalized
    .split(/\s+[–—-]\s+|\s*;\s*/)
    .map((s) => s.trim())
    .filter((s) => s.length > 2);
  return byDash;
}

const commonGsmaUnits = [
  {
    code: 'GSMA-U01',
    subject: 'Current Affairs',
    title: '01. Major Current Events and Issues (International, National & AP)',
    detailedPoints: [
      'Major Current Events and Issues pertaining to International, National and State of Andhra Pradesh.'
    ]
  },
  {
    code: 'GSMA-U02',
    subject: 'Science & Technology',
    title: '02. General Science, Applications & Contemporary S&T / IT',
    detailedPoints: [
      'General Science and its applications to day-to-day life.',
      'Contemporary developments in Science & Technology and Information Technology.'
    ]
  },
  {
    code: 'GSMA-U03',
    subject: 'History & AP Culture',
    title: '03. History of India (Social, Economic, Cultural, Political, AP & INM)',
    detailedPoints: [
      'Broad general understanding of History of India in its social, economic, cultural and political aspects.',
      'Focus on Andhra Pradesh history & culture and Indian National Movement.'
    ]
  },
  {
    code: 'GSMA-U04',
    subject: 'Geography',
    title: '04. Geography of India with Focus on Andhra Pradesh',
    detailedPoints: [
      'Physical, Economic, Social and Human Geography of India with specific focus on Andhra Pradesh.'
    ]
  },
  {
    code: 'GSMA-U05',
    subject: 'Polity & Governance',
    title: '05. Indian Polity & Governance',
    detailedPoints: [
      'Constitutional issues, public policy, administrative/political reforms and e-Governance initiatives.'
    ]
  },
  {
    code: 'GSMA-U06',
    subject: 'Economy',
    title: '06. Indian Economy and Planning',
    detailedPoints: [
      'Indian Economy, Planning, Growth, Public Finance, Agriculture, Industry, and Andhra Pradesh Economic Development.'
    ]
  },
  {
    code: 'GSMA-U07',
    subject: 'Disaster Management & Environment',
    title: '07. Sustainable Development and Environmental Protection',
    detailedPoints: [
      'Sustainable Development Goals, Environmental Protection, Conservation, Pollution Control and Biodiversity.'
    ]
  },
  {
    code: 'GSMA-U08',
    subject: 'Disaster Management & Environment',
    title: '08. Disaster Management & Remote Sensing / GIS',
    detailedPoints: [
      'Vulnerability profile of India and Andhra Pradesh.',
      'Prevention and mitigation strategies.',
      'Application of Remote Sensing and GIS in the assessment of Disaster.'
    ]
  },
  {
    code: 'GSMA-U09',
    subject: 'Mental Ability',
    title: '09. Logical Reasoning, Analytical Ability & Interpretation',
    detailedPoints: [
      'Logical reasoning, analytical ability and logical interpretation.'
    ]
  },
  {
    code: 'GSMA-U10',
    subject: 'Mental Ability',
    title: '10. Data Analysis & Summary Statistics',
    detailedPoints: [
      'Tabulation of data and Visual representation of data.',
      'Basic data analysis (Summary Statistics such as mean, median, mode and variance) and Interpretation.'
    ]
  }
];

function extractBetween(txt, startRegex, endRegex) {
  const s = txt.search(startRegex);
  if (s < 0) return '';
  const sub = txt.slice(s);
  if (!endRegex) return sub;
  const m = sub.slice(1).search(endRegex);
  return m >= 0 ? sub.slice(0, m + 1) : sub;
}

function parseNumberedUnits(block, idPrefix, subjectResolver) {
  // Split at newline + optional digits + '.' or ')'
  const cleaned = block.replace(/\n+/g, '\n');
  const matches = [...cleaned.matchAll(/(?:^|\n)(\d{1,2})\s*[.)]\s+/g)];
  if (!matches.length) {
    return [
      {
        id: `${idPrefix}-u1`,
        subject: subjectResolver(1, block),
        title: block.split('\n')[0].trim(),
        detailedPoints: splitClauses(block),
        fullText: cleanBlock(block),
      },
    ];
  }
  const units = [];
  for (let i = 0; i < matches.length; i++) {
    const num = matches[i][1];
    const start = matches[i].index;
    const end = i + 1 < matches.length ? matches[i + 1].index : cleaned.length;
    const raw = cleanBlock(cleaned.slice(start, end));
    const titlePart = raw.length > 110 ? `${raw.slice(0, 108)}...` : raw;
    units.push({
      id: `${idPrefix}-u${num}`,
      unitNo: num,
      subject: subjectResolver(Number(num), raw),
      title: `Unit ${num}: ${titlePart}`,
      detailedPoints: splitClauses(raw.replace(/^\d{1,2}\s*[.)]\s*/, '')),
      fullText: raw,
    });
  }
  return units;
}

const g1Txt = readAnn('group1');
const g2Txt = readAnn('group2');
const aeeTxt = readAnn('aee_electrical');
const ipoTxt = readAnn('ipo');
const aswoTxt = readAnn('aswo_bc_welfare');
const eoTxt = readAnn('eo_grade3');

// Group I slices
const g1P1_A = extractBetween(g1Txt, /\(A\)\s*HISTORY\s*&\s*CULTURE/, /\(B\)\s*CONSTITUTION/);
const g1P1_B = extractBetween(g1Txt, /\(B\)\s*CONSTITUTION,\s*POLITY/, /\(C\)\s*INDIAN AND ANDHRA/);
const g1P1_C = extractBetween(g1Txt, /\(C\)\s*INDIAN AND ANDHRA PRADESH ECONOMY/, /\(D\)\s*GEOGRAPHY/);
const g1P1_D = extractBetween(g1Txt, /\(D\)\s*GEOGRAPHY/, /PAPER\s*-II\s*—\s*GENERAL APTITUDE/);
const g1P2_A = extractBetween(g1Txt, /\(A\)\s*\.\s*GENERAL MENTAL/, /\(B\)\(i\)\s*SCIENCE/);
const g1P2_B1 = extractBetween(g1Txt, /\(B\)\(i\)\s*SCIENCE AND TECHNOLOGY/, /\(ii\)\s*CURRENT EVENTS/);
const g1P2_B2 = extractBetween(g1Txt, /\(ii\)\s*CURRENT EVENTS/, /SYLLABUS FOR GROUP-I MAINS/);

const g1M_Eng = extractBetween(g1Txt, /SYLLABUS FOR GROUP-I MAINS EXAMINATION/, /TELUGU\s*\n\s*\(S\.S\.C STANDARD\)/);
const g1M_Tel = extractBetween(g1Txt, /TELUGU\s*\n\s*\(S\.S\.C STANDARD\)/, /PAPER-I - GENERAL ESSSAY/);
const g1M_P1 = extractBetween(g1Txt, /PAPER-I - GENERAL ESSSAY/, /PAPER — II: HISTORY/);
const g1M_P2A = extractBetween(g1Txt, /A \.History and Culture of India:/, /B \.History and Culture of Andhra Pradesh:/);
const g1M_P2B = extractBetween(g1Txt, /B \.History and Culture of Andhra Pradesh:/, /C\. Geography: India and Andhra Pradesh/);
const g1M_P2C = extractBetween(g1Txt, /C\. Geography: India and Andhra Pradesh/, /PAPER III - POLITY/);
const g1M_P3A = extractBetween(g1Txt, /\(A\)\s*Indian Polity and Constitution:/, /\(B\)\s*Public Administration/);
const g1M_P3B = extractBetween(g1Txt, /\(B\)\s*Public Administration and Governance/, /\(C\)\.\s*Ethics in Public Service/);
const g1M_P3C = extractBetween(g1Txt, /\(C\)\.\s*Ethics in Public Service/, /Paper - IV - ECONOMY/);
const g1M_P4 = extractBetween(g1Txt, /Paper - IV - ECONOMY AND DEVELOPMENT/, /Paper -V SCIENCE AND TECHNOLOGY/);
const g1M_P5 = extractBetween(g1Txt, /Paper -V SCIENCE AND TECHNOLOGY/, null);

// Group II slices
const g2ScrHist = extractBetween(g2Txt, /INDIAN HISTORY \(30M\)/, /GEOGRAPHY \(30M\)/);
const g2ScrGeo = extractBetween(g2Txt, /GEOGRAPHY \(30M\)/, /INDIAN SOCIETY \(30M\)/);
const g2ScrSoc = extractBetween(g2Txt, /INDIAN SOCIETY \(30M\)/, /CURRENT AFFAIRS \(30M\)/);
const g2ScrCA = extractBetween(g2Txt, /CURRENT AFFAIRS \(30M\)/, /MENTAL ABILITY \(30M\)/);
const g2ScrMA = extractBetween(g2Txt, /MENTAL ABILITY \(30M\)/, /SYLLABUS FOR MAIN EXAMINATION/);

const g2M_P1A = extractBetween(g2Txt, /SOCIAL AND CULTURAL HISTORY OF ANDHRA PRADESH \(75M\)/, /SECTION\s*[–-]\s*B\s*\n\s*INDIAN CONSTITUTION/);
const g2M_P1B = extractBetween(g2Txt, /INDIAN CONSTITUTION \(75M\)/, /PAPER\s*[–-]\s*II \(150M\)/);
const g2M_P2A = extractBetween(g2Txt, /INDIAN AND AP ECONOMY \(75M\)/, /SECTION-\s*B\s*\n\s*SCIENCE AND TECHNOLOGY/);
const g2M_P2B = extractBetween(g2Txt, /SCIENCE AND TECHNOLOGY \(75M\)/, /<<<<<>>>>>/);

// AEE Electrical Post Code 5 slices
const aeeP2 = extractBetween(aeeTxt, /PAPER-2\s*\n\s*ELECTRICAL ENGINEERING/, /PAPER\s*[–-]\s*3\s*\n\s*CIVIL ENGINEERING/);
const aeeP3 = extractBetween(aeeTxt, /PAPER-3\s*\n\s*ELECTRICAL ENGINEERING/, /PAPER-3\s*\n\s*MECHANICAL ENGINEERING/);

// IPO Paper II slices
const ipoP2_Math = extractBetween(ipoTxt, /1\. MATHEMATICS/, /2\.PHYSICS/);
const ipoP2_Phys = extractBetween(ipoTxt, /2\.PHYSICS/, /3\.CHEMISTRY/);
const ipoP2_Chem = extractBetween(ipoTxt, /3\.CHEMISTRY/, /4\.INDUSTRIAL MANAGEMENT/);
const ipoP2_Mgmt = extractBetween(ipoTxt, /4\.INDUSTRIAL MANAGEMENT/, /5\.INDUSTRIAL ENGINEERING/);
const ipoP2_IE = extractBetween(ipoTxt, /5\.INDUSTRIAL ENGINEERING/, /6\.FUNDAMENTALS OF COMPUTER SCIENCE/);
const ipoP2_CS = extractBetween(ipoTxt, /6\.FUNDAMENTALS OF COMPUTER SCIENCE/, /<<<<<>>>>>/);

// ASWO / ATWO / BC Welfare slices
const aswoP2 = extractBetween(aswoTxt, /SOCIAL AND CULTURAL HISTORY OF ANDHRA PRADESH AND WELFARE/, /PAPER-III\s*\n\s*GENERAL OVERVIEW/);
const aswoP3 = extractBetween(aswoTxt, /GENERAL OVERVIEW OF THE INDIAN CONSTITUTION/, /\*\*\*\n\s*SCHEME/);

// EO Grade III Paper II slice
const eoP2 = extractBetween(eoTxt, /HINDU PHILOSOPHY & TEMPLE SYSTEM/, /\*\*\*\*\*/);

const syllabus = {
  generatedAt: new Date().toISOString(),
  note: 'Complete verbatim clause-by-clause syllabus extracted from APPSC 2026 official detailed notifications.',
  commonGsmaUnits,
  exams: [
    {
      id: 'group1',
      name: 'APPSC Group-I Services',
      shortName: 'Group-I',
      notificationNo: '07/2026',
      appliedPost: 'Group-I Services (Executive & Gazetted)',
      schemeSummary: 'Screening Test (Paper I 120M + Paper II 120M, OMR, -1/3) + Mains (Qualifying Telugu & English + 5 Descriptive Papers x 150M + 75M Interview = 825M)',
      examDateNote: 'Screening Test: 24/01/2027',
      overlapsWith: ['group2', 'aswo_bc_welfare', 'aee_electrical', 'ipo', 'eo_grade3'],
      papers: [
        {
          id: 'g1_prelims_p1',
          name: 'Prelims Paper-I: General Studies (Degree Std, 120M)',
          stage: 'Prelims',
          format: 'MCQ',
          marks: 120,
          negativeMarking: '-1/3',
          units: [
            ...parseNumberedUnits(g1P1_A, 'g1-p1-hist', () => 'History & Culture'),
            ...parseNumberedUnits(g1P1_B, 'g1-p1-pol', () => 'Polity & Governance'),
            ...parseNumberedUnits(g1P1_C, 'g1-p1-eco', () => 'Economy'),
            ...parseNumberedUnits(g1P1_D, 'g1-p1-geo', () => 'Geography'),
          ],
        },
        {
          id: 'g1_prelims_p2',
          name: 'Prelims Paper-II: General Aptitude, S&T & Current Affairs (120M)',
          stage: 'Prelims',
          format: 'MCQ',
          marks: 120,
          negativeMarking: '-1/3',
          units: [
            ...parseNumberedUnits(g1P2_A, 'g1-p2-ma', () => 'Mental Ability'),
            ...parseNumberedUnits(g1P2_B1, 'g1-p2-st', () => 'Science & Technology'),
            {
              id: 'g1-p2-ca',
              subject: 'Current Affairs',
              title: 'B(ii). Current Events of Regional, National and International Importance',
              detailedPoints: [cleanBlock(g1P2_B2)],
              fullText: cleanBlock(g1P2_B2),
            },
          ],
        },
        {
          id: 'g1_mains_qual',
          name: 'Mains Qualifying Papers: English & Telugu (SSC Std, 150M each)',
          stage: 'Mains',
          format: 'Descriptive',
          marks: 300,
          units: [
            {
              id: 'g1-mq-eng',
              subject: 'General Essay',
              title: 'Qualifying Paper: English (SSC Standard - 150M)',
              detailedPoints: [
                '01 Essay (200-250 words, 20M); 02 Formal Letter Writing (100 words, 10M); 03 Press Release / Appeal (100 words, 10M);',
                '04 Report Writing (150 words, 15M); 05 Writing on Visual Information (graph/chart/table, 150 words, 15M);',
                '06 Formal Speech (150 words, 15M); 07 Precis Writing (100 words from 300-word passage, 15M); 08 Reading Comprehension (15M);',
                '09 English Grammar MCQs (Tenses, Voice, Narration, Transformation, Articles/Determiners, Prepositions, Phrasal Verbs, Idioms, Admin Glossary, Synonyms/Antonyms, One-word, Cohesive devices, Affixes, Homonyms - 20M); 10 Translation Regional to English (15M).'
              ],
              fullText: cleanBlock(g1M_Eng),
            },
            {
              id: 'g1-mq-tel',
              subject: 'General Essay',
              title: 'Qualifying Paper: Telugu (SSC Standard - 150M)',
              detailedPoints: [
                '01 Essay (200-250 words, 20M); 02 Elaborate poem/verse (Vemana & Sumathi Satakam, 20M); 03 Precis Writing 1/3rd summary (10M);',
                '04 Comprehension (10M); 05 Formal Speech / Press conference speech (10M); 06 Press-note statements (10M); 07 Letter Writing (10M);',
                '08 Application Writing (10M); 09 Report Writing (10M); 10 English->Telugu Translation (10M); 11 Telugu->English Translation (10M); 12 Word Meanings (10M); 13 Synonyms & Antonyms (10M).'
              ],
              fullText: cleanBlock(g1M_Tel),
            },
          ],
        },
        {
          id: 'g1_mains_p1',
          name: 'Mains Paper-I: General Essay (150M, 3x50M, ~800 words)',
          stage: 'Mains',
          format: 'Descriptive',
          marks: 150,
          units: [
            {
              id: 'g1-m1-s1',
              subject: 'General Essay',
              title: 'Section I: Current Affairs (Contemporary Regional, National & International Themes)',
              detailedPoints: ['Current Affairs themes (~800-word analytical essay).'],
              fullText: cleanBlock(g1M_P1),
            },
            {
              id: 'g1-m1-s2',
              subject: 'General Essay',
              title: 'Section II: Socio-Political, Socio-Economic & Socio-Environmental Issues',
              detailedPoints: ['(i) Socio-political issues', '(ii) Socio-economic issues', '(iii) Socio-environmental issues'],
            },
            {
              id: 'g1-m1-s3',
              subject: 'General Essay',
              title: 'Section III: Cultural/Historical, Civic Awareness & Reflective Topics',
              detailedPoints: ['(i) Cultural and historical aspects', '(ii) Issues related to civic awareness', '(iii) Reflective topics'],
            },
          ],
        },
        {
          id: 'g1_mains_p2',
          name: 'Mains Paper-II: History, Culture & Geography of India and AP (150M)',
          stage: 'Mains',
          format: 'Descriptive',
          marks: 150,
          units: [
            ...parseNumberedUnits(g1M_P2A, 'g1-m2-ind', () => 'History & Culture'),
            ...parseNumberedUnits(g1M_P2B, 'g1-m2-ap', () => 'History & AP Culture'),
            ...parseNumberedUnits(g1M_P2C, 'g1-m2-geo', () => 'Geography'),
          ],
        },
        {
          id: 'g1_mains_p3',
          name: 'Mains Paper-III: Polity, Constitution, Governance, Law & Ethics (150M)',
          stage: 'Mains',
          format: 'Descriptive',
          marks: 150,
          units: [
            ...parseNumberedUnits(g1M_P3A, 'g1-m3-pol', () => 'Polity & Governance'),
            ...parseNumberedUnits(g1M_P3B, 'g1-m3-pub', () => 'Polity & Governance'),
            ...parseNumberedUnits(g1M_P3C, 'g1-m3-eth', () => 'Ethics & Law'),
          ],
        },
        {
          id: 'g1_mains_p4',
          name: 'Mains Paper-IV: Economy and Development of India and AP (150M)',
          stage: 'Mains',
          format: 'Descriptive',
          marks: 150,
          units: parseNumberedUnits(g1M_P4, 'g1-m4', () => 'Economy'),
        },
        {
          id: 'g1_mains_p5',
          name: 'Mains Paper-V: Science, Technology and Environmental Issues (150M)',
          stage: 'Mains',
          format: 'Descriptive',
          marks: 150,
          units: parseNumberedUnits(g1M_P5, 'g1-m5', (n) => (n === 5 || n === 6 ? 'Disaster Management & Environment' : 'Science & Technology')),
        },
      ],
    },
    {
      id: 'group2',
      name: 'APPSC Group-II Services',
      shortName: 'Group-II',
      notificationNo: '37/2026',
      appliedPost: 'Group-II Executive & Non-Executive Posts',
      schemeSummary: 'Screening Test (150M OMR, -1/3) + Mains (2 Papers x 150M = 300M CBRT Objective, -1/3) + CPT (100M)',
      examDateNote: 'Screening Test: 21/02/2027',
      overlapsWith: ['group1', 'aswo_bc_welfare', 'aee_electrical', 'ipo', 'eo_grade3'],
      papers: [
        {
          id: 'g2_prelims',
          name: 'Screening Test: General Studies & Mental Ability (150M)',
          stage: 'Prelims',
          format: 'MCQ',
          marks: 150,
          negativeMarking: '-1/3',
          units: [
            { id: 'g2-p-hist', subject: 'History & Culture', title: '1. Indian History (30M): Ancient, Medieval & Modern History', detailedPoints: splitClauses(g2ScrHist), fullText: cleanBlock(g2ScrHist) },
            { id: 'g2-p-geo', subject: 'Geography', title: '2. Geography (30M): Physical, Economic & Human Geography of India & AP', detailedPoints: splitClauses(g2ScrGeo), fullText: cleanBlock(g2ScrGeo) },
            { id: 'g2-p-soc', subject: 'Indian Society & Welfare', title: '3. Indian Society (30M): Structure, Social Issues & Welfare Mechanism', detailedPoints: splitClauses(g2ScrSoc), fullText: cleanBlock(g2ScrSoc) },
            { id: 'g2-p-ca', subject: 'Current Affairs', title: '4. Current Affairs (30M): International, National & Andhra Pradesh', detailedPoints: ['Major Current Events and Issues pertaining to International, National and State of Andhra Pradesh.'], fullText: cleanBlock(g2ScrCA) },
            { id: 'g2-p-ma', subject: 'Mental Ability', title: '5. Mental Ability (30M): Logical Reasoning, Mental Ability & Basic Numeracy', detailedPoints: splitClauses(g2ScrMA), fullText: cleanBlock(g2ScrMA) },
          ],
        },
        {
          id: 'g2_mains_p1',
          name: 'Mains Paper-I: Social & Cultural History of AP (75M) & Indian Constitution (75M)',
          stage: 'Mains',
          format: 'MCQ',
          marks: 150,
          negativeMarking: '-1/3',
          units: [
            ...parseNumberedUnits(g2M_P1A, 'g2-m1-ap', () => 'History & AP Culture'),
            ...parseNumberedUnits(g2M_P1B, 'g2-m1-con', () => 'Polity & Governance'),
          ],
        },
        {
          id: 'g2_mains_p2',
          name: 'Mains Paper-II: Indian & AP Economy (75M) & Science and Technology (75M)',
          stage: 'Mains',
          format: 'MCQ',
          marks: 150,
          negativeMarking: '-1/3',
          units: [
            ...parseNumberedUnits(g2M_P2A, 'g2-m2-eco', () => 'Economy'),
            ...parseNumberedUnits(g2M_P2B, 'g2-m2-st', (n) => (n >= 3 ? 'Disaster Management & Environment' : 'Science & Technology')),
          ],
        },
      ],
    },
    {
      id: 'aee_electrical',
      name: 'AEE (Electrical) in A.P. R&B Dept',
      shortName: 'AEE Electrical',
      notificationNo: '27/2026',
      appliedPost: 'Post Code 05: Assistant Executive Engineer (Electrical)',
      schemeSummary: 'Single-Level CBRT Degree Std (3 Papers x 150M = 450M, -1/3) + CPT (100M)',
      overlapsWith: ['ipo', 'aswo_bc_welfare', 'eo_grade3', 'group1', 'group2'],
      papers: [
        {
          id: 'aee_p1_gsma',
          name: 'Paper-I: General Studies & Mental Ability (Common 10 Units, 150M)',
          stage: 'CBRT Paper-I',
          format: 'MCQ',
          marks: 150,
          usesCommonGsma: true,
          units: [],
        },
        {
          id: 'aee_p2_elec1',
          name: 'Paper-II: Electrical Engineering - Part I (Post Code 05, 150M)',
          stage: 'CBRT Paper-II',
          format: 'MCQ',
          marks: 150,
          units: parseNumberedUnits(aeeP2, 'aee-p2', () => 'Electrical Engineering'),
        },
        {
          id: 'aee_p3_elec2',
          name: 'Paper-III: Electrical Engineering - Part II (Post Code 05, 150M)',
          stage: 'CBRT Paper-III',
          format: 'MCQ',
          marks: 150,
          units: parseNumberedUnits(aeeP3, 'aee-p3', () => 'Electrical Engineering'),
        },
      ],
    },
    {
      id: 'ipo',
      name: 'Industrial Promotion Officers (IPO)',
      shortName: 'IPO',
      notificationNo: '24/2026',
      appliedPost: 'Industrial Promotion Officer in A.P. Industries Subordinate Service',
      schemeSummary: 'CBRT (Paper-I GSMA 150M Degree Std + Paper-II Applied Science, Engg & Mgmt 150M Diploma Std = 300M, -1/3) + CPT',
      overlapsWith: ['aee_electrical', 'aswo_bc_welfare', 'eo_grade3', 'group1', 'group2'],
      papers: [
        {
          id: 'ipo_p1_gsma',
          name: 'Paper-I: General Studies & Mental Ability (Common 10 Units, 150M)',
          stage: 'CBRT Paper-I',
          format: 'MCQ',
          marks: 150,
          usesCommonGsma: true,
          units: [],
        },
        {
          id: 'ipo_p2_tech',
          name: 'Paper-II: Applied Science, Engineering & Management (Diploma Std, 150M)',
          stage: 'CBRT Paper-II',
          format: 'MCQ',
          marks: 150,
          units: [
            ...parseNumberedUnits(ipoP2_Math.replace(/^1\. MATHEMATICS\s*/, ''), 'ipo-math', () => 'Applied Science & Industrial Engg (IPO)'),
            ...parseNumberedUnits(ipoP2_Phys.replace(/^2\.PHYSICS\s*/, ''), 'ipo-phys', () => 'Applied Science & Industrial Engg (IPO)'),
            ...parseNumberedUnits(ipoP2_Chem.replace(/^3\.CHEMISTRY\s*/, ''), 'ipo-chem', () => 'Applied Science & Industrial Engg (IPO)'),
            ...parseNumberedUnits(ipoP2_Mgmt.replace(/^4\.INDUSTRIAL MANAGEMENT\s*/, ''), 'ipo-mgmt', () => 'Industrial Management & CS (IPO)'),
            ...parseNumberedUnits(ipoP2_IE.replace(/^5\.INDUSTRIAL ENGINEERING\s*/, ''), 'ipo-ie', () => 'Industrial Management & CS (IPO)'),
            ...(() => {
              const parts = ipoP2_CS.split(/\n(?=UNIT\s+[IVX]+:)/i).filter((s) => /UNIT\s+[IVX]+:/i.test(s));
              return parts.map((p, idx) => ({
                id: `ipo-cs-u${idx + 1}`,
                subject: 'Industrial Management & CS (IPO)',
                title: `CS ${p.split('\n')[0].trim()} - ${cleanBlock(p).slice(0, 95)}`,
                detailedPoints: splitClauses(p),
                fullText: cleanBlock(p),
              }));
            })(),
          ],
        },
      ],
    },
    {
      id: 'aswo_bc_welfare',
      name: 'ASWO / ATWO / BC Welfare Officer',
      shortName: 'Welfare Officers',
      notificationNo: '26/2026 (+ BC Welfare)',
      appliedPost: 'Post Code 01 ASWO, Post Code 02 ATWO & Allied BC Welfare Officer Track',
      schemeSummary: 'CBRT Degree Std (3 Papers x 150M = 450M, -1/3) + CPT (100M)',
      overlapsWith: ['group2', 'group1', 'aee_electrical', 'ipo', 'eo_grade3'],
      papers: [
        {
          id: 'welf_p1_gsma',
          name: 'Paper-I: General Studies & Mental Ability (Common 10 Units, 150M)',
          stage: 'CBRT Paper-I',
          format: 'MCQ',
          marks: 150,
          usesCommonGsma: true,
          units: [],
        },
        {
          id: 'welf_p2_history_welfare',
          name: 'Paper-II: Social & Cultural History of AP and Welfare Programmes (150M)',
          stage: 'CBRT Paper-II',
          format: 'MCQ',
          marks: 150,
          units: parseNumberedUnits(aswoP2, 'welf-p2', (n) => (n === 6 ? 'Indian Society & Welfare' : 'History & AP Culture')),
        },
        {
          id: 'welf_p3_const_prot',
          name: 'Paper-III: Indian Constitution & Welfare/Protection Measures for Weaker Sections (150M)',
          stage: 'CBRT Paper-III',
          format: 'MCQ',
          marks: 150,
          units: parseNumberedUnits(aswoP3, 'welf-p3', (n) => (n >= 7 ? 'Indian Society & Welfare' : 'Polity & Governance')),
        },
      ],
    },
    {
      id: 'eo_grade3',
      name: 'Executive Officer Grade-III (Endowments)',
      shortName: 'EO Grade-III',
      notificationNo: '23/2026',
      appliedPost: 'Executive Officer Grade-III in A.P. Endowments Subordinate Service',
      schemeSummary: 'CBRT Degree Std (2 Papers x 150M = 300M, -1/3) + CPT (100M)',
      overlapsWith: ['aee_electrical', 'ipo', 'aswo_bc_welfare', 'group1', 'group2'],
      papers: [
        {
          id: 'eo_p1_gsma',
          name: 'Paper-I: General Studies & Mental Ability (Common 10 Units, 150M)',
          stage: 'CBRT Paper-I',
          format: 'MCQ',
          marks: 150,
          usesCommonGsma: true,
          units: [],
        },
        {
          id: 'eo_p2_hindu',
          name: 'Paper-II: Hindu Philosophy & Temple System (12 Units, 150M)',
          stage: 'CBRT Paper-II',
          format: 'MCQ',
          marks: 150,
          units: parseNumberedUnits(eoP2, 'eo-p2', () => 'Hindu Philosophy & Endowments'),
        },
      ],
    },
  ],
};

// Prefix IPO Paper II section names cleanly so Mathematics/Physics/Chemistry/Mgmt/IE are distinct
for (const u of syllabus.exams.find((e) => e.id === 'ipo').papers[1].units) {
  if (u.id.startsWith('ipo-math-')) u.title = `[Math] ${u.title}`;
  else if (u.id.startsWith('ipo-phys-')) u.title = `[Physics] ${u.title}`;
  else if (u.id.startsWith('ipo-chem-')) u.title = `[Chemistry] ${u.title}`;
  else if (u.id.startsWith('ipo-mgmt-')) u.title = `[Industrial Mgmt] ${u.title}`;
  else if (u.id.startsWith('ipo-ie-')) u.title = `[Industrial Engg] ${u.title}`;
  else if (u.id.startsWith('ipo-cs-')) u.title = `[Computer Science] ${u.title}`;
}

fs.writeFileSync('data/syllabus.json', JSON.stringify(syllabus, null, 2));

let totalUnits = syllabus.commonGsmaUnits.length;
let totalPoints = syllabus.commonGsmaUnits.reduce((a, u) => a + u.detailedPoints.length, 0);
for (const ex of syllabus.exams) {
  for (const p of ex.papers) {
    totalUnits += p.units.length;
    totalPoints += p.units.reduce((a, u) => a + (u.detailedPoints?.length || 0), 0);
  }
}
console.log(`[syllabus] Wrote data/syllabus.json: 6 exams, ${totalUnits} detailed units, ${totalPoints} granular syllabus clauses!`);
