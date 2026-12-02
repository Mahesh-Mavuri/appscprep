/**
 * Canonical Subject-Wise Book Study Plans, Uncovered Paperback Chapters,
 * Verified Drive Pack Mappings, and 1-Click Offline Homework Plan Exporters.
 */

export const DRIVE_PACK_SUMMARY = {
  zipFileName: 'APPSC_Complete_Study_Pack.zip',
  totalFilesInPack: 314,
  folders: [
    { folder: '00_APPSC_Notifications_And_PYQs', files: 55, coverage: 'Official Notifications, Syllabus PDFs & Solved PYQ Papers' },
    { folder: '01_NCERT_Books', files: 92, coverage: 'NCERT Classes 6-12 Social, Science, History & Geography PDFs' },
    { folder: '02_AP_History_Culture', files: 4, coverage: 'NCERT Fine Arts + SCERT AP Heritage & History PDFs' },
    { folder: '03_Polity_Bare_Acts', files: 36, coverage: 'Constitution of India, RTI Act 2005 & NCERT Cl 7-11 Polity' },
    { folder: '04_Economy_Surveys', files: 28, coverage: 'Union Economic Survey PDF + NCERT Cl 11-12 Economics' },
    { folder: '05_AEE_Electrical', files: 18, coverage: 'NCERT Cl-12 Physics Pt 1 & 2 (EM, AC, Semiconductors)' },
    { folder: '06_IPO_Management', files: 57, coverage: 'NCERT Cl 11-12 Physics, Chem, Computer Science & Business Studies' },
    { folder: '07_ASWO_Welfare_Acts', files: 1, coverage: 'Indian Society Notes PDF (+ Manual Central Welfare Bare Acts list)' },
    { folder: '08_EO_Endowments_Act30', files: 0, coverage: 'Use verified Bare Act link (IndianKanoon/Print-to-PDF) in 1-Click Helper below' },
    { folder: '09_Science_ISRO_NDMA', files: 2, coverage: 'NDMA National Disaster Management Plan 2019 & Biology notes' },
    { folder: '10_Mental_Ability_Ethics', files: 21, coverage: 'RS Agarwal Aptitude Book PDF + NCERT Cl-11 Math Statistics/Permutations' },
  ],
};

