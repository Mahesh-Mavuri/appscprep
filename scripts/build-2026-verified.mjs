import fs from 'node:fs';

const SOURCES = JSON.parse(fs.readFileSync('data/sources.json', 'utf8'));
const SOURCE_MAP = new Map(SOURCES.map((s) => [s.id, s]));

// Exact 2026 Official Boxed Final Key items transcribed directly from verified page images:
// 1. GS/CP/600 (27-01-2026) - Common 10-Unit GSMA (AEE / IPO / Welfare / EO)
const GS_2026 = [
  { qNo: 1, stem: 'To which country the Indian government has announced $ 300 billion in loans to strengthen maritime security in the year 2024 ?', opts: ['Indonesia', 'Egypt', 'Vietnam', 'France'], ans: 'DELETED', unit: 'GSMA-U01', sub: 'Current Affairs', src: 'src_pib_current_affairs', exp: 'Question 1 stamped DELETED in Official APPSC Series-A Final Key (GS/CP/600, 27-01-2026).' },
  { qNo: 2, stem: "Which country has developed the world's first deep-sea radar capable of detecting high-flying aircraft ?", opts: ['USA', 'China', 'Iraq', 'Russia'], ans: 'B', unit: 'GSMA-U02', sub: 'Science & Technology', src: 'src_igov_science_isro_ndma', exp: 'Boxed Final Key: (2) China. Developed deep-sea radar technology for high-altitude aircraft tracking.' },
  { qNo: 3, stem: 'Which nation partnered with Russia through a comprehensive strategic partnership treaty signed by President Vladimir Putin in the year 2025 ?', opts: ['Iran', 'Ukraine', 'UK', 'Iraq'], ans: 'A', unit: 'GSMA-U01', sub: 'Current Affairs', src: 'src_pib_current_affairs', exp: 'Boxed Final Key: (1) Iran (Russia-Iran Comprehensive Strategic Partnership Treaty, Jan 2025).' },
  { qNo: 4, stem: 'When did the WHO member countries adopt a new International Treaty to enhance global co-ordination and co-operation on pandemic prevention, preparedness and response ?', opts: ['20th May, 2025', '21st May, 2025', '22nd May, 2025', '20th May, 2024'], ans: 'A', unit: 'GSMA-U01', sub: 'Current Affairs', src: 'src_pib_current_affairs', exp: 'Boxed Final Key: (1) 20th May, 2025 at the 78th World Health Assembly (WHO Pandemic Agreement).' },
  { qNo: 5, stem: 'Who Chaired the 17th BRICS Summit ?', opts: ['Cyril Rama Phosa', 'Abdel Fattah El-Sisi', 'Lulz Inacio Lula da Silva', 'Prabowo Subianto'], ans: 'C', unit: 'GSMA-U01', sub: 'Current Affairs', src: 'src_pib_current_affairs', exp: 'Boxed Final Key: (3) Luiz Inacio Lula da Silva (Brazil chaired the 17th BRICS Summit in 2025).' },
  { qNo: 6, stem: 'What was the Supreme Court of India ruling on the Electoral Bond Scheme ?', opts: ['The scheme was upheld as constitutional', 'The scheme was struck down as unconstitutional', 'The scheme was modified to include more transparency measures', 'The scheme was deferred for further reviews'], ans: 'B', unit: 'GSMA-U05', sub: 'Polity & Governance', src: 'src_laxmikanth', exp: 'Boxed Final Key: (2) The Supreme Court Constitution Bench struck down the Electoral Bond Scheme in Feb 2024 as unconstitutional (violative of Art 19(1)(a)).' },
  { qNo: 9, stem: 'Which Article of the Constitution of India empowers the Supreme Court of India to review any of its earlier judgements or orders ?', opts: ['Article 135', 'Article 136', 'Article 141', 'Article 137'], ans: 'D', unit: 'GSMA-U05', sub: 'Polity & Governance', src: 'src_constitution_bare_act', exp: 'Boxed Final Key: (4) Article 137 grants Supreme Court review jurisdiction over its judgments/orders.' },
  { qNo: 10, stem: "When did the Andhra Pradesh Reorganisation Act, 2014 receive the President's assent ?", opts: ['2nd June, 2014', '1st March, 2014', '2nd July, 2014', '2nd January, 2014'], ans: 'B', unit: 'GSMA-U03', sub: 'History & AP Culture', src: 'src_telugu_akademi_ap_history', exp: 'Boxed Final Key: (2) 1st March, 2014 (Act No. 6 of 2014 received Presidential assent on 1 March 2014; appointed day 2 June 2014).' },
  { qNo: 11, stem: 'What is the primary goal of the P4 Program of Andhra Pradesh Government ?', opts: ['Complete eradication of poverty', 'Family planning', 'Developing Andhra Pradesh as IT Hub', 'Mother and child health care'], ans: 'A', unit: 'GSMA-U06', sub: 'Economy', src: 'src_ap_socio_economic_survey', exp: 'Boxed Final Key: (1) Complete eradication of poverty (Public-Private-People Partnership / Zero Poverty P4 framework in AP).' },
  { qNo: 14, stem: "What is the capacity of Google's AI Data centre coming up in Vizag in Andhra Pradesh ?", opts: ['3 GW', '2 GW', '1 GW', '1 MW'], ans: 'C', unit: 'GSMA-U01', sub: 'Current Affairs', src: 'src_pib_current_affairs', exp: 'Boxed Final Key: (3) 1 GW.' },
  { qNo: 28, stem: 'List prepared by International Union for Conservation of Nature and Natural Resources for endangered species is classified as', opts: ['Brown list', 'White list', 'Red list', 'Black list'], ans: 'C', unit: 'GSMA-U07', sub: 'Disaster Management & Environment', src: 'src_igov_science_isro_ndma', exp: 'Boxed Final Key: (3) IUCN Red List of Threatened Species.' },
  { qNo: 32, stem: 'The official language of the Satavahanas was', opts: ['Sanskrit', 'Prakrit', 'Pali', 'Aramic'], ans: 'B', unit: 'GSMA-U03', sub: 'History & AP Culture', src: 'src_telugu_akademi_ap_history', exp: 'Boxed Final Key: (2) Prakrit (recorded in Nanaghat, Nasik, and Bhattiprolu/Amaravati inscriptions).' },
  { qNo: 35, stem: "Who authored 'Prataparudra Yashobhushanam' ?", opts: ['Ambadeva', 'Sarangadhara', 'Vidyanatha', 'Rudradeva'], ans: 'C', unit: 'GSMA-U03', sub: 'History & AP Culture', src: 'src_telugu_akademi_ap_history', exp: 'Boxed Final Key: (3) Vidyanatha (court poet of Kakatiya monarch Prataparudra II).' },
  { qNo: 38, stem: '"Rao Bahadur" title was conferred on Veeresalingam by the Government for his Social Reform work in the year ____', opts: ['1893', '1898', '1905', '1908'], ans: 'A', unit: 'GSMA-U03', sub: 'History & AP Culture', src: 'src_telugu_akademi_ap_history', exp: 'Boxed Final Key: (1) 1893.' },
  { qNo: 40, stem: 'States Reorganization Commission was set up in 1953 under the Chairmanship of ____', opts: ['J. N. Choudhary', 'Rajaji', 'Jogaiah', 'Saiyid Fazl Ali'], ans: 'D', unit: 'GSMA-U03', sub: 'History & AP Culture', src: 'src_telugu_akademi_ap_history', exp: 'Boxed Final Key: (4) Saiyid Fazl Ali (members K.M. Panikkar and H.N. Kunzru, Dec 1953).' },
  { qNo: 42, stem: 'Which Buddhist site in Andhra Pradesh is known for rock-cut caves, stupas and monastic remains ?', opts: ['Amaravathi', 'Bojjannakonda', 'Kolanupaka', 'Salihundam'], ans: 'B', unit: 'GSMA-U03', sub: 'History & AP Culture', src: 'src_telugu_akademi_ap_history', exp: 'Boxed Final Key: (2) Bojjannakonda (Sankaram near Anakapalle, AP).' },
  { qNo: 44, stem: 'Which of the following political party was established by Dr. B. R. Ambedkar ?', opts: ['Swaraj Party', 'Peoples Socialist Party', 'Depressed classes party', 'Republican Party of India'], ans: 'DELETED', unit: 'GSMA-U03', sub: 'History & Culture', src: 'src_spectrum_modern_india', exp: 'Question 44 stamped DELETED in Official Final Key (GS/CP/600, 27-01-2026).' },
  { qNo: 56, stem: 'According to the Ministry of Ports, Shipping and Waterways, Govt. of India, 2025, the length of coastline of Andhra Pradesh is recalculated as', opts: ['1068.69 km', '1053.07 km', '1020.01 km', '1011.50 km'], ans: 'B', unit: 'GSMA-U04', sub: 'Geography', src: 'src_ncert_scert_social_6_12', exp: 'Boxed Final Key: (2) 1053.07 km (2025 Ministry of Ports, Shipping & Waterways recalculation, up from earlier 974 km figure).' },
  { qNo: 57, stem: 'Which of the following are pairs of tributaries belonging to River Godavari ?', opts: ['Indravathi and Sabari', 'Pranahitha and Ghataprabha', 'Maneru and Paleru', 'Manjeera and Bheema'], ans: 'A', unit: 'GSMA-U04', sub: 'Geography', src: 'src_ncert_scert_social_6_12', exp: 'Boxed Final Key: (1) Indravathi and Sabari (major left-bank tributaries of Godavari; Ghataprabha/Bheema belong to Krishna).' },
  { qNo: 64, stem: 'What Constitutional Amendment Act allows the same person to be appointed as Governor of two or more States ?', opts: ['1st Constitutional Amendment Act, 1951', '7th Constitutional Amendment Act, 1956', '42nd Constitutional Amendment Act, 1976', '73rd Constitutional Amendment Act, 1992'], ans: 'B', unit: 'GSMA-U05', sub: 'Polity & Governance', src: 'src_laxmikanth', exp: 'Boxed Final Key: (2) 7th Constitutional Amendment Act, 1956 (proviso added to Article 153).' },
  { qNo: 70, stem: 'What majority is required in the Rajya Sabha to pass a resolution under Article 249 ?', opts: ['Simple majority', 'Absolute majority', 'Two-thirds majority', 'Three-fourths majority'], ans: 'C', unit: 'GSMA-U05', sub: 'Polity & Governance', src: 'src_constitution_bare_act', exp: 'Boxed Final Key: (3) Two-thirds majority of members present and voting in Rajya Sabha (Art 249).' },
  { qNo: 74, stem: 'Which Amendment Act of India has declared that in the future, a President was not empowered to sign a proclamation of emergency without a prior cabinet decision in writing ?', opts: ['44th Amendment Act', '45th Amendment Act', '46th Amendment Act', '74th Amendment Act'], ans: 'A', unit: 'GSMA-U05', sub: 'Polity & Governance', src: 'src_laxmikanth', exp: 'Boxed Final Key: (1) 44th Constitutional Amendment Act, 1978 (Article 352(3) written cabinet recommendation requirement).' },
  { qNo: 80, stem: 'Andhra Pradesh is actively developing three key industrial corridors under the National Industrial Corridor Development Programme. They are', opts: ['Visakhapatnam-Chennai, Chennai-Bangalore and Guntur-Bangalore', 'Visakhapatnam-Chennai, Nellore-Bangalore and Hyderabad-Bangalore', 'Visakhapatnam-Chennai, Chennai-Bangalore and Tirupati-Bangalore', 'Visakhapatnam-Chennai, Chennai-Bangalore and Hyderabad-Bangalore'], ans: 'D', unit: 'GSMA-U06', sub: 'Economy', src: 'src_ap_socio_economic_survey', exp: 'Boxed Final Key: (4) VCIC (Visakhapatnam-Chennai), CBIC (Chennai-Bengaluru), and HBIC (Hyderabad-Bengaluru).' },
  { qNo: 88, stem: 'Which of the following Committee is appointed in 2005 by the Government of India to take a fresh look at the poverty lines ?', opts: ['Rangarajan Committee', 'Raj Krishna Committee', 'Tendulkar Committee', 'Amartya Sen Committee'], ans: 'C', unit: 'GSMA-U06', sub: 'Economy', src: 'src_indian_economy_ramesh', exp: 'Boxed Final Key: (3) Suresh Tendulkar Committee (appointed 2005, report submitted 2009).' },
  { qNo: 104, stem: 'Which Article of the Indian Constitution mandates environmental protection as a fundamental duty of every citizen of India ?', opts: ['Article 51-A(g)', 'Article 51', 'Article 48A', 'Article 61'], ans: 'A', unit: 'GSMA-U07', sub: 'Disaster Management & Environment', src: 'src_constitution_bare_act', exp: 'Boxed Final Key: (1) Article 51A(g) (42nd Amendment 1976; note Art 48A is DPSP).' },
  { qNo: 113, stem: 'National Remote Sensing Centre is located at', opts: ['Delhi', 'Hyderabad', 'Pune', 'Bhubaneswar'], ans: 'B', unit: 'GSMA-U08', sub: 'Disaster Management & Environment', src: 'src_igov_science_isro_ndma', exp: 'Boxed Final Key: (2) Hyderabad (NRSC, ISRO Balanagar/Shadnagar).' },
  { qNo: 138, stem: 'The average age of 16 persons is 32.8. Three persons of 53.5, 48 years and 61 years old left the group. What will be the average age of remaining persons in the group ?', opts: ['27.712', '27.735', '28.638', '27.869'], ans: 'D', unit: 'GSMA-U10', sub: 'Mental Ability', src: 'src_rs_aggarwal_aptitude', exp: 'Boxed Final Key: (4) 27.869 ((16*32.8 - 162.5)/13 = 362.3/13 = 27.869).' },
  { qNo: 144, stem: 'The mean and median of values of 100 items are 65 and 68 respectively. The value of largest item is taken as 100. It was later found that it is 120. The true mean and median are', opts: ['65, 68', '65.1, 68.1', '65.2, 68', '65.2, 68.2'], ans: 'C', unit: 'GSMA-U10', sub: 'Mental Ability', src: 'src_rs_aggarwal_aptitude', exp: 'Boxed Final Key: (3) 65.2, 68 (Mean shifts +20/100 = +0.2 -> 65.2; Median unchanged for largest item -> 68).' },
  { qNo: 148, stem: 'If mean and median of a distribution are 4 and 5 respectively, then the mode is', opts: ['10', '7', '4.5', '20'], ans: 'B', unit: 'GSMA-U10', sub: 'Mental Ability', src: 'src_rs_aggarwal_aptitude', exp: 'Boxed Final Key: (2) 7 (Empirical relation: Mode = 3*Median - 2*Mean = 15 - 8 = 7).' },
];

