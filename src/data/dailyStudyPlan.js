/**
 * APPSC 6-Exam Priority Order, Daily Live-With-It Routine, & Front-Loaded 53-Day Group-I Prelims Plan.
 * KEY PRINCIPLE: Complete 100% first-pass syllabus by Day 36 (Jan 6, 2027) prioritized by PYQ yield,
 * followed by Pass-2 Revision + SRS Box Clearout (Days 37-45), 2 Full Timed Mocks (Days 46-49),
 * and a strict 4-day Calm Buffer (Days 50-53 -> Jan 20-24) with ZERO new topics before Jan 24.
 */

export const EXAM_PRIORITY_ORDER = [
  {
    priority: 1,
    examId: 'group1',
    title: 'APPSC Group-I Services (Screening Test)',
    targetDateLabel: 'Screening Test: 24 Jan 2027 (Front-Loaded Plan: Syllabus Done by Jan 6!)',
    overlapStrategy:
      'Focus 100% right now on Paper-I (120M) + Paper-II (120M). Mastering Group-I automatically covers ~85% of Group-II Prelims and the entire 10-unit Common GSMA Paper-I across all later exams.',
    nextActionTab: 'paths',
  },
  {
    priority: 2,
    examId: 'group2',
    title: 'APPSC Group-II Services (Screening & Mains)',
    targetDateLabel: 'Screening Test: 21 Feb 2027 (+28 Days After Group-I Prelims)',
    overlapStrategy:
      'History, Geography, Mental Ability & CA (120/150M) carry over verbatim from Group-I. Use the clean 28-day window (Jan 25 – Feb 21) exclusively for Indian Society (30M) + Group-II Mains AP Economy/Polity/S&T.',
    nextActionTab: 'syllabus_hub',
  },
  {
    priority: 3,
    examId: 'aee_electrical',
    title: 'AEE (Electrical) in A.P. R&B Dept (CBRT 450M)',
    targetDateLabel: 'Post-Prelims Priority #3 (GSMA 150M + Core Electrical 300M)',
    overlapStrategy:
      'Paper-I (GSMA 150M) is already banked from Group-I/II. Pivot technical hours to 05_AEE_Electrical (K-Notes + Circuits, Machines, Power Systems, Measurements, Control, Power Electronics + 566 AEE PYQs).',
    nextActionTab: 'explorer',
  },
  {
    priority: 4,
    examId: 'ipo',
    title: 'Industrial Promotion Officers (IPO, CBRT 300M)',
    targetDateLabel: 'Post-Prelims Priority #4 (GSMA 150M + Applied Engg/Mgmt 150M)',
    overlapStrategy:
      'Reuse GSMA Paper-I (150M). Cover Paper-II via 06_IPO_Management (NCERT Physics, Chem, Business Studies, CS) + O.P. Khanna Industrial Engg & MSME Acts + 384 IPO PYQs.',
    nextActionTab: 'syllabus_hub',
  },
  {
    priority: 5,
    examId: 'aswo_bc_welfare',
    title: 'ASWO / ATWO / BC Welfare Officer (CBRT 450M)',
    targetDateLabel: 'Post-Prelims Priority #5 (GSMA 150M + AP History/Welfare 150M + Polity 150M)',
    overlapStrategy:
      'Ultra-high overlap with Group-I & II: GSMA, AP Social History, and Indian Constitution carry over directly. Add 07_ASWO_Welfare_Acts (Indian Society Notes, SC/ST PoA Act 1989, RPwD Act 2016).',
    nextActionTab: 'explorer',
  },
  {
    priority: 6,
    examId: 'eo_grade3',
    title: 'Executive Officer Grade-III (Endowments, CBRT 300M)',
    targetDateLabel: 'Post-Prelims Priority #6 (GSMA 150M + Hindu Philosophy/Act 30 150M)',
    overlapStrategy:
      'Common GSMA Paper-I is ready. Finish Paper-II with 08_EO_Endowments_Act30/AP_Endowments_Act_30_1987.pdf + Swami Harshananda paperbacks + 645 EO Philosophy PYQs.',
    nextActionTab: 'basics',
  },
];