export const SUBJECT_BOOK_PLANS = {
  'Polity & Governance': {
    driveFolder: '03_Polity_Bare_Acts',
    coveredInDrive: [
      '03_Polity_Bare_Acts: Constitution_of_India_Official.pdf (Parts I-XXII, Schedules 1-12)',
      '03_Polity_Bare_Acts: RTI_Act_2005_Official.pdf (Sections 1-31)',
      '03_Polity_Bare_Acts: NCERT Cl 9-11 Democratic Politics & Indian Constitution at Work',
      '00_APPSC_Notifications_And_PYQs: AP Reorganisation Act 2014 & Group-I/II Polity PYQs',
    ],
    uncoveredBooks: [
      {
        title: 'Indian Polity — M. Laxmikanth (Paperback)',
        status: 'Paperback Self-Study',
        reason: 'Copyrighted textbook — keep in paperback; cross-checked by exact chapters below.',
        chapters: 'Ch 3 (Salient Features), Ch 7 (Fundamental Rights), Ch 8 (DPSP), Ch 9 (Fundamental Duties), Ch 10-11 (Amendment & Basic Structure), Ch 12-16 (Parliamentary, Federal & Emergency), Ch 17-24 (President, PM, Parliament, Supreme Court), Ch 30-35 (Governor, CM, State Legislature, High Court), Ch 38-39 (Panchayati Raj & Municipalities), Ch 42-55 (ECI, CAG, UPSC, NCSC/NCST, Finance Commission)',
      },
      {
        title: 'AP Reorganisation Act 2014 & 73rd/74th Schedules (Bare Act)',
        status: 'Govt Portal Verified Link',
        reason: 'Open directly on Legislative Dept portal (Chrome Print -> Save as PDF into 03_Polity_Bare_Acts if offline needed).',
        chapters: 'Sections 1-15 (Succession of Territories), Sections 46-54 (Revenue & GST/Tax Apportionment), Schedules 9, 10, 11, 13 (Polavaram, Steel Plant, Metro & Institutions)',
        manualUrl: 'https://www.legislative.gov.in/actsofparliamentfromtheyear/andhra-pradesh-reorganisation-act-2014',
      },
    ],
    studySequence: [
      'Step 1 (Basics — In Drive): NCERT Cl-11 "Indian Constitution at Work" Ch 1-9 for conceptual clarity on Rights, Executive, Judiciary & Federalism.',
      'Step 2 (Core Book — Paperback): Read Laxmikanth Parts II, III, IV, VII & VIII chapter-by-chapter paired with the Basics tab checklist.',
      'Step 3 (Exact Articles — In Drive): Cross-verify Articles 12-51A, 72-123, 153-213, 243-243ZG, 280, 315, 352-360 inside Constitution_of_India_Official.pdf.',
      'Step 4 (Statutes & AP Focus): Revise RTI_Act_2005_Official.pdf (Secs 4, 8, 19-20) + AP Reorganisation Act Schedules 9-13, then drill all Polity PYQs.',
    ],
  },

  'History & AP Culture': {
    driveFolder: '02_AP_History_Culture',
    coveredInDrive: [
      '01_NCERT_Books: RS Sharma Ancient India + Satish Chandra Medieval + Bipan Chandra / NCERT Themes I-III',
      '02_AP_History_Culture: NCERT Class 11 Introduction to Indian Art Pt 1 & SCERT AP Social/Cultural booklets',
    ],
    uncoveredBooks: [
      {
        title: 'A Brief History of Modern India — Spectrum (Rajiv Ahir, Paperback)',
        status: 'Paperback Self-Study',
        reason: 'Copyrighted paperback — standard primary source for Modern Indian History & Freedom Struggle.',
        chapters: 'Ch 3-5 (British Expansion & 1857 Revolt), Ch 8-9 (Socio-Religious Reform Movements — Brahmo, Arya, Phule, Narayana Guru), Ch 10-14 (INC Formation to Home Rule & Swadeshi), Ch 15-24 (Gandhian Phase: Non-Cooperation, Civil Disobedience, Quit India, RIN Mutiny, Partition 1919-1947), Appendix (Governor-Generals, Acts 1773-1947)',
      },
      {
        title: 'Andhra Pradesh Charitra & Samskruti — B.S.L. Hanumantha Rao / Telugu Akademi (Paperback)',
        status: 'Paperback Self-Study',
        reason: 'Regional paperback (Telugu Akademi / Vishalandhra) not free online.',
        chapters: 'Ch 1-4 (Satavahanas, Ikshvakus, Salankayanas, Vishnukundins & Amaravati/Nagarjunakonda Stupas), Ch 5-7 (Eastern Chalukyas, Kakatiyas — Ganapati Deva, Rudramadevi, Prataparudra), Ch 8-9 (Reddi Kingdoms, Vijayanagara — Sri Krishnadevaraya, Nayankara), Ch 10-14 (Qutb Shahis, Asaf Jahis, British Annexation — Ceded/Northern Circars, Veeresalingam, Gurajada, Rampa, Alluri Sitarama Raju, Vishalandhra & Bifurcation)',
      },
    ],
    studySequence: [
      'Step 1 (Timeline Anchor — In Drive): NCERT Cl 6-12 Themes in Indian History + Fine Arts Pt 1 (Buddhism/Jainism/Stupa/Temple styles).',
      'Step 2 (AP Dynasties & Culture — Paperback): Study B.S.L. Hanumantha Rao / Telugu Akademi from Satavahanas through Vijayanagara & Qutb Shahis.',
      'Step 3 (Modern India & Freedom Movement — Paperback): Cover Spectrum Ch 8-24 + Appendices; link AP leaders (Prakasam, Pingali, Alluri, Veeresalingam).',
      'Step 4 (Mains Synthesis): Compare Group-I Mains Paper-II Sec-B & Group-II Paper-I Sec-A PYQs side by side in the References tab.',
    ],
  },

  'History & Culture': {
    driveFolder: '01_NCERT_Books',
    coveredInDrive: [
      '01_NCERT_Books: Class 6-12 NCERT History (Our Pasts I-III, Themes in Indian History I-III)',
      '02_AP_History_Culture: NCERT Fine Arts Cl-11 (Indus Valley, Mauryan, Gupta, Temple Architecture)',
    ],
    uncoveredBooks: [
      {
        title: 'Spectrum Modern India + RS Sharma Ancient / Satish Chandra Medieval (Paperbacks)',
        status: 'Paperback Self-Study',
        reason: 'Commercial editions for depth beyond NCERT Themes.',
        chapters: 'RS Sharma Ch 6-24 (Indus, Vedic, Mauryan, Gupta) + Satish Chandra Ch 6-15 (Delhi Sultanate, Bhakti-Sufi, Mughals) + Spectrum Ch 5-24 (1857-1947)',
      },
    ],
    studySequence: [
      'Step 1 (In Drive): NCERT Themes I-III + Fine Arts Cl-11.',
      'Step 2 (Paperback): RS Sharma (Ancient) + Satish Chandra (Medieval) selective political-cultural synthesis.',
      'Step 3 (Paperback): Spectrum Ch 8-25 for Prelims & Group-I Mains Paper-II.',
    ],
  },

  Economy: {
    driveFolder: '04_Economy_Surveys',
    coveredInDrive: [
      '04_Economy_Surveys: Union_Economic_Survey_Full.pdf (Latest GDP, Fiscal, Agriculture, Industry, Infrastructure chapters)',
      '04_Economy_Surveys: NCERT Cl 11 Indian Economic Development + Cl 12 Introductory Macroeconomics (Money, Banking, BoP, Budget)',
    ],
    uncoveredBooks: [
      {
        title: 'Indian Economy — Vivek Singh or Ramesh Singh (Paperback)',
        status: 'Paperback Self-Study',
        reason: 'Copyrighted textbook — read ONLY static concept chapters, NOT outdated stats.',
        chapters: 'Ch 1-2 (National Income, GDP/GNP, Growth vs Inclusive Growth), Ch 3-4 (Money, RBI Monetary Policy Tools — Repo/CRR/SLR/MPC, Banking Reforms), Ch 5-6 (Fiscal Policy, FRBM, GST, 15th/16th Finance Commission), Ch 8-9 (Inflation, Capital Markets, BoP & Forex), Ch 11-13 (Agriculture MSP/PDS, WTO Boxes, Poverty & Unemployment indices)',
      },
      {
        title: 'AP Socio-Economic Survey (Latest AP Planning Dept / DES PDF)',
        status: 'Govt Portal Browser Download',
        reason: 'Large dynamic AP Planning portal — download latest single full PDF directly.',
        chapters: 'Ch 1 (AP GSDP Growth, Sectoral Share, Per Capita Income), Ch 3 (Agriculture, Horticulture, Fisheries & Polavaram/Irrigation), Ch 5 (Industries, MSME & AP Industrial Policy), Ch 7-9 (Navaratnalu / Welfare, Health, Education, SDG Index)',
        manualUrl: 'https://apfinance.gov.in/',
      },
    ],
    studySequence: [
      'Step 1 (Macro Basics — In Drive): NCERT Cl-12 Macroeconomics (Ch 2-6: NI Accounting, Money & Banking, Govt Budget, BoP) + Cl-11 Indian Economic Development.',
      'Step 2 (Static Theory — Paperback): Vivek Singh / Ramesh Singh Ch 1-6, 8-9, 11-13.',
      'Step 3 (Live Data — In Drive + AP Portal): Union_Economic_Survey_Full.pdf + AP Socio-Economic Survey (extract GSDP, Fiscal Deficit, Sector shares & Welfare metrics).',
      'Step 4 (RBI Updates): Check RBI Monetary Policy Reports link (Sources tab) for current Repo/CPI/MPC stance before exam.',
    ],
  },

  Geography: {
    driveFolder: '01_NCERT_Books',
    coveredInDrive: [
      '01_NCERT_Books: Class 11 Fundamentals of Physical Geography & India: Physical Environment',
      '01_NCERT_Books: Class 12 Fundamentals of Human Geography & India: People and Economy',
    ],
    uncoveredBooks: [
      {
        title: 'Oxford Student Atlas + GC Leong Certificate Physical Geography (Paperback)',
        status: 'Paperback Self-Study',
        reason: 'Visual Atlas map work & G.C. Leong Climate/Landform chapters are copyrighted paperbacks.',
        chapters: 'Oxford Atlas: AP 26 Districts, Krishna-Godavari-Pennar-Vamsadhara river basins, Eastern Ghats peaks, Ports & Minerals. GC Leong: Ch 1-10 (Earth Crust, Landforms) & Ch 13-22 (World Climate Regions)',
      },
    ],
    studySequence: [
      'Step 1 (Core Text — In Drive): NCERT Cl-11 Physical Geography (Monsoon, Soils, Drainage, Natural Vegetation) & Cl-12 Human Geography (Minerals, Industries, Transport).',
      'Step 2 (Atlas Mapping — Paperback): Trace AP 26 reorganized districts, Kolleru/Pulicat lakes, Papikondalu, Polavaram, Ports & National Waterways.',
      'Step 3 (PYQ Consolidation): Solve Geography Prelims + Group-II Mains Paper-II Geography MCQs.',
    ],
  },

  'Disaster Management & Environment': {
    driveFolder: '09_Science_ISRO_NDMA',
    coveredInDrive: [
      '09_Science_ISRO_NDMA: NDMA_National_Disaster_Management_Plan_2019.pdf',
      '01_NCERT_Books: Class 12 Biology (Last 4 Ecology chapters — Biodiversity, Ecosystems, Environmental Issues)',
      '01_NCERT_Books: Class 11 India Physical Environment Ch 7 (Natural Hazards & Disasters)',
    ],
    uncoveredBooks: [
      {
        title: 'Environment — Shankar IAS (Paperback)',
        status: 'Paperback Self-Study',
        reason: 'Copyrighted compilation covering Conventions, Ramsar Sites & Acts.',
        chapters: 'Part I (Ecology & Ecosystems), Part II (Biodiversity, Protected Area Network — AP National Parks & Wildlife Sanctuaries: Coringa, Nagarjunasagar-Srisailam, Rollapadu, Pulicat), Part III (Climate Change, UNFCCC/COP, IPCC, CBD, CITES, Ramsar), Part IV (EPA 1986, WPA 1972, Forest Act 1927, Biodiversity Act 2002)',
      },
    ],
    studySequence: [
      'Step 1 (Basics — In Drive): NCERT Cl-12 Biology Ecology Ch 13-16 + Cl-11 Natural Hazards Ch 7.',
      'Step 2 (Statutory Framework — In Drive): NDMA_National_Disaster_Management_Plan_2019.pdf (Sendai Framework, DM Act 2005 bodies: NDMA/SDMA/NDRF, Cyclone/Flood protocols for AP coast).',
      'Step 3 (Conventions & Species — Paperback): Shankar IAS Parts II-IV focusing on COP summits, AP Ramsar/Coringa mangroves & Environmental Acts.',
    ],
  },

  'Science & Technology': {
    driveFolder: '09_Science_ISRO_NDMA',
    coveredInDrive: [
      '01_NCERT_Books: Class 6-10 Science NCERTs (Biology Systems, Optics, Electricity, Chemistry in daily life) + Class 12 Biotechnology & Genetics chapters',
      '09_Science_ISRO_NDMA: Biology & Science NCERT Foundation bundle',
    ],
    uncoveredBooks: [
      {
        title: 'Science & Technology — Ravi P. Agrahari / Current PIB Tech Compendium (Paperback + Web)',
        status: 'Paperback + Live ISRO/PIB',
        reason: 'Copyrighted S&T book + continuously updated ISRO/DRDO launches.',
        chapters: 'Space Tech (PSLV/GSLV-MkIII/LVM3, SSLV, Aditya-L1, Chandrayaan-3, Gaganyaan, NavIC), Defence (IGMDP Agni/Prithvi/BrahMos, Submarine Arihant, Tejas), Biotech (CRISPR, mRNA vaccines, GM crops), IT/AI & Cyber (Quantum Mission, 5G/6G, CERT-In)',
      },
    ],
    studySequence: [
      'Step 1 (Basics — In Drive): NCERT Cl 8-10 Science + Cl 12 Biotechnology (Principles & Applications) & Human Health/Immunity.',
      'Step 2 (ISRO & DRDO Live Notes): Use verified ISRO Launchers & PIB Science releases links inside Sources tab.',
      'Step 3 (Paperback/Compendium): Agrahari selected Biotech, Energy (Nuclear 3-Stage, Green Hydrogen) & ICT chapters, then drill Group-II Mains Paper-II S&T questions.',
    ],
  },

  'Current Affairs': {
    driveFolder: '00_APPSC_Notifications_And_PYQs',
    coveredInDrive: [
      '00_APPSC_Notifications_And_PYQs: APPSC Group-I / II / GSMA Current Affairs PYQ trend papers',
      '04_Economy_Surveys: Union_Economic_Survey_Full.pdf (Recent schemes & macro data)',
    ],
    uncoveredBooks: [
      {
        title: 'Monthly Current Affairs Compendium + PIB / RBI / Yojana (Web & Print Magazine)',
        status: 'Continuous Current Compilation',
        reason: 'Dynamic last 12 months before exam date (cannot be static in a static book).',
        chapters: 'Cover last 12 months: (1) AP State Schemes & Policies, (2) Union Budget & 16th FC updates, (3) International Summits (G20, BRICS, ASEAN, QUAD, SCO), (4) Padma / Nobel / Sports / Sahitya Akademi Awards, (5) Constitutional & Supreme Court Landmark Judgments, (6) Major Reports (HDR, GII, Hunger, Gender Gap)',
        manualUrl: 'https://pib.gov.in/AllRelease.aspx',
      },
    ],
    studySequence: [
      'Step 1 (Anchor Last 12 Months): Maintain one structured 1-page-per-month notes file synced with the PIB Releases & RBI links in Sources tab.',
      'Step 2 (AP State Affairs): Pair AP Budget Highlights + AP Economic Survey key statistics.',
      'Step 3 (PYQ Calibration): Review Group-I/II Current Affairs PYQs to see exact fact depth APPSC asks (dates, committees, indices, signatories).',
    ],
  },

  'Mental Ability': {
    driveFolder: '10_Mental_Ability_Ethics',
    coveredInDrive: [
      '10_Mental_Ability_Ethics: RS Agarwal Book.pdf (Quantitative Aptitude & Reasoning full reference)',
      '10_Mental_Ability_Ethics: NCERT Cl-11 Mathematics (Permutations & Combinations, Probability, Statistics)',
    ],
    uncoveredBooks: [
      {
        title: 'A Modern Approach to Verbal & Non-Verbal Reasoning — R.S. Aggarwal (if extra Non-Verbal practice needed)',
        status: 'Paperback Optional Supplement',
        reason: 'Main Quant PDF is already in 10_Mental_Ability_Ethics; extra paper-folding/mirror visual reasoning book optional.',
        chapters: 'Coding-Decoding, Blood Relations, Direction Sense, Syllogisms, Venn Diagrams, Number/Letter Series, Clock & Calendar, Data Interpretation (Bar/Pie/Table), Percentage-Ratio-Time & Work-Mensuration',
      },
    ],
    studySequence: [
      'Step 1 (Daily 45-min Drill — In Drive): Use RS Agarwal Book.pdf chapters: Percentage, Ratio, Profit/Loss, SI/CI, Time-Speed-Distance, Time-Work, Mensuration.',
      'Step 2 (DI & Stats — In Drive): NCERT Cl-11 Math Statistics, Permutations & Probability chapters.',
      'Step 3 (APPSC Timed PYQs): Practice Group-II Prelims & Paper-I GSMA Mental Ability PYQs under strict 1-minute/question timer.',
    ],
  },

  'General Essay': {
    driveFolder: '00_APPSC_Notifications_And_PYQs',
    coveredInDrive: [
      '00_APPSC_Notifications_And_PYQs: Group-I Mains Paper-I General Essay PYQs (2018-2023)',
      '04_Economy_Surveys: Union_Economic_Survey_Full.pdf (Empirical facts, quotes & data points)',
    ],
    uncoveredBooks: [
      {
        title: 'Yojana & Kurukshetra Selected Issues + APPSC Topper Essay Frameworks (Paperback / Print)',
        status: 'Practice & Framework Self-Study',
        reason: 'Essay marks come from structured weekly writing & multidisciplinary quotes (Polity + Economy + Ethics + AP Context).',
        chapters: 'Practice 1 essay/week across APPSC Mains Paper-I themes: (1) Indian Society & Education/Health, (2) Economic Reforms, Agrarian Distress & AP Industrialization, (3) Federalism, Governance & Judiciary, (4) Climate Crisis, AI & Ethical Technology, (5) Philosophical / Quote-Based Essays',
      },
    ],
    studySequence: [
      'Step 1 (Brainstorm Structure): Use PESTEL + Historical -> Constitutional -> Socio-Economic -> Ethical -> Way Forward framework.',
      'Step 2 (Evidence Bank): Pull verified facts from Union_Economic_Survey_Full.pdf & NDMA 2019 Plan.',
      'Step 3 (Weekly Mock): Write 3 essays in 3 hours mirroring Group-I Mains Paper-I.',
    ],
  },

  'Ethics & Law': {
    driveFolder: '10_Mental_Ability_Ethics',
    coveredInDrive: [
      '03_Polity_Bare_Acts: Constitution_of_India_Official.pdf & RTI_Act_2005_Official.pdf',
      '00_APPSC_Notifications_And_PYQs: Group-I Mains Paper-IV Polity, Constitution, Governance, Law & Ethics PYQs',
    ],
    uncoveredBooks: [
      {
        title: 'Lexicon for Ethics, Integrity & Aptitude + 2nd ARC 4th Report (Ethics in Governance)',
        status: 'Paperback + Manual Govt Report',
        reason: 'Commercial Lexicon paperback + darpg.gov.in 4th ARC PDF link.',
        chapters: 'Ethics & Human Interface, Attitude & Emotional Intelligence, Civil Service Foundational Values (Integrity, Impartiality, Empathy, Tolerance, Compassion), Probity in Governance, RTI, Citizen Charters, Code of Conduct & Case Studies; Basic Indian Laws (Contract Act fundamentals, Cyber/IT Act Sec 43/66, Consumer Protection Act 2019, Labour Codes)',
        manualUrl: 'https://darpg.gov.in/arc-reports',
      },
    ],
    studySequence: [
      'Step 1 (Definitions & Thinkers — Paperback): Prepare 3-line crisp definitions + real civil service examples using Lexicon for every Ethics keyword.',
      'Step 2 (2nd ARC 4th Report): Download "Ethics in Governance" from darpg.gov.in/arc-reports & memorize Nolan 7 Principles + Citizen Charter reforms.',
      'Step 3 (Legal & Cyber Basics): Revise Constitution + RTI + Consumer Protection 2019 + IT Act highlights from Group-I Mains Paper-IV PYQs.',
    ],
  },

  'Indian Society & Welfare': {
    driveFolder: '07_ASWO_Welfare_Acts',
    coveredInDrive: [
      '07_ASWO_Welfare_Acts: Indian Society Notes.pdf (Caste, Tribe, Family, Marriage, Kinship, Social Stratification)',
      '01_NCERT_Books: Class 11-12 Sociology (Introducing Sociology, Indian Society, Social Change & Development in India)',
    ],
    uncoveredBooks: [
      {
        title: 'Social Welfare Legislation Bare Acts (PCR 1955, SC/ST PoA 1989, PESA 1996, RPwD 2016, JJ Act 2015, POSH 2013, Maintenance of Parents 2007)',
        status: 'Govt Portal Verified Link',
        reason: 'ASWO/ATWO/BC Welfare Paper-II tests exact section numbers & punishments — open verified Legislative Dept portal.',
        chapters: 'Exact Sections & Authorities: Protection of Civil Rights Act 1955 (Secs 3-10), SC/ST PoA Act 1989 & 2015 Amendment (Sec 3 atrocities, Sec 14 Special Courts, Sec 15A Victim Rights), PESA 1996 (Sec 4 Gram Sabha powers), RPwD Act 2016 (21 disabilities, 4% reservation, Sec 34), JJ Act 2015 (CWC vs JJB), Domestic Violence Act 2005 & Dowry Prohibition Act 1961',
        manualUrl: 'https://www.legislative.gov.in/acts-no-33-1989-scheduled-castes-and-the-scheduled-tribes-prevention-atrocities-act-1989',
      },
      {
        title: 'Indian Social Problems — Ram Ahuja + Tribal India — Nadeem Hasnain (Paperbacks)',
        status: 'Paperback Reference',
        reason: 'Helpful for Group-II Mains Indian Society & ASWO Welfare schemes depth.',
        chapters: 'Ram Ahuja: Poverty, Illiteracy, Child Labour, Women Empowerment, Communalism & Regionalism. Hasnain: Classification of Indian Tribes, Particularly Vulnerable Tribal Groups (PVTGs of AP — Chenchu, Savara, Kondh, Gadaba, Porja), Tribal Sub-Plan & Forest Rights Act 2006',
      },
    ],
    studySequence: [
      'Step 1 (Sociology Foundation — In Drive): NCERT Cl-11 & 12 Sociology + Indian Society Notes.pdf.',
      'Step 2 (Welfare Bare Acts — IndiaCode): Download SC/ST PoA 1989, PESA 1996, RPwD 2016 & JJ Act 2015 PDFs; build a 2-page Act-Section-Punishment comparison table.',
      'Step 3 (AP Tribal & Welfare Schemes): Combine Constitutional Safeguards (Arts 15, 16, 17, 46, 244, 5th/6th Schedule, 330-342) with ASWO PYQ Paper-II.',
    ],
  },

  'Electrical Engineering': {
    driveFolder: '05_AEE_Electrical',
    coveredInDrive: [
      '05_AEE_Electrical: NCERT Class 12 Physics Part 1 & Part 2 (Electrostatics, Current Electricity, Magnetism, EMI, AC Circuits, Semiconductors)',
      '00_APPSC_Notifications_And_PYQs: APPSC AEE Electrical Previous Papers & Syllabus',
    ],
    uncoveredBooks: [
      {
        title: 'A Textbook of Electrical Technology Vol I-IV — B.L. Theraja / V.K. Mehta (Paperbacks)',
        status: 'Paperback Core Textbooks',
        reason: 'Standard engineering textbooks are copyrighted paperbacks — follow chapter plan strictly.',
        chapters: 'Vol I (Circuits): KVL/KCL, Theorems, 1-ph & 3-ph AC, Resonance, Two-port networks. Vol II (Machines): DC Machines, Transformers (Efficiency/OC-SC/Parallel), 3-ph Induction Motors (Torque-Slip, Starting), Synchronous Alternators & Motors (V-curves). Power Systems (V.K. Mehta / C.L. Wadhwa): Transmission line parameters, Faults (LG/LL/LLG), Load flow, Switchgear & Relays',
      },
      {
        title: 'Electrical Measurements (A.K. Sawhney) + Control Systems (Nagrath & Gopal) + Power Electronics (P.S. Bimbhra) (Paperbacks)',
        status: 'Paperback Subject-Wise Reference',
        reason: 'APPSC AEE Paper-II covers 150 numerical + conceptual questions across these exact books.',
        chapters: 'Sawhney: PMMC, MI, Dynamometer Wattmeter (2-wattmeter method), Energy meter, Wheatstone/Maxwell/Schering/Wien Bridges, CRO. Nagrath & Gopal: Transfer Function, Routh-Hurwitz, Root Locus, Bode/Nyquist, Lead-Lag Compensators, State Space. Bimbhra: SCR, UJT/TRIAC, Single/3-ph Controlled Rectifiers, Choppers (Buck/Boost), PWM Inverters. Digital/Analog: Op-Amp, BJT/MOSFET biasing, K-Map, Flip-Flops, Counters & 8085 Microprocessor',
      },
    ],
    studySequence: [
      'Step 1 (EM Basics — In Drive): NCERT Cl-12 Physics Pt 1 Ch 1-7 & Pt 2 Ch 14 (Semiconductors) if brushing up fundamentals.',
      'Step 2 (High-Weightage Core — Paperbacks): Circuit Theory (Theraja/Sadiku) -> Electrical Machines (Bimbhra/Theraja Vol II) -> Power Systems (V.K. Mehta/Wadhwa). These 3 alone give ~55% of AEE Paper-II!',
      'Step 3 (Scoring Modules — Paperbacks): Control Systems (Routh/Bode/Root Locus) + Measurements (Bridges/Wattmeters) + Power Electronics (Bimbhra) + Analog/Digital/8085.',
      'Step 4 (Formula Sheet & PYQs): Drill every AEE Electrical PYQ by topic inside Explorer & References.',
    ],
  },

  'Applied Science & Industrial Engg (IPO)': {
    driveFolder: '06_IPO_Management',
    coveredInDrive: [
      '06_IPO_Management: NCERT Class 11-12 Physics (Mechanics, Thermodynamics, Fluid Properties, Current, Optics, Electronics)',
      '06_IPO_Management: NCERT Class 11-12 Chemistry (Electrochemistry, Polymers, Metallurgy, Fuels, Industrial Chemistry)',
    ],
    uncoveredBooks: [
      {
        title: 'Industrial Engineering & Management — O.P. Khanna (Paperback)',
        status: 'Paperback Core Textbook',
        reason: 'Copyrighted textbook — exact source for IPO Work Study, Plant Layout, Inventory & Quality Control PYQs.',
        chapters: 'Plant Location & Layout (Process vs Product), Work Study (Method Study, Time Study, Standard Time), Production Planning & Control (Gantt, Scheduling, CPM/PERT), Inventory Control (EOQ Wilson Formula, ABC/VED Analysis), Statistical Quality Control (X-bar, R, p, c Control Charts, Six Sigma), Maintenance & Safety Engineering, Basics of Strength of Materials & Thermodynamics (2nd Law, Carnot, Boilers)',
      },
    ],
    studySequence: [
      'Step 1 (Engineering Science Base — In Drive): NCERT Cl 11-12 Physics (Thermodynamics, Fluids, Electricity) & Chemistry (Metals/Alloys, Corrosion, Polymers, Electrochemistry).',
      'Step 2 (Industrial Engineering — Paperback): O.P. Khanna Ch on Work Study, EOQ, CPM/PERT & SQC control charts.',
      'Step 3 (AP Industrial Acts & Policy): Revise Factory Act 1948, MSME Development Act 2006 (Micro/Small/Medium limits), & AP Industrial Policy highlights from IPO PYQs.',
    ],
  },

  'Industrial Management & CS (IPO)': {
    driveFolder: '06_IPO_Management',
    coveredInDrive: [
      '06_IPO_Management: NCERT Class 11-12 Computer Science (Number Systems, Boolean Algebra, Python, SQL, Networking)',
      '06_IPO_Management: NCERT Class 11-12 Business Studies (Principles of Management, Financial Management, Marketing)',
    ],
    uncoveredBooks: [
      {
        title: 'MSME Acts, Entrepreneurship & Operations Management (T.N. Chhabra / NPTEL Notes)',
        status: 'Paperback + MSME Portal',
        reason: 'IPO Paper-II combines Business Studies + MSME/SIDBI/NSIC/APIIC institutional framework + CS/IT basics.',
        chapters: 'Management Principles (Fayol 14, Taylor Scientific Mgmt, Maslow/Herzberg/McGregor), Break-Even Analysis, NPV/IRR/Payback Period, Ratio Analysis, Marketing 4Ps, Startup India / Mudra / CGTMSE / PMEGP schemes, DBMS Normalization, OSI 7 Layers & IP/TCP ports',
        manualUrl: 'https://msme.gov.in/',
      },
    ],
    studySequence: [
      'Step 1 (Management & CS Core — In Drive): Complete NCERT Business Studies Cl 11-12 & NCERT Computer Science Cl 11-12 PDFs in 06_IPO_Management.',
      'Step 2 (Industrial Finance & MSME Schemes): Map SIDBI, SFCs, APIIC, DICs, PMEGP subsidies & revised MSME turnover limits.',
      'Step 3 (PYQ Alignment): Solve all IPO Paper-II PYQs grouped by topic inside Explorer.',
    ],
  },

  'Hindu Philosophy & Endowments': {
    driveFolder: '08_EO_Endowments_Act30',
    coveredInDrive: [
      '00_APPSC_Notifications_And_PYQs: EO Grade-III 2022 & 2026 Previous Question Papers & Final Keys',
      '02_AP_History_Culture: NCERT Cl-11 Introduction to Indian Art Pt 1 (Hindu/Buddhist/Jain Temple Architecture — Nagara, Dravida, Vesara)',
    ],
    uncoveredBooks: [
      {
        title: 'All About Hindu Temples & Hindu Gods and Goddesses — Swami Harshananda (Paperback)',
        status: 'Paperback Core Textbook',
        reason: 'Standard Ramakrishna Math paperback used verbatim for EO Grade-III Paper-II.',
        chapters: 'Vedic Samhitas/Upanishads/Shad-Darshanas (Nyaya, Vaisheshika, Sankhya, Yoga, Mimamsa, Vedanta), Epics (Ramayana 7 Kandas, Mahabharata 18 Parvas, Bhagavad Gita 18 Chapters), 18 Maha Puranas, Agama Shastras (Vaikhanasa, Pancharatra, Shaiva), Temple Parts (Garbhagriha, Antarala, Mandapa, Gopura, Dwajasthamba, Balipitha), 16 Samskaras, 12 Jyotirlingas, 18 Shakti Peethas, Bhakti Alvars & Nayanars, Shankaracharya-Ramanujacharya-Madhvacharya',
      },
      {
        title: 'AP Charitable & Hindu Religious Institutions and Endowments Act 30 of 1987 (incl. Act 36/2023 Amendments)',
        status: 'Full Section Text Online (Save-as-PDF to Folder 08)',
        reason: 'IndiaCode handle URLs return EdgeSuite errors; open verified full-section Bare Act text directly and Print -> Save as PDF into 08_EO_Endowments_Act30.',
        chapters: 'High-Yield Sections: Sec 2 (Definitions), Sec 6 (Classification of Institutions: 6(a), 6(b), 6(c)), Sec 15-22 (Trust Board & Founder Family Members), Sec 29 (Executive Officer Powers & Duties), Sec 43 (Register of Institutions & Properties), Sec 65 (Common Good Fund & Audit), Sec 82-84 (Encroachments & Archakas / Hereditary Rights Amendments + Act 36 of 2023 updates)',
        manualUrl: 'https://indiankanoon.org/doc/1577174/',
      },
    ],
    studySequence: [
      'Step 1 (Bare Act Download First!): Click the AP Endowments Act 30/1987 link above in Chrome, save the PDF into Drive folder 08_EO_Endowments_Act30.',
      'Step 2 (Philosophy & Temple Basics — Paperback): Read Swami Harshananda ("Hindu Gods & Goddesses" + "All About Hindu Temples") + NCERT Fine Arts Ch 6 (Temple Architecture).',
      'Step 3 (Act 30/1987 Section Mastery): Memorize Sec 2, 6, 15-29, 43, 65, 82-84 + AP Temples official Tirumala/Simhachalam/Srisailam/Kanaka Durga Agama facts.',
      'Step 4 (EO PYQs): Revise all 150 questions of EO Paper-II with the exact explanation & chapter citations.',
    ],
  },
};