// 2. STPH/OE/621 (11-02-2026) - EO Grade-III Paper-II Hindu Philosophy & Temple System
const EO_2026 = [
  { qNo: 1, stem: 'Who was Mandodari and what was her lineage ?', opts: ["Ravana's sister and daughter of Sage Vishrava", "Ravana's wife and daughter of the demon Mayasura", "Vibhishana's wife and daughter of the Ocean God", "Shurpanakha's daughter and queen of Lanka"], ans: 'B', unit: 'eo-p2-u01', title: '01. Ramayanam', exp: "Boxed Final Key: (2) Ravana's wife and daughter of Mayasura and Hema." },
  { qNo: 19, stem: 'How many Parvas are there in the Mahabharata ?', opts: ['16', '18', '12', '20'], ans: 'B', unit: 'eo-p2-u02', title: '02. Mahabharatham', exp: 'Boxed Final Key: (2) 18 Parvas (from Adi Parva to Swargarohana Parva).' },
  { qNo: 21, stem: 'In which chapter of the Bhagavad Gita does Lord Krishna describe the concept of the "Kshetra" and "Kshetrajna" ?', opts: ['Chapter 10', 'Chapter 13', 'Chapter 12', 'Chapter 15'], ans: 'B', unit: 'eo-p2-u02', title: '02. Mahabharatham', exp: 'Boxed Final Key: (2) Chapter 13 (Kshetra-Kshetrajna Vibhaga Yoga).' },
  { qNo: 34, stem: 'In which skandha of the Bhagavatam is the story of Ambareesh ?', opts: ['In the ninth verse', 'In the sixth verse', 'In the seventh verse', 'In the eleventh verse'], ans: 'A', unit: 'eo-p2-u03', title: '03. Bhagavatham', exp: 'Boxed Final Key: (1) Ninth Skandha (Navamaskandha) of Srimad Bhagavatam.' },
  { qNo: 45, stem: 'According to the Matsya Purana, how many major Kalpas (cosmic cycles) are described ?', opts: ['7', '10', '14', '18'], ans: 'DELETED', unit: 'eo-p2-u04', title: '04. Hindu Puranams', exp: 'Question 45 stamped DELETED in Official Final Key (STPH/OE/621, 11-02-2026).' },
  { qNo: 51, stem: 'Which of the following Agamic traditions is primarily followed in the worship practices at the Tirumala Venkateswara Temple in Tirupati ?', opts: ['Chattada Sri Vaishnavam', 'Pancharatra Agama', 'Shakta Agama', 'Vaikhanasa Agama'], ans: 'D', unit: 'eo-p2-u05', title: '05. Temple Agamas', exp: 'Boxed Final Key: (4) Vaikhanasa Agama (traditional worship system at Tirumala Temple).' },
  { qNo: 67, stem: 'The concept of "Tat Tvam Asi" (That Thou Art), which signifies the identity of the individual soul with the universal soul, is found in which Upanishad ?', opts: ['Kena Upanishad', 'Isa Upanishad', 'Chandogya Upanishad', 'Prashna Upanishad'], ans: 'C', unit: 'eo-p2-u07', title: '07. Vedic Culture', exp: 'Boxed Final Key: (3) Chandogya Upanishad (Sama Veda Mahavakya).' },
  { qNo: 68, stem: 'Which philosophical school is associated with Adi Shankaracharya and what is its core teaching ?', opts: ['Dvaita - Dualism between soul and God', 'Advaita - Non-dualism, Atman and Brahman are one', 'Vishishtadvaita - Qualified non-dualism', 'Achintya Bheda Abheda - Inconceivable oneness and difference'], ans: 'B', unit: 'eo-p2-u08', title: '08. Philosophies & Cults', exp: 'Boxed Final Key: (2) Advaita — Non-dualism (Atman and Brahman are identical).' },
  { qNo: 74, stem: 'Under Hindu succession, who is typically first in line to inherit property if a Hindu male dies intestate (without a will) ?', opts: ['His friends', "His daughter's husband", 'His Class I heirs like wife, sons, daughters and mother', 'The village head'], ans: 'C', unit: 'eo-p2-u09', title: '09. Family, Adoption & Succession', exp: 'Boxed Final Key: (3) Class I Heirs under Section 8 & Schedule of Hindu Succession Act, 1956.' },
  { qNo: 108, stem: 'Under which Sec. Budget Estimate of a Charitable or Religious Institution or Endowment is sanctioned ?', opts: ['Sec. 57', 'Sec. 56', 'Sec. 55', 'Sec. 58'], ans: 'A', unit: 'eo-p2-u10', title: '10. Sources of Income & Sec 57 Act 30/87', exp: 'Boxed Final Key: (1) Section 57 of AP Charitable & Hindu Religious Institutions & Endowments Act 30/1987.' },
  { qNo: 111, stem: 'Competent authority for sanction of annual budgets of institutions for whose annual net income is above 1 crore upto Deputy Commissioner cadre institutions', opts: ['Deputy Commissioner', 'Commissioner', 'Regional Joint Commissioner', 'Additional Commissioner'], ans: 'D', unit: 'eo-p2-u10', title: '10. Sources of Income & Sec 57 Act 30/87', exp: 'Boxed Final Key: (4) Additional Commissioner.' },
  { qNo: 122, stem: 'Section 29 of the Endowments Act 30/87 describes', opts: ['Appointment of Commissioner', 'Appointment and duties of an Executive Officer', 'Appointment of Matadhipathi', 'Appointment of Deputy Commissioner'], ans: 'B', unit: 'eo-p2-u11', title: '11. Duties of EO & Sec 29 Act 30/87', exp: 'Boxed Final Key: (2) Section 29 governs Appointment and Duties of Executive Officer.' },
  { qNo: 131, stem: 'EOs of 1st Grade should apply for sanction of EL/HPL/Medical leave/EOL to the', opts: ['Commissioner', 'Deputy Commissioner', 'Assistant Commissioner', 'Additional Commissioner'], ans: 'DELETED', unit: 'eo-p2-u11', title: '11. Duties of EO & Sec 29 Act 30/87', exp: 'Question 131 stamped DELETED in Official Final Key (STPH/OE/621, 11-02-2026).' },
  { qNo: 136, stem: 'Section 84, 85 and 86 of the Endowments Act 30/87 describes', opts: ['Eviction of encroacher from the property of an institution', 'Eviction of group of encroachers from the property of an institution', 'These 3 Sections omitted by Act 36 of 2023', 'Penalty including imprisonment and fines for individuals who commit offences in connection with encroachments'], ans: 'C', unit: 'eo-p2-u12', title: '12. Land Records & Sec 75-86 Act 30/87', exp: 'Boxed Final Key: (3) Sections 84, 85, and 86 were omitted by AP Endowments (Amendment) Act 36 of 2023.' },
  { qNo: 140, stem: 'Competent authority to evict an encroacher U/s 83 of Amendment Act 36/2023', opts: ['Deputy Commissioner only', 'Assistant Commissioner only', 'The EO of the institution/Assistant Commissioner/Any authority higher in rank', 'Regional Joint Commissioner only'], ans: 'C', unit: 'eo-p2-u12', title: '12. Land Records & Sec 75-86 Act 30/87', exp: 'Boxed Final Key: (3) The EO of the institution / Assistant Commissioner / Higher Authority u/s 83 as amended by Act 36 of 2023.' },
  { qNo: 145, stem: 'Sec. 83 of Amendment Act 36/2023 defines', opts: ['Encroachment of land, building or any property of an institution and eviction of encroacher', 'Invalidation of un-authorised sale', 'How to make compromises', 'Right of appeal against the decision of the Endowments Tribunal U/s 87'], ans: 'A', unit: 'eo-p2-u12', title: '12. Land Records & Sec 75-86 Act 30/87', exp: 'Boxed Final Key: (1) Encroachment of land, building or property of an institution and eviction procedure u/s 83.' },
  { qNo: 147, stem: 'In how many days from the date of receipt of decision of Endowments Tribunal U/S 87 prefer an Appeal to the High Court U/S 88 ?', opts: ['Within 30 days', 'Within 90 days', 'Within 60 days', 'Within 40 days'], ans: 'B', unit: 'eo-p2-u12', title: '12. Land Records & Sec 75-86 Act 30/87', exp: 'Boxed Final Key: (2) Within 90 days u/s 88 of AP Endowments Act 30/1987.' },
  { qNo: 150, stem: 'Any person aggrieved by an order passed by Executive Authority under Sub-Section (2) of the Section 83 of the Amended Act 36/2023 may prefer an appeal within (15) days from the date of order to the', opts: ['High Court', 'A. P. Endowments Tribunal', 'Government', 'Commissioner'], ans: 'B', unit: 'eo-p2-u12', title: '12. Land Records & Sec 75-86 Act 30/87', exp: 'Boxed Final Key: (2) Appeal lies to the A.P. Endowments Tribunal within 15 days under amended Sec 83.' },
];