export const DAILY_LIVING_ROUTINE = {
  title: 'How to Live With This Plan Daily (Without Falling Behind)',
  blocks: [
    'Morning High-Yield Slot (90–120 mins): Read ONLY today’s Drive PDF + Paperback chapter focus. Stop reading on timer — never chase perfection on Pass 1.',
    'Mid-Day / After-Work Active Drill (45–60 mins): Open PYQ Practice -> filter by today’s Subject -> solve 30–40 PYQs (Hide Answers / Self-Test ON) and add 1-line Micro-Notes for missed facts.',
    'Evening Spaced Repetition Loop (30–45 mins — Non-Negotiable): Open Today & Revise -> clear ALL Due Recall items using Active Recall (Hide Options) and rate Again (1d) / Hard (3d) / Good (7d) / Mastered (15d) + review 1 Mindmap.',
    'Catch-Up Safety Rule: If you miss a day, NEVER stay up late cramming textbooks—skip textbook paragraphs for that day, solve that day’s 35 high-yield PYQs + explanations + Mindmap, and move forward on schedule.',
  ],
};

export const DAY_BY_DAY_BLOCKS = [
  // =========================================================================
  // PHASE 1: FOUNDATIONS & HIGH-YIELD POLITY (Days 1–8 | Dec 2–9) — 144 G1 PYQs
  // =========================================================================
  {
    id: 'PLAN-D01-02',
    days: 'Days 1-2 (Dec 2-3)',
    phase: 'Phase 1: Foundation & Polity',
    subject: 'Polity & Governance',
    title: 'Step 0 Basics + Historical Acts (1773-1947), Preamble & Salient Features',
    driveFiles:
      '03_Polity_Bare_Acts/Constitution_of_India_Official.pdf, 01_NCERT_Books/Polity/NCERT_Cl11_Indian_Constitution_at_Work/keps201.pdf',
    paperbackRead:
      'M. Laxmikanth Indian Polity: Ch 1-4 (Historical Acts 1773-1947, Making, Salient Features, Preamble) & Ch 5-6 (Union/Territory & Citizenship)',
    pyqDrill: 'Group-I Polity -> Solve 35 PYQs (Historical Background, Preamble & Schedules) -> rate 1d/3d/7d recall',
    masteryTip:
      'Link each Charter/Act (1773, 1833, 1858, 1909, 1919, 1935) to just 2 landmark shifts; lock Preamble word order & 12 Schedules.',
  },
  {
    id: 'PLAN-D03-04',
    days: 'Days 3-4 (Dec 4-5)',
    phase: 'Phase 1: Foundation & Polity',
    subject: 'Polity & Governance',
    title: 'Fundamental Rights (Arts 12-35), DPSP (Arts 36-51), Duties & Amendments',
    driveFiles:
      '03_Polity_Bare_Acts/Constitution_of_India_Official.pdf, 01_NCERT_Books/Polity/NCERT_Cl11_Indian_Constitution_at_Work/keps202.pdf, keps209.pdf',
    paperbackRead:
      'M. Laxmikanth: Ch 7 (FRs & 5 Writs), Ch 8 (DPSP), Ch 9 (FD), Ch 10-11 (Amendment Procedure & Basic Structure)',
    pyqDrill: 'Polity & Governance -> 45 PYQs on Articles 14-32, DPSP & 42nd/44th/86th Amendments',
    masteryTip:
      'Pair every added DPSP/Duty directly to its Amendment number (42nd/44th/86th/97th); check Polity Diff Matrix Mindmap before sleeping.',
  },
  {
    id: 'PLAN-D05-06',
    days: 'Days 5-6 (Dec 6-7)',
    phase: 'Phase 1: Foundation & Polity',
    subject: 'Polity & Governance',
    title: 'Union & State Executive, Parliament, Legislature, Judiciary & Federalism',
    driveFiles:
      '03_Polity_Bare_Acts/Constitution_of_India_Official.pdf, 01_NCERT_Books/Polity/NCERT_Cl11_Indian_Constitution_at_Work/keps204.pdf, keps205.pdf, keps206.pdf',
    paperbackRead:
      'M. Laxmikanth: Ch 12-16 (Federal & Emergency 352/356/360), Ch 17-24 (President, PM, Parliament), Ch 26/30-35 (Governor, State Legislature, SC/HC)',
    pyqDrill: 'Group-I Paper-I Polity -> 45 PYQs on Parliament, Money Bill, Governor & SC/HC Writs',
    masteryTip:
      'Study President vs Governor and Parliament vs State Legislature purely as a 2-column difference sheet (Veto, Pardons, Money Bill, Ordinances).',
  },
  {
    id: 'PLAN-D07-08',
    days: 'Days 7-8 (Dec 8-9)',
    phase: 'Phase 1: Foundation & Polity',
    subject: 'Polity & Governance',
    title: 'Panchayati Raj (73rd/74th), Constitutional Bodies, RTI & AP Reorg Act 2014',
    driveFiles:
      '03_Polity_Bare_Acts/AP_Reorganisation_Act_2014.pdf, 03_Polity_Bare_Acts/RTI_Act_2005_Official.pdf, 01_NCERT_Books/Polity/NCERT_Cl11_Indian_Constitution_at_Work/keps208.pdf',
    paperbackRead:
      'M. Laxmikanth: Ch 38-39 (PRI Mandatory vs Voluntary), Ch 42-55 (ECI, CAG, UPSC, FC, NCSC/NCST, NHRC, CVC, Lokpal) + AP Reorg Secs 46-56, 93-94 & Sch 9-13',
    pyqDrill: 'Polity & Governance -> 45 PYQs on 73rd/74th, Constitutional Bodies, RTI & AP Bifurcation',
    masteryTip:
      'Use one 4-column table for all Bodies (Constitutional vs Statutory, Appointer, Tenure, Removal) + Evening 30m Spaced Repetition Box Clear.',
  },

  // =========================================================================
  // PHASE 2: HIGH-YIELD HISTORY & AP CULTURE (Days 9–18 | Dec 10–19) — 176 G1 PYQs
  // =========================================================================
  {
    id: 'PLAN-D09-10',
    days: 'Days 9-10 (Dec 10-11)',
    phase: 'Phase 2: History & AP Culture',
    subject: 'History & Culture',
    title: 'Ancient India: IVC, Vedic, Buddhism, Jainism, Mauryas & Guptas',
    driveFiles:
      '01_NCERT_Books/History/Ancient Indian History by Romila Thapar.pdf, 01_NCERT_Books/History/NCERT_Cl12_Themes_Indian_History_Pt1/lehs101.pdf, lehs104.pdf, 02_AP_History_Culture/AP History.pdf',
    paperbackRead:
      'R.S. Sharma Ancient India / Selective Revision Notes: Ch 6-24 (IVC Sites, Buddhist/Jain Councils, Ashokan Edicts, Gupta Art & Literature)',
    pyqDrill: 'Group-I History & Culture -> 45 PYQs (Ancient Sites, Councils, Stupas & Terms)',
    masteryTip:
      'Skip minor king lineages; memorize 4 high-yield grids: IVC Sites-Rivers, 4 Buddhist Councils, Ashokan Inscriptions, Gupta scholars.',
  },
  {
    id: 'PLAN-D11-13',
    days: 'Days 11-13 (Dec 12-14)',
    phase: 'Phase 2: History & AP Culture',
    subject: 'History & AP Culture',
    title: 'AP Dynasties & Culture: Satavahanas, Ikshvakus, E. Chalukyas & Kakatiyas',
    driveFiles:
      '02_AP_History_Culture/AP History.pdf, 02_AP_History_Culture/History Sem I.pdf, 02_AP_History_Culture/II Sem History.pdf',
    paperbackRead:
      'B.S.L. Hanumantha Rao / Telugu Akademi AP History: Ch 1-7 (Satavahanas, Ikshvakus, Vishnukundins, E. Chalukyas, Kakatiyas & Reddi Kingdoms)',
    pyqDrill: 'History & AP Culture -> 50 PYQs on Satavahana inscriptions, Nagarjunakonda & Kakatiya trade/temples',
    masteryTip:
      'Use 3-Hook Dynasty Cards (Capital + Key Inscription/Title + Signature Monument/Literature) from the AP History Mindmap.',
  },
  {
    id: 'PLAN-D14-15',
    days: 'Days 14-15 (Dec 15-16)',
    phase: 'Phase 2: History & AP Culture',
    subject: 'History & Culture',
    title: 'Delhi Sultanate, Vijayanagara, Qutb Shahis, Mughals & Bhakti-Sufi',
    driveFiles:
      '01_NCERT_Books/History/NCERT_Cl07_Our_Pasts_II/gess101.pdf..gess108.pdf, 01_NCERT_Books/History/NCERT_Cl12_Themes_Indian_History_Pt2/lehs201.pdf..lehs204.pdf, 02_AP_History_Culture/II Sem History.pdf',
    paperbackRead:
      'Satish Chandra Medieval Ch 6-15 + B.S.L. Hanumantha Rao Ch 8-10 (Sri Krishnadevaraya, Nayankara, Foreign Travellers, Bhakti-Sufi)',
    pyqDrill: 'History & Culture -> 45 PYQs on Admin terms (Iqta/Mansabdari/Amara-Nayaka) & Vijayanagara',
    masteryTip:
      'Questions cluster around administrative terms, Ashtadiggajas, travellers (Paes, Nuniz, Conti), and Bhakti poets—keep a 1-page terms table.',
  },
  {
    id: 'PLAN-D16-18',
    days: 'Days 16-18 (Dec 17-19)',
    phase: 'Phase 2: History & AP Culture',
    subject: 'History & AP Culture',
    title: 'Modern India (1857-1947), Social Reforms & Modern Andhra Freedom Movement',
    driveFiles:
      '02_AP_History_Culture/History_of_Modern_Andhra_P_Raghunadha_Rao.pdf, 01_NCERT_Books/History/NCERT_Cl08_Our_Pasts_III_Pt1/hess205.pdf, 01_NCERT_Books/History/NCERT_Cl12_Themes_Indian_History_Pt3/lehs303.pdf, lehs304.pdf',
    paperbackRead:
      'Spectrum Modern India Ch 5, 8-25 + Appendices (Governor-Generals, Reformers, 1905-1947) + P. Raghunadha Rao (Veeresalingam, Rampa, Prakasam, Sri Bagh, Andhra State 1953)',
    pyqDrill: 'History & AP Culture -> 60 PYQs on Freedom Movement, INC Sessions, Reform Acts & AP Leaders',
    masteryTip:
      'Trace the vertical 1905-1947 Freedom+AP Mindmap spine daily for 3 evenings until every year slots automatically.',
  },

  // =========================================================================
  // PHASE 3: HIGH-YIELD ECONOMY & GEOGRAPHY (Days 19–27 | Dec 20–28) — 195 G1 PYQs
  // =========================================================================
  {
    id: 'PLAN-D19-20',
    days: 'Days 19-20 (Dec 20-21)',
    phase: 'Phase 3: Economy & Geography',
    subject: 'Economy',
    title: 'National Income (GDP/GVA), Growth/Inclusion, Planning, NITI & Poverty',
    driveFiles:
      '04_Economy_Surveys/NCERT_Cl12_Introductory_Macroeconomics/leec101.pdf, leec102.pdf, 04_Economy_Surveys/NCERT_Cl11_Indian_Economic_Development/keec1dd/keec101.pdf, keec102.pdf',
    paperbackRead:
      'Vivek Singh / Ramesh Singh Ch 1-2 (3 GDP Bridges, Base Year, 5-Year Plans, NITI Aayog, Tendulkar/Rangarajan, Multidimensional Poverty)',
    pyqDrill: 'Group-I Economy -> 45 PYQs on NI Accounting, Planning & Poverty/Unemployment indices',
    masteryTip:
      'Memorize only the 3 GDP bridges in the Economy Mindmap; skip outdated statistics inside static textbooks.',
  },
  {
    id: 'PLAN-D21-22',
    days: 'Days 21-22 (Dec 22-23)',
    phase: 'Phase 3: Economy & Geography',
    subject: 'Economy',
    title: 'RBI Monetary Policy, Inflation, Fiscal Policy, FRBM, GST, 16th FC & BoP',
    driveFiles:
      '04_Economy_Surveys/NCERT_Cl12_Introductory_Macroeconomics/leec103.pdf, leec105.pdf, leec106.pdf, 00_APPSC_Notifications_And_PYQs/BLOOM_G2_Economy_Syllabus_PYQ_Tracker.pdf',
    paperbackRead:
      'Vivek Singh / Ramesh Singh Ch 3-6 & 8-9 (M0/M3, Repo/SDF/CRR/MPC, CPI/WPI, Revenue/Fiscal/Primary Deficit, FRBM, GST, 15th/16th FC)',
    pyqDrill: 'Economy -> 55 PYQs on RBI Tools, Deficits, Finance Commission & BoP',
    masteryTip:
      'Apply the RBI Liquidity Tap rule + Primary Deficit = Fiscal Deficit - Interest Payments; verify in Evening Recall Box.',
  },
  {
    id: 'PLAN-D23-24',
    days: 'Days 23-24 (Dec 24-25)',
    phase: 'Phase 3: Economy & Geography',
    subject: 'Economy',
    title: 'Union Survey, AP Socio-Economic Survey 2024-25 & AP Budget 2026-27 Numbers',
    driveFiles:
      '04_Economy_Surveys/AP_Socio_Economic_Survey_2024_25.pdf, 04_Economy_Surveys/AP_Budget_26-27_Volume-VI.pdf, 04_Economy_Surveys/AP_FRBM_FRBM_BE_2026-27_BookFinal.pdf, 04_Economy_Surveys/Union_Economic_Survey_Full.pdf',
    paperbackRead:
      'Vivek Singh Ch 11-13 (MSP/CACP/PDS/WTO) + Extract ONLY 1 single summary page from AP Survey 2024-25 & Budget Vol-VI/FRBM',
    pyqDrill: 'Economy -> 50 PYQs on Agri/Schemes, Union Survey & AP Fiscal/GSDP Metrics',
    masteryTip:
      'Never read all 400 budget pages—record 8 headline numbers (GSDP growth, Sector shares, Total Outlay, Fiscal/Rev Deficit % GSDP, Debt/GSDP, Key Welfare Outlays).',
  },
  {
    id: 'PLAN-D25-27',
    days: 'Days 25-27 (Dec 26-28)',
    phase: 'Phase 3: Economy & Geography',
    subject: 'Geography',
    title: 'Physical Geography, Indian Monsoon & AP 26 Districts / Rivers / Minerals',
    driveFiles:
      '01_NCERT_Books/Geography/NCERT_Cl11_Fundamentals_Physical_Geo/kegy202.pdf, kegy208.pdf, 01_NCERT_Books/Geography/NCERT_Cl11_India_Physical_Environment/kegy103.pdf, kegy104.pdf, 01_NCERT_Books/Geography/NCERT_Cl12_India_People_And_Economy/legy205.pdf',
    paperbackRead:
      'G.C. Leong selective Landforms/Climate + Oxford Student Atlas (AP 26 districts, Godavari-Krishna-Pennar-Vamsadhara, Cuddapah minerals, Ports, Census 2011)',
    pyqDrill: 'Group-I & II Geography -> 55 PYQs on Monsoon, Rivers, Soils, Minerals & Census',
    masteryTip:
      'Use the AP North-to-South Visual Corridor Map in Mindmaps daily until every river, lake, port & mineral belt is effortless.',
  },

  // =========================================================================
  // PHASE 4: PRELIMS PAPER-II HIGH-SCORING CORE (Days 28–36 | Dec 29–Jan 6) — 458 G1 PYQs!
  // =========================================================================
  {
    id: 'PLAN-D28-29',
    days: 'Days 28-29 (Dec 29-30)',
    phase: 'Phase 4: Paper-II S&T, Env & Aptitude',
    subject: 'Disaster Management & Environment',
    title: 'Ecology, Protected Areas, Env Acts & NDMA / Sendai Disaster Management',
    driveFiles:
      '09_Science_ISRO_NDMA/NDMA_National_Disaster_Management_Plan_2019.pdf, 09_Science_ISRO_NDMA/NCERT_Cl12_Biology_Biotech_Ecology/lebo111.pdf..lebo113.pdf, 01_NCERT_Books/Geography/NCERT_Cl11_India_Physical_Environment/kegy106.pdf',
    paperbackRead:
      'Shankar IAS Environment Parts I-IV (AP sanctuaries: Coringa, Nagarjunasagar-Srisailam, Rollapadu, Pulicat; COP/Ramsar/CBD; EPA 1986, WPA 1972)',
    pyqDrill: 'Disaster Management & Environment -> 55 PYQs on NDMA/SDMA, Sendai, GIS & Ecology',
    masteryTip:
      'Pair coastal AP cyclones/floods directly with NDMA/SDMA/NDRF statutory duties + Sendai 4 Priorities.',
  },
  {
    id: 'PLAN-D30-31',
    days: 'Days 30-31 (Dec 31-Jan 1)',
    phase: 'Phase 4: Paper-II S&T, Env & Aptitude',
    subject: 'Science & Technology',
    title: 'ISRO Launchers/Missions, DRDO Defence, Biotech, Nuclear Energy & ICT/AI',
    driveFiles:
      '09_Science_ISRO_NDMA/NCERT_Cl12_Biology_Biotech_Ecology/lebo109.pdf, lebo110.pdf, 01_NCERT_Books/Science_IPO/NCERT_Cl10_Science/jesc101.pdf..jesc113.pdf, 06_IPO_Management/NCERT_Cl12_Computer_Science/lecs110.pdf',
    paperbackRead:
      'Ravi P. Agrahari Science & Tech (PSLV/GSLV/LVM3/SSLV, Aditya-L1, Gaganyaan, IGMDP/BrahMos, CRISPR/mRNA, Nuclear 3-Stage, Quantum/AI)',
    pyqDrill: 'Group-I Science & Technology -> 65 PYQs across Space, Defence, Biotech & ICT',
    masteryTip:
      'Reproduce the ISRO Launchers & Biotech chart from the Paper-II Mindmap; optional 3-min clip from @isroofficial5866 ONLY if a launcher orbit feels unclear.',
  },
  {
    id: 'PLAN-D32-34',
    days: 'Days 32-34 (Jan 2-4)',
    phase: 'Phase 4: Paper-II S&T, Env & Aptitude',
    subject: 'Mental Ability',
    title: 'Reasoning, Quant Shortcuts, Statistics (Mean/SD) & Data Interpretation (110 PYQs)',
    driveFiles:
      '10_Mental_Ability_Ethics/RS Agarwal Book.pdf, 10_Mental_Ability_Ethics/NCERT_Cl11_Mathematics/kemh113.pdf, 10_Mental_Ability_Ethics/NCERT_Cl11_Mathematics/kemh114.pdf',
    paperbackRead:
      'Build 2-page Formula Sheet + drill: Coding, Blood Relations, Syllogism, Ratio/%, SI/CI, Time-Work-Distance, Mensuration, Permutations, Stats & DI',
    pyqDrill: 'Group-I Mental Ability -> 75 PYQs under strict 1-min/Q timer',
    masteryTip:
      'Paper-II Aptitude is deterministic marks: drill Fraction-to-% shortcuts (1/2..1/16) & rounding DI bars before dividing.',
  },
  {
    id: 'PLAN-D35-36',
    days: 'Days 35-36 (Jan 5-6) — PASS-1 100% DONE!',
    phase: 'Phase 4: Paper-II S&T, Env & Aptitude',
    subject: 'Current Affairs',
    title: '12-Month Current Affairs Sweep (6 Thematic Buckets) -> First Syllabus Pass Complete!',
    driveFiles:
      '04_Economy_Surveys/AP_Socio_Economic_Survey_2024_25.pdf, 04_Economy_Surveys/AP_Budget_26-27_Backward-Classes.pdf, 04_Economy_Surveys/AP_Budget_26-27_Gender-Budget.pdf, 00_APPSC_Notifications_And_PYQs/Group_I_07_2026.pdf',
    paperbackRead:
      'Monthly CA Compendium (Last 12 Months) sorted into 6 buckets: AP Schemes, National Policies, Summits, Indices/Ranks, Awards, Supreme Court Judgments',
    pyqDrill: 'Group-I Current Affairs -> 80 PYQs to calibrate APPSC fact depth (dates, ranks & signatories)',
    masteryTip:
      'MILESTONE DAY (18 DAYS BEFORE EXAM): Zero textbook reading starts after tonight—Days 37-49 belong strictly to Active Recall, Spaced Repetition & Full Mocks.',
  },

  // =========================================================================
  // PHASE 5: PASS-2 SPACED REVISION, MOCKS & 4-DAY CALM BUFFER (Days 37–53 | Jan 7–24)
  // =========================================================================
  {
    id: 'PLAN-D37-39',
    days: 'Days 37-39 (Jan 7-9)',
    phase: 'Phase 5: Pass-2 Revision & Buffer',
    subject: 'Polity & Governance',
    title: 'Pass-2 Speed Cycle #1: Polity + History & AP Culture (Repeated PYQs + Mindmaps)',
    driveFiles:
      '03_Polity_Bare_Acts/Constitution_of_India_Official.pdf, 03_Polity_Bare_Acts/AP_Reorganisation_Act_2014.pdf, 02_AP_History_Culture/History_of_Modern_Andhra_P_Raghunadha_Rao.pdf',
    paperbackRead:
      'NO long chapters — revise personal 1-line Micro-Notes, Mindmaps 1 & 2, Laxmikanth tables & Spectrum Appendices only',
    pyqDrill: 'Today & Revise -> Clear 100% Polity + History Due Recall Queue (1d/3d/7d) + Repeated Only filter',
    masteryTip:
      'Flip on Hide Options (Active Recall Mode) in Today & Revise so your brain produces Articles, Amendments & AP Dynasty Capitals before seeing choices.',
  },
  {
    id: 'PLAN-D40-42',
    days: 'Days 40-42 (Jan 10-12)',
    phase: 'Phase 5: Pass-2 Revision & Buffer',
    subject: 'Economy',
    title: 'Pass-2 Speed Cycle #2: Economy, AP Geo, Env/NDMA & Science/ISRO Mindmaps',
    driveFiles:
      '04_Economy_Surveys/AP_Budget_26-27_Volume-VI.pdf, 04_Economy_Surveys/AP_Socio_Economic_Survey_2024_25.pdf, 09_Science_ISRO_NDMA/NDMA_National_Disaster_Management_Plan_2019.pdf',
    paperbackRead:
      'Skim personal AP Budget 8-number card, Economy GDP/Deficit Mindmap, AP North-South Corridor Map & ISRO/Sendai sheets only',
    pyqDrill: 'Clear all Economy, Geo & S&T Due Recall cards + 15Q Timed Mocks on weakest subjects',
    masteryTip:
      'Spend 75% of time on items marked Again (1d) / Hard (3d) and <65% accuracy subjects shown on Progress.',
  },
  {
    id: 'PLAN-D43-45',
    days: 'Days 43-45 (Jan 13-15)',
    phase: 'Phase 5: Pass-2 Revision & Buffer',
    subject: 'Mental Ability',
    title: 'Pass-2 Speed Cycle #3: Mental Ability DI Speed + 12-Month Current Affairs Final Lock',
    driveFiles:
      '10_Mental_Ability_Ethics/RS Agarwal Book.pdf, 00_APPSC_Notifications_And_PYQs/GSMA (1).pdf',
    paperbackRead:
      'Drill 2-page Quant Formula Sheet + 6-bucket Current Affairs rapid flash-notes',
    pyqDrill: '3x 15Q Timed Mini-Mocks back-to-back in Paper-II Mental Ability & CA under strict speed',
    masteryTip:
      'Goal by Jan 15 night: Your entire Box-1 (Wrong Answers / Again 1d) queue reaches ZERO.',
  },
  {
    id: 'PLAN-D46-47',
    days: 'Days 46-47 (Jan 16-17)',
    phase: 'Phase 5: Pass-2 Revision & Buffer',
    subject: 'Polity & Governance',
    title: 'Full-Length Mock Simulation #1 (Paper-I & Paper-II) + -1/3 Error Tagging',
    driveFiles:
      '00_APPSC_Notifications_And_PYQs/Group_I_07_2026.pdf, 03_Polity_Bare_Acts/Constitution_of_India_Official.pdf',
    paperbackRead:
      'Targeted surgical check ONLY for exact topics missed inside Mock #1',
    pyqDrill: 'Run Paper-I + Paper-II Timed Mocks -> Categorize mistakes as Conceptual Gap vs Trap Misread vs Blind Guess',
    masteryTip:
      'Follow the -1/3 Eliminator Mindmap strictly: never bubble random 1-in-4 guesses; attempt every genuine 50/50 split.',
  },
  {
    id: 'PLAN-D48-49',
    days: 'Days 48-49 (Jan 18-19)',
    phase: 'Phase 5: Pass-2 Revision & Buffer',
    subject: 'Current Affairs',
    title: 'Full-Length Mock Simulation #2 (Final Dress Rehearsal) + Mistake Clearance',
    driveFiles:
      '00_APPSC_Notifications_And_PYQs/GSMA (1).pdf, 04_Economy_Surveys/Union_Economic_Survey_Full.pdf',
    paperbackRead:
      'Micro-Notes Vault + Mindmaps 1–6 only',
    pyqDrill: 'Final Timed Mock #2 -> Clear remaining Again/Hard cards by Jan 19 evening',
    masteryTip:
      'Practice Pass 1 (50 mins certain) + Pass 2 (40 mins 50/50) OMR bubbling discipline until automatic.',
  },
  {
    id: 'PLAN-D50-53',
    days: 'Days 50-53 (Jan 20-24 — 4-Day Calm Buffer & Exam Day)',
    phase: 'Phase 5: Pass-2 Revision & Buffer',
    subject: 'Current Affairs',
    title: 'Buffer Safety Cushion (Jan 20-22), Rest & Micro-Notes Only (Jan 23) -> Group-I Jan 24!',
    driveFiles:
      'No heavy PDFs — Mindmaps & Personal Micro-Notes only (Plus Group_I_07_2026.pdf exam hall checklist)',
    paperbackRead:
      'Jan 20-22: 90 mins/day light Mindmap + Micro-Note glance (+ buffer for any unexpected work delay). Jan 23: Close books by 6 PM, 7.5 hrs sleep. Jan 24: Execute calmly!',
    pyqDrill: 'Optional 15-min Recall Deck scan only — protect confidence and mental sharpness for Jan 24, then start Group-II on Jan 25',
    masteryTip:
      'Because Pass-1 finished on Jan 6 and Pass-2 + Mocks finished on Jan 19, you enter Jan 24 rested, sharp, and 3x more accurate than last-day crammers.',
  },
];