const ALIAS_MAP = {
  'ap history': 'History & AP Culture',
  'history': 'History & Culture',
  'polity': 'Polity & Governance',
  'indian economy': 'Economy',
  'ap economy': 'Economy',
  'science': 'Science & Technology',
  'disaster': 'Disaster Management & Environment',
  'environment': 'Disaster Management & Environment',
  'aptitude': 'Mental Ability',
  'reasoning': 'Mental Ability',
  'ethics': 'Ethics & Law',
  'essay': 'General Essay',
  'welfare': 'Indian Society & Welfare',
  'society': 'Indian Society & Welfare',
  'electrical': 'Electrical Engineering',
  'applied science': 'Applied Science & Industrial Engg (IPO)',
  'industrial management': 'Industrial Management & CS (IPO)',
  'endowments': 'Hindu Philosophy & Endowments',
  'hindu': 'Hindu Philosophy & Endowments',
};

/**
 * Matches a canonical or aliased syllabus subject string to its book study plan.
 */
export function getBookPlanForSubject(subjectName = '') {
  if (!subjectName) return null;
  if (SUBJECT_BOOK_PLANS[subjectName]) return SUBJECT_BOOK_PLANS[subjectName];
  const lower = subjectName.toLowerCase();
  const exactKey = Object.keys(SUBJECT_BOOK_PLANS).find((k) => k.toLowerCase() === lower);
  if (exactKey) return SUBJECT_BOOK_PLANS[exactKey];
  const aliasEntry = Object.entries(ALIAS_MAP).find(([needle]) => lower.includes(needle));
  return aliasEntry ? SUBJECT_BOOK_PLANS[aliasEntry[1]] : null;
}