const out = [];

for (const q of GS_2026) {
  const src = SOURCE_MAP.get(q.src);
  out.push({
    id: `gs-2026-cp600-q${String(q.qNo).padStart(3, '0')}`,
    examId: 'aee_electrical',
    examName: 'AEE (Electrical) in A.P. R&B Dept',
    notificationNo: 'Common 2026 GS/CP/600 (27-01-2026)',
    year: 2026,
    stage: 'CBRT Paper-I',
    paper: 'Paper-I: General Studies & Mental Ability (2026 Common Paper)',
    questionNumber: q.qNo,
    questionType: 'mcq',
    questionText: q.stem,
    options: q.opts.map((o, i) => `${String.fromCharCode(65 + i)}) ${o}`),
    finalAnswer: q.ans,
    answerExplanation: q.exp,
    keyStatus: q.ans === 'DELETED' ? 'deleted_by_appsc' : 'verified_final_key',
    subject: q.sub,
    topic: `2026 Common GSMA (${q.unit})`,
    syllabusUnitId: q.unit,
    syllabusUnitTitle: `2026 ${q.unit}: ${q.sub}`,
    weightage: 'high',
    sourceId: q.src,
    sourceTitle: src?.title || q.src,
    sourceChapter: src?.chapters?.[0] || 'Official 2026 Reference',
    sourceUrl: src?.url || 'https://portal-psc.ap.gov.in/',
    pdfOrigin: 'GSMA (1).pdf (GS/CP/600, 27-01-2026 Final Boxed Key)',
    examCrossRefs: ['ipo', 'aswo_bc_welfare', 'eo_grade3', 'group1', 'group2'],
    overlapNote: '2026 Common Paper-I GSMA (shared across AEE Electrical, IPO, ASWO/BC Welfare & EO Grade-III).',
  });
}

