/**
 * APPSC 6-Exam Priority Order & 53-Day Group-I Prelims Daily Study Plan (Dec 2, 2026 -> Jan 24, 2027).
 * Every Drive Pack reference maps to verified folders/files in Drive_Upload_Pack,
 * and every subject matches canonical PyqExplorer filter labels.
 */

export const EXAM_PRIORITY_ORDER = [
  {
    priority: 1,
    examId: 'group1',
    title: 'APPSC Group-I Services (Screening Test)',
    targetDateLabel: 'Screening Test: 24 Jan 2027 (53-Day Sprint: Dec 2 – Jan 24)',
    overlapStrategy:
      'Master Paper-I (History, Polity, Economy, Geography — 120M) + Paper-II (Mental Ability, S&T, Environment, Current Affairs — 120M). Covers ~85% of Group-II Prelims and the entire 10-unit Common GSMA Paper-I for all four specialized exams.',
    nextActionTab: 'paths',
  },
  {
    priority: 2,
    examId: 'group2',
    title: 'APPSC Group-II Services (Screening & Mains)',
    targetDateLabel: 'Screening Test: 21 Feb 2027 (+28 Days Post Group-I Prelims)',
    overlapStrategy:
      'History, Geography, Mental Ability, and Current Affairs (120/150M) carry over directly from Group-I Prelims. Dedicate the 28-day window (Jan 25 – Feb 21) to Group-II Prelims Indian Society (30M) + AP-focused Mains Economy/Polity/S&T drills.',
    nextActionTab: 'syllabus_hub',
  },
  {
    priority: 3,
    examId: 'aee_electrical',
    title: 'AEE (Electrical) in A.P. R&B Dept (CBRT 450M)',
    targetDateLabel: 'Post-Prelims Priority #3 (Single-Level CBRT: GSMA 150M + Core EE 300M)',
    overlapStrategy:
      'Paper-I (10-Unit Common GSMA, 150M) is already covered by Group-I/II prep. Shift full technical focus to Paper-II & III: Circuits, Electrical Machines, Power Systems, Measurements, Control Systems & Power Electronics (05_AEE_Electrical + Theraja/Mehta/Sawhney/Bimbhra).',
    nextActionTab: 'explorer',
  },
  {
    priority: 4,
    examId: 'ipo',
    title: 'Industrial Promotion Officers (IPO, CBRT 300M)',
    targetDateLabel: 'Post-Prelims Priority #4 (Paper-I GSMA 150M + Paper-II Applied Engg/Mgmt 150M)',
    overlapStrategy:
      'Reuse Common GSMA Paper-I (150M) from Group-I/II. Layer Paper-II Diploma-Std modules using 06_IPO_Management (NCERT Cl 11-12 Physics, Chemistry, Business Studies & Computer Science) + O.P. Khanna Industrial Engineering, EOQ, SQC & MSME Acts.',
    nextActionTab: 'syllabus_hub',
  },
  {
    priority: 5,
    examId: 'aswo_bc_welfare',
    title: 'ASWO / ATWO / BC Welfare Officer (CBRT 450M)',
    targetDateLabel: 'Post-Prelims Priority #5 (GSMA 150M + AP History/Welfare 150M + Constitution/Acts 150M)',
    overlapStrategy:
      'Highest overlap with Group-I & II: GSMA Paper-I, AP Social/Cultural History, and Indian Constitution carry over directly. Add 07_ASWO_Welfare_Acts (Indian Society Notes.pdf, SC_ST_Prevention_of_Atrocities_Act_1989.pdf, RPwD_Act_2016.pdf) & AP Welfare Schemes.',
    nextActionTab: 'explorer',
  },
  {
    priority: 6,
    examId: 'eo_grade3',
    title: 'Executive Officer Grade-III (Endowments, CBRT 300M)',
    targetDateLabel: 'Post-Prelims Priority #6 (Paper-I GSMA 150M + Paper-II Hindu Philosophy/Act 30 150M)',
    overlapStrategy:
      'Common GSMA Paper-I (150M) is already ready. Complete Paper-II with 08_EO_Endowments_Act30/AP_Endowments_Act_30_1987.pdf (181-page Bare Act) + Swami Harshananda paperbacks (Hindu Gods & Goddesses + All About Hindu Temples) + EO PYQs.',
    nextActionTab: 'basics',
  },
];