/**
 * Generates a single downloadable Markdown Homework & Study Plan tailored to the active exam
 * and live completion progress, combining both Drive Pack PDFs and Uncovered Paperback chapters.
 */
export function buildHomeworkMarkdown({ exam, subjects = [], progress = {} }) {
  const completedSet = new Set(progress?.completedUnits || []);
  const lines = [];
  const today = new Date().toISOString().slice(0, 10);

  lines.push(`# APPSC Offline Homework & Complete Study Plan — ${exam?.name || 'All Exams'}`);
  lines.push(`Generated: ${today}`);
  lines.push('');
  lines.push('> How to use this single Homework sheet offline:');
  lines.push('> 1. Extract `APPSC_Complete_Study_Pack.zip` (or open your shared Google Drive folder) for the 314 free NCERT, Bare Act, Economic Survey, NDMA & PYQ PDFs.');
  lines.push('> 2. For commercial paperbacks not included due to copyright (Laxmikanth, Spectrum, Vivek/Ramesh Singh, Theraja, O.P. Khanna, Harshananda, Telugu Akademi), read ONLY the exact chapters listed below.');
  lines.push('> 3. For protected `.gov.in` Bare Acts (`AP Endowments Act 30/1987`, `SC/ST PoA`, `AP Reorganisation Act`), open the direct official links in Chrome or run `download-remaining-acts.ps1`.');
  lines.push('');

  let totalTopics = 0;
  let doneTopics = 0;
  for (const s of subjects) {
    totalTopics += s.totalUnits || 0;
    doneTopics += s.doneUnits || 0;
  }
  lines.push(`## Current Progress Snapshot (${exam?.shortName || exam?.id || 'Exam'})`);
  lines.push(`- Topics Prepared: **${doneTopics} / ${totalTopics}**`);
  lines.push(`- Offline Study Pack ZIP: **${DRIVE_PACK_SUMMARY.zipFileName}** (${DRIVE_PACK_SUMMARY.totalFilesInPack} files across 11 Drive folders)`);
  lines.push('');
  lines.push('---');
  lines.push('');

  subjects.forEach((sub, idx) => {
    const plan = getBookPlanForSubject(sub.subject);
    lines.push(`## Step ${idx + 1}: ${sub.subject}`);
    lines.push(`Progress: ${sub.doneUnits}/${sub.totalUnits} topics prepared | PYQs Revised: ${sub.pyqRevised}/${sub.pyqCount}`);
    lines.push('');

    if (plan) {
      lines.push(`### Drive Pack Folder: \`${plan.driveFolder}\``);
      plan.coveredInDrive.forEach((item) => lines.push(`- [In Drive Pack] ${item}`));
      lines.push('');

      lines.push('### Uncovered Books / Paperbacks & Manual Bare Acts (Exact Chapters to Read)');
      plan.uncoveredBooks.forEach((bk) => {
        lines.push(`- **${bk.title}** _(${bk.status})_`);
        lines.push(`  - Chapters: ${bk.chapters}`);
        if (bk.manualUrl) lines.push(`  - Official Portal URL: ${bk.manualUrl}`);
      });
      lines.push('');

      lines.push('### Recommended Study Order');
      plan.studySequence.forEach((step) => lines.push(`1. ${step}`));
      lines.push('');
    }

    lines.push('### Topic Homework Checklist');
    (sub.topics || []).forEach((t) => {
      const checked = completedSet.has(t.unitId) || t.isDone ? 'x' : ' ';
      lines.push(`- [${checked}] **${t.title}** _(${t.stage} | ${t.stats?.total || 0} PYQs, ${t.stats?.high || 0} high-yield)_`);
    });
    lines.push('');
    lines.push('---');
    lines.push('');
  });

  lines.push('## Local Drive Upload Pack Inventory');
  DRIVE_PACK_SUMMARY.folders.forEach((f) => {
    lines.push(`- \`${f.folder}\` (${f.files} files): ${f.coverage}`);
  });

  return lines.join('\n');
}