for (const q of EO_2026) {
  const src = SOURCE_MAP.get('src_eo_ttd_act30_endowments');
  out.push({
    id: `eo-2026-p2-q${String(q.qNo).padStart(3, '0')}`,
    examId: 'eo_grade3',
    examName: 'Executive Officer Grade-III (Endowments)',
    notificationNo: 'STPH/OE/621 (11-02-2026)',
    year: 2026,
    stage: 'CBRT Paper-II',
    paper: 'Paper-II: Hindu Philosophy & Temple System (2026 Series-A)',
    questionNumber: q.qNo,
    questionType: 'mcq',
    questionText: q.stem,
    options: q.opts.map((o, i) => `${String.fromCharCode(65 + i)}) ${o}`),
    finalAnswer: q.ans,
    answerExplanation: q.exp,
    keyStatus: q.ans === 'DELETED' ? 'deleted_by_appsc' : 'verified_final_key',
    subject: 'Hindu Philosophy & Endowments',
    topic: q.title,
    syllabusUnitId: q.unit,
    syllabusUnitTitle: `Unit ${q.title}`,
    weightage: 'high',
    sourceId: 'src_eo_ttd_act30_endowments',
    sourceTitle: src?.title || 'AP Endowments Act 30/1987 & TTD Publications',
    sourceChapter: q.title,
    sourceUrl: src?.url || 'https://endowments.ap.gov.in/',
    pdfOrigin: 'PaperII.pdf (STPH/OE/621, 11-02-2026 Final Boxed Key)',
    examCrossRefs: [],
    overlapNote: '2026 Endowments Executive Officer Paper-II (includes Amendment Act 36 of 2023 updates).',
  });
}

fs.writeFileSync('data/chunks/latest_2026_verified.json', JSON.stringify(out, null, 2));
console.log('[2026_verified] Wrote', out.length, '2026 verified items -> data/chunks/latest_2026_verified.json');