export const DAY_BY_DAY_BLOCKS = [
  // =========================================================================
  // PHASE 1: FOUNDATION & POLITY (Days 1–11 | Dec 2–12)
  // =========================================================================
  {
    id: 'PLAN-D01-02',
    days: 'Days 1-2 (Dec 2-3)',
    phase: 'Phase 1: Foundation & Polity',
    subject: 'Polity & Governance',
    title: 'Exam Blueprint, Constitutional Evolution, Preamble & Salient Features',
    driveFiles:
      '00_APPSC_Notifications_And_PYQs/Group_I_07_2026.pdf, 01_NCERT_Books/Polity/NCERT_Cl11_Indian_Constitution_at_Work/, 03_Polity_Bare_Acts/Constitution_of_India_Official.pdf',
    paperbackRead:
      'M. Laxmikanth Indian Polity: Ch 1 (Historical Background 1773-1947), Ch 2 (Making of Constitution), Ch 3 (Salient Features & Schedules), Ch 4 (Preamble)',
    pyqDrill: 'Explore Group-I Prelims Paper-I Polity -> 35 PYQs (Evolution, Preamble & Features)',
    masteryTip:
      'Map each British Act (1773, 1833, 1858, 1909, 1919, 1935) to just two landmark shifts instead of memorizing every clause; anchor Preamble keywords in exact order (Sovereign-Socialist-Secular-Democratic-Republic).',
  },
  {
    id: 'PLAN-D03-04',
    days: 'Days 3-4 (Dec 4-5)',
    phase: 'Phase 1: Foundation & Polity',
    subject: 'Polity & Governance',
    title: 'Fundamental Rights (Arts 12-35), DPSP (Arts 36-51) & Fundamental Duties',
    driveFiles:
      '03_Polity_Bare_Acts/Constitution_of_India_Official.pdf, 03_Polity_Bare_Acts/NCERT_Cl11_Political_Theory/keps102.pdf, 00_APPSC_Notifications_And_PYQs/BLOOM_G2_Polity_Syllabus_PYQ_Tracker.pdf',
    paperbackRead:
      'M. Laxmikanth Indian Polity: Ch 7 (Fundamental Rights), Ch 8 (DPSP), Ch 9 (Fundamental Duties), Ch 10-11 (Amendment Procedure & Basic Structure Doctrine)',
    pyqDrill: 'Explore Polity & Governance -> 45 PYQs on Articles 14-32, 5 Writs, DPSP & Amendments',
    masteryTip:
      'Group Fundamental Rights into six functional buckets and pair every added DPSP/Duty directly with its Constitutional Amendment (42nd, 44th, 86th, 97th) so articles stick by logic.',
  },
  {
    id: 'PLAN-D05-06',
    days: 'Days 5-6 (Dec 6-7)',
    phase: 'Phase 1: Foundation & Polity',
    subject: 'Polity & Governance',
    title: 'Union & State Executive, Parliament, State Legislature & Federalism',
    driveFiles:
      '03_Polity_Bare_Acts/Constitution_of_India_Official.pdf, 03_Polity_Bare_Acts/NCERT_Cl10_Democratic_Politics_II/jess402.pdf',
    paperbackRead:
      'M. Laxmikanth Indian Polity: Ch 12-16 (Parliamentary, Federal & Emergency Provisions), Ch 17-24 (President, PM, Parliament), Ch 30-33 (Governor, CM, State Legislature)',
    pyqDrill: 'Explore Group-I Paper-I Polity -> 45 PYQs on Parliament, Governor, Money Bills & Federalism',
    masteryTip:
      'Study President beside Governor and Parliament beside State Legislature in a 2-column diff sheet—only memorize the exceptions (veto, pardoning power, Money Bill, Ordinance).',
  },
  {
    id: 'PLAN-D07-09',
    days: 'Days 7-9 (Dec 8-10)',
    phase: 'Phase 1: Foundation & Polity',
    subject: 'Polity & Governance',
    title: 'Judiciary (SC/HC), Panchayati Raj (73rd/74th), Constitutional & Statutory Bodies',
    driveFiles:
      '03_Polity_Bare_Acts/Constitution_of_India_Official.pdf, 03_Polity_Bare_Acts/RTI_Act_2005_Official.pdf',
    paperbackRead:
      'M. Laxmikanth Indian Polity: Ch 26 & 34 (SC & HC), Ch 38-39 (Panchayati Raj & Municipalities), Ch 42-55 (ECI, CAG, UPSC, Finance Commission, NCSC/NCST, NHRC, CVC, Lokpal)',
    pyqDrill: 'Explore Polity & Governance -> 45 PYQs on PRIs, Constitutional Bodies & RTI Secs 4/8/19',
    masteryTip:
      'Build one single-page table for all Bodies with four columns: Constitutional vs Statutory, Appointing Authority, Tenure/Age, and Removal Method—eliminates 90% of option confusion.',
  },
  {
    id: 'PLAN-D10-11',
    days: 'Days 10-11 (Dec 11-12)',
    phase: 'Phase 1: Foundation & Polity',
    subject: 'Polity & Governance',
    title: 'AP Reorganisation Act 2014, Rights Issues, Governance & Foreign Policy',
    driveFiles:
      '03_Polity_Bare_Acts/AP_Reorganisation_Act_2014.pdf, 07_ASWO_Welfare_Acts/SC_ST_Prevention_of_Atrocities_Act_1989.pdf, 07_ASWO_Welfare_Acts/RPwD_Act_2016.pdf',
    paperbackRead:
      'M. Laxmikanth Indian Polity: Ch 64-72 (Rights Issues, Public Policy & LPG Governance) + Self-notes on AP Reorganisation Act Schedules 9-13',
    pyqDrill: 'Explore Polity & Governance (Repeated Only) -> 40 PYQs on AP Bifurcation, IR & Rights',
    masteryTip:
      'Prioritize AP Reorganisation Act Sections 46-56 (revenue/resource sharing), Sec 93-94 (fiscal/industrial incentives), and Schedules 9-13 (PSUs, projects, institutions) where APPSC questions cluster.',
  },

  // =========================================================================
  // PHASE 2: HISTORY & AP CULTURE (Days 12–23 | Dec 13–24)
  // =========================================================================
  {
    id: 'PLAN-D12-13',
    days: 'Days 12-13 (Dec 13-14)',
    phase: 'Phase 2: History & AP Culture',
    subject: 'History & Culture',
    title: 'Ancient India: Indus Valley, Vedic Age, Buddhism, Jainism, Mauryas & Guptas',
    driveFiles:
      '01_NCERT_Books/History/Ancient Indian History by Romila Thapar.pdf, 01_NCERT_Books/History/NCERT_Cl12_Themes_Indian_History_Pt1/lehs101.pdf, lehs102.pdf, lehs103.pdf, lehs104.pdf',
    paperbackRead:
      'R.S. Sharma Ancient India (or Lucent/Selective Notes): Ch 6-24 (IVC Sites, Mahajanapadas, Buddhism/Jainism Councils, Mauryan & Gupta Administration, Art & Literature)',
    pyqDrill: 'Explore Group-I Paper-I History & Culture -> 40 PYQs (Ancient India & Art)',
    masteryTip:
      'Skip minor king chronologies; anchor Ancient India with four crisp grids: IVC Sites-Rivers-Finds, 4 Buddhist & 2 Jain Councils, Ashokan Edicts, and Gupta scientific/literary works.',
  },
  {
    id: 'PLAN-D14-16',
    days: 'Days 14-16 (Dec 15-17)',
    phase: 'Phase 2: History & AP Culture',
    subject: 'History & AP Culture',
    title: 'AP Ancient & Medieval Dynasties: Satavahanas, Ikshvakus, Eastern Chalukyas & Kakatiyas',
    driveFiles:
      '02_AP_History_Culture/AP History.pdf, 02_AP_History_Culture/History Sem I.pdf, 02_AP_History_Culture/II Sem History.pdf',
    paperbackRead:
      'B.S.L. Hanumantha Rao / Telugu Akademi AP History: Ch 1-7 (Satavahanas, Ikshvakus, Salankayanas, Vishnukundins, Eastern Chalukyas, Kakatiyas & Reddi Kingdoms)',
    pyqDrill: 'Explore History & AP Culture -> 45 PYQs on Satavahanas, Ikshvakus & Kakatiyas',
    masteryTip:
      'Remember every AP dynasty via a 3-hook card: Capital + Key Inscription/Title (Nasik, Aihole, Motupalli) + Signature Temple/Stupa/Literature (Amaravati, Nagarjunakonda, Ramappa).',
  },
  {
    id: 'PLAN-D17-18',
    days: 'Days 17-18 (Dec 18-19)',
    phase: 'Phase 2: History & AP Culture',
    subject: 'History & Culture',
    title: 'Delhi Sultanate, Vijayanagara Empire, Mughals & Bhakti-Sufi Movements',
    driveFiles:
      '01_NCERT_Books/History/NCERT_Cl07_Our_Pasts_II/gess101.pdf..gess108.pdf, 02_AP_History_Culture/II Sem History.pdf',
    paperbackRead:
      'Satish Chandra Medieval India: Ch 6-15 (Administrative terms, Bhakti-Sufi, Mughals) + B.S.L. Hanumantha Rao Ch 8-10 (Vijayanagara, Sri Krishnadevaraya, Qutb Shahis)',
    pyqDrill: 'Explore History & Culture -> 40 PYQs on Vijayanagara, Mughals & Bhakti-Sufi',
    masteryTip:
      'Focus on administrative vocabulary (Iqta, Amara-Nayaka, Mansabdari, Zabti), foreign travellers (Paes, Nuniz, Conti), and Bhakti saints’ regions/languages rather than minor war dates.',
  },
  {
    id: 'PLAN-D19-20',
    days: 'Days 19-20 (Dec 20-21)',
    phase: 'Phase 2: History & AP Culture',
    subject: 'History & Culture',
    title: 'European Companies, 1857 Revolt & 19th-Century Reform Movements (India & AP)',
    driveFiles:
      '01_NCERT_Books/History/NCERT_Cl08_Our_Pasts_III_Pt1/hess201.pdf, hess202.pdf, hess205.pdf, 00_APPSC_Notifications_And_PYQs/BLOOM_G2_History_Syllabus_PYQ_Tracker.pdf',
    paperbackRead:
      'Spectrum Modern India (Rajiv Ahir): Ch 3-5 (British Conquest, Nizam/Circars, 1857 Revolt), Ch 8-9 (Brahmo, Arya, Phule, Narayana Guru) + AP Renaissance (Veeresalingam, Gurajada)',
    pyqDrill: 'Explore History & Culture -> 40 PYQs on British Expansion, 1857 & Social Reforms',
    masteryTip:
      'Pair every social reform movement into a 3-part link: Founder + Year/Place + Journal/Key Act (e.g., Sati Abolition 1829, Widow Remarriage 1856, Hitakarini Samaj).',
  },
  {
    id: 'PLAN-D21-23',
    days: 'Days 21-23 (Dec 22-24)',
    phase: 'Phase 2: History & AP Culture',
    subject: 'History & AP Culture',
    title: 'Indian National Movement (1885-1947), Gandhian Phase & AP Freedom Struggle',
    driveFiles:
      '01_NCERT_Books/History/NCERT_Cl12_Themes_Indian_History_Pt3/lehs303.pdf, lehs304.pdf, 02_AP_History_Culture/III Sem History.pdf',
    paperbackRead:
      'Spectrum Modern India: Ch 10-25 (INC, Swadeshi, Home Rule, NCM, CDM, Quit India, INA/RIN, Partition) + Appendices (Governor-Generals) + AP Leaders (Alluri, Prakasam, Potti Sriramulu)',
    pyqDrill: 'Explore History & AP Culture -> 50 PYQs on Freedom Struggle, Gandhi & AP Movements',
    masteryTip:
      'Draw one 1905–1947 vertical spine and slot AP milestones (Vandemataram Rajahmundry 1907, Chirala-Perala, Palnadu, Rampa Rebellion 1922-24, Andhra State 1953) beside national events.',
  },

  // =========================================================================
  // PHASE 3: ECONOMY & GEOGRAPHY (Days 24–34 | Dec 25–Jan 4)
  // =========================================================================
  {
    id: 'PLAN-D24-25',
    days: 'Days 24-25 (Dec 25-26)',
    phase: 'Phase 3: Economy & Geography',
    subject: 'Economy',
    title: 'National Income Accounting, Growth vs Inclusive Development & NITI Aayog',
    driveFiles:
      '04_Economy_Surveys/NCERT_Cl12_Introductory_Macroeconomics/leec101.pdf, leec102.pdf, 04_Economy_Surveys/NCERT_Cl11_Indian_Economic_Development/keec1dd/keec101.pdf, keec102.pdf',
    paperbackRead:
      'Vivek Singh / Ramesh Singh Indian Economy: Ch 1-2 (GDP, GNP, GVA, Base Year, Five-Year Plans, NITI Aayog, Poverty Committees, Unemployment Types)',
    pyqDrill: 'Explore Group-I Paper-I Economy -> 35 PYQs on National Income, Planning & Poverty',
    masteryTip:
      'Memorize only the three GDP conversion bridges (Gross-Depreciation=Net; Domestic+NFIA=National; Factor Cost+Net Indirect Tax=Market Price) and every NI question becomes trivial math.',
  },
  {
    id: 'PLAN-D26-27',
    days: 'Days 26-27 (Dec 27-28)',
    phase: 'Phase 3: Economy & Geography',
    subject: 'Economy',
    title: 'Money, RBI Monetary Policy, Banking Reforms, Inflation & Fiscal Policy (FRBM/GST)',
    driveFiles:
      '04_Economy_Surveys/NCERT_Cl12_Introductory_Macroeconomics/leec103.pdf, leec105.pdf, leec106.pdf, 00_APPSC_Notifications_And_PYQs/BLOOM_G2_Economy_Syllabus_PYQ_Tracker.pdf',
    paperbackRead:
      'Vivek Singh / Ramesh Singh Indian Economy: Ch 3-6 & 8-9 (M0/M3, Repo/CRR/SLR/SDF/MPC, CPI vs WPI, Fiscal/Revenue/Primary Deficit, FRBM, GST, 15th/16th FC, BoP)',
    pyqDrill: 'Explore Economy -> 45 PYQs on RBI Tools, Inflation, Fiscal Deficits & Finance Commission',
    masteryTip:
      'Use the liquidity tap rule: raising Repo/CRR/SDF drains money to fight inflation; cutting them pumps liquidity to lift growth. Always check Primary Deficit = Fiscal Deficit minus Interest Payments.',
  },
  {
    id: 'PLAN-D28-30',
    days: 'Days 28-30 (Dec 29-31)',
    phase: 'Phase 3: Economy & Geography',
    subject: 'Economy',
    title: 'Indian Agriculture, Union Economic Survey & AP Budget 2026-27 / FRBM Synthesis',
    driveFiles:
      '04_Economy_Surveys/Union_Economic_Survey_Full.pdf, 04_Economy_Surveys/AP_Budget_26-27_Volume-VI.pdf, 04_Economy_Surveys/AP_Budget_26-27_SpeechEnglish.pdf, 04_Economy_Surveys/AP_FRBM_FRBM_BE_2026-27_BookFinal.pdf',
    paperbackRead:
      'Vivek Singh / Ramesh Singh: Ch 11-13 (MSP, CACP, PDS, Buffer Stocks, WTO Subsidies) + 2-page personal sheet from AP Budget Volume-VI & FRBM Book',
    pyqDrill: 'Explore Economy -> 45 PYQs on Agriculture, Union Survey & AP Budget/FRBM Indicators',
    masteryTip:
      'Do not read 400 budget pages—extract eight numbers from Volume-VI & FRBM: Total Outlay, Revenue Deficit % GSDP, Fiscal Deficit % GSDP, Debt/GSDP, GSDP growth, sector shares, and top 3 welfare/irrigation allocations.',
  },
  {
    id: 'PLAN-D31-32',
    days: 'Days 31-32 (Jan 1-2)',
    phase: 'Phase 3: Economy & Geography',
    subject: 'Geography',
    title: 'General & Physical Geography: Earth Motions, Plate Tectonics, Climate & Monsoon',
    driveFiles:
      '01_NCERT_Books/Geography/NCERT_Cl11_Fundamentals_Physical_Geo/kegy202.pdf, kegy204.pdf, kegy208.pdf, kegy209.pdf, 01_NCERT_Books/Geography/NCERT_Cl11_India_Physical_Environment/kegy101.pdf, kegy104.pdf',
    paperbackRead:
      'G.C. Leong Certificate Physical Geography: Ch 1-10 (Earth Crust, Landforms) & Ch 13-22 (World Climate Regions) + Oxford Student Atlas (World & India Physical)',
    pyqDrill: 'Explore Geography -> 40 PYQs on Solar System, Tectonics, Monsoon & Climate',
    masteryTip:
      'Never study Geography without an open Atlas: trace ITCZ shift, Jet Streams, El Nino/IOD, and Western/Eastern Ghats rainfall shadow visually so causes explain effects automatically.',
  },
  {
    id: 'PLAN-D33-34',
    days: 'Days 33-34 (Jan 3-4)',
    phase: 'Phase 3: Economy & Geography',
    subject: 'Geography',
    title: 'AP & Indian Drainage, Soils, Minerals, Census Demographics & 26 Districts',
    driveFiles:
      '01_NCERT_Books/Geography/NCERT_Cl11_India_Physical_Environment/kegy103.pdf, kegy105.pdf, kegy106.pdf, 01_NCERT_Books/Geography/NCERT_Cl12_India_People_And_Economy/legy201.pdf, legy205.pdf, legy207.pdf',
    paperbackRead:
      'Oxford Student Atlas: AP 26 Reorganized Districts, Godavari-Krishna-Pennar-Vamsadhara basins, Eastern Ghats peaks, Soils, Minerals, Ports & National Waterways',
    pyqDrill: 'Explore Group-I & II Geography -> 45 PYQs on AP Rivers, Soils, Minerals & Census 2011',
    masteryTip:
      'Sketch a north-to-south AP coast outline and place rivers (Vamsadhara, Nagavali, Godavari, Krishna, Pennar, Swarnamukhi), Kolleru & Pulicat lakes, Polavaram, and major ports from memory.',
  },

  // =========================================================================
  // PHASE 4: PRELIMS PAPER-II S&T, ENV & APTITUDE (Days 35–43 | Jan 5–13)
  // =========================================================================
  {
    id: 'PLAN-D35-36',
    days: 'Days 35-36 (Jan 5-6)',
    phase: 'Phase 4: Prelims Paper-II S&T, Env & Aptitude',
    subject: 'Disaster Management & Environment',
    title: 'Ecology, Biodiversity, Environmental Acts & NDMA Disaster Management / GIS',
    driveFiles:
      '09_Science_ISRO_NDMA/NDMA_National_Disaster_Management_Plan_2019.pdf, 01_NCERT_Books/Geography/NCERT_Cl11_India_Physical_Environment/kegy106.pdf',
    paperbackRead:
      'Shankar IAS Environment: Parts I-IV (Ecosystems, AP Protected Areas — Coringa, Nagarjunasagar-Srisailam, Rollapadu, Pulicat; Ramsar/COP/CBD/CITES; EPA 1986, WPA 1972, BDA 2002)',
    pyqDrill: 'Explore Disaster Management & Environment -> 45 PYQs on NDMA, Remote Sensing/GIS & Ecology',
    masteryTip:
      'Master Disaster Management via the Sendai 4-priority cycle (Understand Risk -> Governance -> Resilience -> Preparedness/Response) and link AP coastal cyclones/floods to NDMA/SDMA/NDRF statutory roles.',
  },
  {
    id: 'PLAN-D37-39',
    days: 'Days 37-39 (Jan 7-9)',
    phase: 'Phase 4: Prelims Paper-II S&T, Env & Aptitude',
    subject: 'Science & Technology',
    title: 'ISRO Space Missions, DRDO Defence, Energy, ICT/AI & Biotechnology',
    driveFiles:
      '00_APPSC_Notifications_And_PYQs/BLOOM_G2_ScienceTech_Syllabus_PYQ_Tracker.pdf, 06_IPO_Management/NCERT_Cl12_Computer_Science/lecs110.pdf, lecs111.pdf',
    paperbackRead:
      'Ravi P. Agrahari Science & Technology: Space (PSLV/GSLV/LVM3/SSLV, Chandrayaan-3, Aditya-L1, Gaganyaan, NavIC), Defence (IGMDP, BrahMos, Arihant), Biotech (CRISPR, mRNA), Nuclear 3-Stage & ICT/AI',
    pyqDrill: 'Explore Science & Technology -> 50 PYQs on Space, Defence, Biotech, Energy & ICT',
    masteryTip:
      'Compare ISRO rockets in one 4-column chart (Stages, Solid/Liquid/Cryogenic propellant, Orbit LEO vs GTO, Key Mission)—that single chart unlocks roughly a third of S&T questions.',
  },
  {
    id: 'PLAN-D40-41',
    days: 'Days 40-41 (Jan 10-11)',
    phase: 'Phase 4: Prelims Paper-II S&T, Env & Aptitude',
    subject: 'Mental Ability',
    title: 'Logical Reasoning, Coding, Blood Relations, Clocks/Calendars & Emotional Intelligence',
    driveFiles: '10_Mental_Ability_Ethics/RS Agarwal Book.pdf',
    paperbackRead:
      'R.S. Aggarwal Reasoning / Aptitude: Number & Letter Series, Coding-Decoding, Blood Relations, Venn Diagrams, Syllogisms, Clocks & Calendars + Group-I Paper-II Units 16-17 notes',
    pyqDrill: 'Explore Group-I Prelims Paper-II Mental Ability -> 45 PYQs under strict 1-min/Q timer',
    masteryTip:
      'For Emotional & Social Intelligence (Units 16-17), eliminate extreme, reactive, or ego-driven choices; pick calm, empathetic, rule-bound stakeholder solutions.',
  },
  {
    id: 'PLAN-D42-43',
    days: 'Days 42-43 (Jan 12-13)',
    phase: 'Phase 4: Prelims Paper-II S&T, Env & Aptitude',
    subject: 'Mental Ability',
    title: 'Quantitative Aptitude, Geometry/Mensuration, Summary Statistics & Data Interpretation',
    driveFiles:
      '10_Mental_Ability_Ethics/RS Agarwal Book.pdf, 10_Mental_Ability_Ethics/NCERT_Cl11_Mathematics/kemh113.pdf, 10_Mental_Ability_Ethics/NCERT_Cl11_Mathematics/kemh114.pdf',
    paperbackRead:
      'Self-made 2-page Quant Formula Sheet: Ratio, Percentage, SI/CI, Profit-Loss, Time-Work, Speed-Distance, Mensuration 2D/3D, Mean/Median/Mode/Variance & Probability',
    pyqDrill: 'Explore Mental Ability -> 50 PYQs on Data Interpretation, Statistics & Arithmetic (Timed)',
    masteryTip:
      'Memorize fraction-to-percentage shortcuts (1/2 through 1/16) and round values before dividing in Bar/Pie Data Interpretation so each DI question stays under 45 seconds.',
  },

  // =========================================================================
  // PHASE 5: CA, MISTAKE REVISIT & FULL MOCKS (Days 44–53 | Jan 14–24)
  // =========================================================================
  {
    id: 'PLAN-D44-45',
    days: 'Days 44-45 (Jan 14-15)',
    phase: 'Phase 5: CA, Mistake Revisit & Full Mocks',
    subject: 'Current Affairs',
    title: '12-Month Current Affairs Sweep: AP Schemes, Summits, Indices, Awards & Judgments',
    driveFiles:
      '04_Economy_Surveys/AP_Budget_26-27_Backward-Classes.pdf, 04_Economy_Surveys/AP_Budget_26-27_Gender-Budget.pdf, 04_Economy_Surveys/AP_Budget_26-27_Child-Budget.pdf, 00_APPSC_Notifications_And_PYQs/Group_I_07_2026.pdf',
    paperbackRead:
      'Monthly Current Affairs Compendium (Last 12 Months) + PIB/RBI 1-page-per-month concise notes (Summits, Padma/Nobel, Global Indices, SC Constitutional Benches, AP Schemes)',
    pyqDrill: 'Explore Current Affairs -> 60 PYQs to calibrate APPSC fact depth (dates, ranks & committees)',
    masteryTip:
      'Sort Current Affairs into 6 thematic buckets (AP State, National Schemes, International/Summits, Reports/Ranks, Awards/Sports, S&T/Defence) rather than reading month-by-month raw news.',
  },
  {
    id: 'PLAN-D46-47',
    days: 'Days 46-47 (Jan 16-17)',
    phase: 'Phase 5: CA, Mistake Revisit & Full Mocks',
    subject: 'Polity & Governance',
    title: 'Full-Length Mock Test #1 (Group-I Paper-I & Paper-II) + Deep Mistake Audit',
    driveFiles:
      '00_APPSC_Notifications_And_PYQs/GSMA (1).pdf, 03_Polity_Bare_Acts/Constitution_of_India_Official.pdf',
    paperbackRead:
      'Targeted revision only in Laxmikanth, Spectrum & Vivek Singh for exact weak topics exposed by Mock Test #1',
    pyqDrill: 'Run 120Q Paper-I + 120Q Paper-II Timed Mock -> Audit every wrong & guessed question in Mistakes',
    masteryTip:
      'Tag every Mock #1 error as Conceptual Gap, Trap Misread ("NOT/INCORRECT"), or Blind Guess—cutting wild guesses immediately saves 8–12 marks under -1/3 negative marking.',
  },
  {
    id: 'PLAN-D48-49',
    days: 'Days 48-49 (Jan 18-19)',
    phase: 'Phase 5: CA, Mistake Revisit & Full Mocks',
    subject: 'History & AP Culture',
    title: 'Mistake Deck Clearance, Repeated PYQs & Weak-Subject Booster (AP History & Economy)',
    driveFiles:
      '02_AP_History_Culture/AP History.pdf, 04_Economy_Surveys/AP_Budget_26-27_Volume-VI.pdf, 07_ASWO_Welfare_Acts/Indian Society Notes.pdf',
    paperbackRead:
      'Spectrum Appendices + B.S.L. Hanumantha Rao dynasty summary + AP Budget/FRBM 1-page numbers sheet',
    pyqDrill: 'Today & Revise -> Clear 100% Mistake Deck + Explore Repeated Only PYQs (History & Economy)',
    masteryTip:
      'Allocate 70% of these two days to your Mistakes & Bookmarked PYQs instead of re-reading comfortable chapters where your accuracy is already above 85%.',
  },
  {
    id: 'PLAN-D50-52',
    days: 'Days 50-52 (Jan 20-22)',
    phase: 'Phase 5: CA, Mistake Revisit & Full Mocks',
    subject: 'Current Affairs',
    title: 'Full-Length Mock Test #2 (OMR Pacing), Spaced-Revision Queue & Rapid Fact Sweep',
    driveFiles:
      '03_Polity_Bare_Acts/AP_Reorganisation_Act_2014.pdf, 09_Science_ISRO_NDMA/NDMA_National_Disaster_Management_Plan_2019.pdf, 04_Economy_Surveys/Union_Economic_Survey_Full.pdf',
    paperbackRead:
      'Rapid 1-page sheets only: Constitution Articles/Schedules, Spectrum Chronology, AP 26 Districts/Rivers, Quant Formulas & Last 6 Months CA',
    pyqDrill: 'Run Final Timed Mock #2 + Clear Due Revision Queue (7+ days) in Today & Revise',
    masteryTip:
      'Use a two-pass OMR strategy: Pass 1 (answer 55–65 certain questions in 50 mins), Pass 2 (solve 2-option eliminations calmly), and avoid low-probability blind guesses.',
  },
  {
    id: 'PLAN-D53',
    days: 'Day 53 (Jan 23-24 — Exam Eve & Group-I Prelims Day!)',
    phase: 'Phase 5: CA, Mistake Revisit & Full Mocks',
    subject: 'Current Affairs',
    title: 'Calm Final Micro-Notes Review (Jan 23) & Group-I Screening Test Day (Jan 24, 2027)',
    driveFiles:
      '00_APPSC_Notifications_And_PYQs/Group_I_07_2026.pdf (Exam hall checklist only — no heavy textbooks)',
    paperbackRead:
      'Light 90-minute skim of personal Micro-Notes & Formula Sheet on Jan 23 afternoon; stop all study by 6 PM for 7+ hours sleep',
    pyqDrill: 'Today & Revise -> 15-min Personal Micro-Notes Vault check only; execute Jan 24 Prelims & pivot to Group-II on Jan 25',
    masteryTip:
      'In the exam hall on Jan 24, accuracy beats attempt count under -1/3 marking—underline "NOT / ONLY / INCORRECT" on the question paper, stay calm in Paper-II DI, and protect your mental energy.',
  },
];