/**
 * Generates a PowerShell script that opens/fetches remaining gov.in bare acts
 * which reject headless CLI downloads (`indiacode.nic.in`, `apfinance.gov.in`, `darpg.gov.in`).
 */
export function buildBareActsHelperScript() {
  return [
    '# APPSC Bare Acts & Survey Browser Opener Helper (PowerShell)',
    '# All URLs below are verified HTTP 200 OK (replaced broken indiacode/handle links).',
    '# In Chrome, press Ctrl+P -> Save as PDF into the matching Drive_Upload_Pack folder.',
    '',
    '$urls = @(',
    '  "https://indiankanoon.org/doc/1577174/",                                                               # AP Endowments Act 30 of 1987 -> save to 08_EO_Endowments_Act30',
    '  "https://www.legislative.gov.in/actsofparliamentfromtheyear/andhra-pradesh-reorganisation-act-2014",     # AP Reorganisation Act 2014 -> save to 03_Polity_Bare_Acts',
    '  "https://www.legislative.gov.in/acts-no-33-1989-scheduled-castes-and-the-scheduled-tribes-prevention-atrocities-act-1989", # SC/ST PoA Act 1989 -> 07_ASWO_Welfare_Acts',
    '  "https://www.legislative.gov.in/actsofparliamentfromtheyear/rights-persons-disabilities-act-2016",       # RPwD Act 2016 -> save to 07_ASWO_Welfare_Acts',
    '  "https://www.legislative.gov.in/actsofparliamentfromtheyear/protection-of-civil-rights-act-1955",        # PCR Act 1955 -> save to 07_ASWO_Welfare_Acts',
    '  "https://depwd.gov.in/acts/",                                                                            # Dept of Empowerment of PwD Acts -> 07_ASWO_Welfare_Acts',
    '  "https://darpg.gov.in/arc-reports",                                                                      # 2nd ARC 4th Report (Ethics in Governance) -> 10_Mental_Ability_Ethics',
    '  "https://apfinance.gov.in/"                                                                              # AP Finance / Socio-Economic Survey Portal -> 04_Economy_Surveys',
    ')',
    '',
    'Write-Host "Opening verified official APPSC Bare Act & Survey portals in your default browser..." -ForegroundColor Cyan',
    'foreach ($u in $urls) {',
    '  Start-Process $u',
    '  Start-Sleep -Milliseconds 600',
    '}',
    'Write-Host "Done! Use Print -> Save as PDF (or Download) into each matching Drive_Upload_Pack folder." -ForegroundColor Green',
  ].join('\r\n');
}

/**
 * Triggers a clean browser Blob download for generated text/Markdown/script files.
 */
export function triggerTextDownload(filename, content, mimeType = 'text/markdown;charset=utf-8') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
