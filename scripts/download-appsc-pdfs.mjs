import fs from 'node:fs';
import path from 'node:path';
import https from 'node:https';
import { downloadPdf } from './pdf-utils.mjs';

const TARGETS = [
  // Group I Prelims & Mains (2011 - 2025)
  { cat: 'group1', name: 'g1_2011_mains_p1_essay.pdf', url: 'https://psc.ap.gov.in/Documents/NotificationDocuments/NotificationNo%2015-2011%20and%2018-2011_Paper%20I-General%20Essay-SAE-102-2016.pdf' },
  { cat: 'group1', name: 'g1_2011_mains_p2_hist_const.pdf', url: 'https://psc.ap.gov.in/Documents/NotificationDocuments/NotificationNo%2015-2011%20and%2018-2011_PAPER%20II-History%20and%20Indian%20Constitution-%20SAE%20-%20103%20-%202016.pdf' },
  { cat: 'group1', name: 'g1_2011_mains_p3_economy.pdf', url: 'https://psc.ap.gov.in/Documents/NotificationDocuments/NotificationNo%2015-2011%20and%2018-2011_PAPER%20III-Indian%20Economy%20and%20AP%20Economy-%20SAE%20-%20104%20-%202016.pdf' },
  { cat: 'group1', name: 'g1_2011_mains_p4_st.pdf', url: 'https://psc.ap.gov.in/Documents/NotificationDocuments/NotificationNo%2015-2011%20and%2018-2011_PAPER%20IV-Science%20and%20Technology-%20SAE%20-%20105%20-%202016.pdf' },
  { cat: 'group1', name: 'g1_2011_mains_p5_di.pdf', url: 'https://psc.ap.gov.in/Documents/NotificationDocuments/NotificationNo%2015-2011%20and%2018-2011_PAPER%20V-Data%20Appreciation%20and%20Interpretation-%20SAE-106-2016.pdf' },
  { cat: 'group1', name: 'g1_2016_prelims_gsma.pdf', url: 'https://psc.ap.gov.in/Documents/NotificationDocuments/Group-I%20Services%20Screening%20Test%20Not.no.%2036-2016.pdf' },
  { cat: 'group1', name: 'g1_2016_mains_p1_essay.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/SAE-102%20(General%20Essay).pdf' },
  { cat: 'group1', name: 'g1_2016_mains_p2.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/SAE-103.pdf' },
  { cat: 'group1', name: 'g1_2016_mains_p3.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/SAE-104.pdf' },
  { cat: 'group1', name: 'g1_2016_mains_p4.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/SAE-105.pdf' },
  { cat: 'group1', name: 'g1_2016_mains_p5.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/SAE-106.pdf' },
  { cat: 'group1', name: 'g1_2018_prelims_p1_final.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/Group-I/GR1_Paper1_FinalKey.pdf' },
  { cat: 'group1', name: 'g1_2018_prelims_p2_final.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/Group-I/PaperII_Finalkey.pdf' },
  { cat: 'group1', name: 'g1_2018_mains_p1_essay.pdf', url: 'https://psc.ap.gov.in/Documents/GroupI/QuestionPapers/General%20%20Essay.pdf' },
  { cat: 'group1', name: 'g1_2018_mains_p2_hist_geo.pdf', url: 'https://psc.ap.gov.in/Documents/GroupI/QuestionPapers/History_Culture_%20Gepgraphy%20of%20India%20_%20AP.pdf' },
  { cat: 'group1', name: 'g1_2018_mains_p3_polity_ethics.pdf', url: 'https://psc.ap.gov.in/Documents/GroupI/QuestionPapers/PolityConstitutionGovernanceLawEthics.pdf' },
  { cat: 'group1', name: 'g1_2018_mains_p4_economy.pdf', url: 'https://psc.ap.gov.in/Documents/GroupI/QuestionPapers/Economy_Development%20of%20India%20_AP.pdf' },
  { cat: 'group1', name: 'g1_2018_mains_p5_st_env.pdf', url: 'https://psc.ap.gov.in/Documents/GroupI/QuestionPapers/Science_Technology_Environmental%20Issues.pdf' },
  { cat: 'group1', name: 'g1_2022_prelims_p1_final.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/28_2022/FinalKeys/GS-1G-100%20GROUP-I%20PAPER-I%20FINAL%20KEY.pdf' },
  { cat: 'group1', name: 'g1_2022_prelims_p2_final.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/28_2022/FinalKeys/GS-1G-101%20GROUP-I%20PAPER-II%20FINAL%20KEY.pdf' },
  { cat: 'group1', name: 'g1_2022_mains_p1_essay.pdf', url: 'https://psc.ap.gov.in/Documents/Group_I_282022/QuestionPapers/Paper%20-%20I%20-%20General%20Essay_282022_20062023.pdf' },
  { cat: 'group1', name: 'g1_2022_mains_p2_hist_geo.pdf', url: 'https://psc.ap.gov.in/Documents/Group_I_282022/QuestionPapers/Paper-II%20-HistoryCulturalandGeographyofIndiaandAndhraPradesh_282022_20062023.pdf' },
  { cat: 'group1', name: 'g1_2022_mains_p3_polity_ethics.pdf', url: 'https://psc.ap.gov.in/Documents/Group_I_282022/QuestionPapers/Paper%20-III%20-%20PolityConstitutionGovernanceLawandEthics_282022_20062023.pdf' },
  { cat: 'group1', name: 'g1_2022_mains_p4_economy.pdf', url: 'https://psc.ap.gov.in/Documents/Group_I_282022/QuestionPapers/Paper%20-IV%20-%20Economy%20and%20Development%20of%20India%20and%20Andhra%20Pradesh_282022_20062023.pdf' },
  { cat: 'group1', name: 'g1_2022_mains_p5_st_env.pdf', url: 'https://psc.ap.gov.in/Documents/Group_I_282022/QuestionPapers/Paper%20-V%20-%20ScienceTechnologyandEnvironmentalIssues_282022_20062023.pdf' },
  { cat: 'group1', name: 'g1_2023_prelims_p1_final.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/122023/FinalKeys/Group-I%20Paper-I%20Final%20KEY_122023_13042024.pdf' },
  { cat: 'group1', name: 'g1_2023_prelims_p2_final.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/122023/FinalKeys/Group-I%20Paper-II%20Final%20Key_122023_13042024.pdf' },
  { cat: 'group1', name: 'g1_2023_mains_p1_essay.pdf', url: 'https://psc.ap.gov.in/Documents/GroupI_QuesPapersMains_122023/PaperI_General_Essay_122023_05052025.pdf' },
  { cat: 'group1', name: 'g1_2023_mains_p2_hist_geo.pdf', url: 'https://psc.ap.gov.in/Documents/GroupI_QuesPapersMains_122023/PaperII_History_Cultural_Geography_India_Andhra%20Pradesh_122023_06052025.pdf' },
  { cat: 'group1', name: 'g1_2023_mains_p3_polity_ethics.pdf', url: 'https://psc.ap.gov.in/Documents/GroupI_QuesPapersMains_122023/PaperIIIPolityConstitutionGovernanceLawandEthics_122023_07052025.pdf' },
  { cat: 'group1', name: 'g1_2023_mains_p4_economy.pdf', url: 'https://psc.ap.gov.in/Documents/GroupI_QuesPapersMains_122023/PaperIVEconomyandDevelopmentofIndiaandAndhraPradesh_122023_08052025.pdf' },
  { cat: 'group1', name: 'g1_2023_mains_p5_st_env.pdf', url: 'https://psc.ap.gov.in/Documents/GroupI_QuesPapersMains_122023/PaperVScienceTechnologyandEnvironmentalIssues_122023_09052025.pdf' },
  { cat: 'group1', name: 'g1_official_ref_books.pdf', url: 'https://psc.ap.gov.in/Documents/Syllabus1/81.pdf' },

  // Group II Screening & Mains (2012 - 2025)
  { cat: 'group2', name: 'g2_old_p1.pdf', url: 'https://psc.ap.gov.in/Documents/Syllabus1/82.pdf' },
  { cat: 'group2', name: 'g2_2016_screening.pdf', url: 'https://psc.ap.gov.in/Documents/NotificationDocuments/Group-II%20Screening%20Test%20Not.No.18-2016.pdf' },
  { cat: 'group2', name: 'g2_2018_screening_final.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/Group-II/Set%20A%20-%20FINAL%20KEY.pdf' },
  { cat: 'group2', name: 'g2_2018_mains_p1_gsma_final.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/Group_II_Mains/GSMAFinalKeyGroupII.pdf' },
  { cat: 'group2', name: 'g2_2018_mains_p2_aphist_const_final.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/Group_II_Mains/SocialHistoryFinalKeyGroupII.pdf' },
  { cat: 'group2', name: 'g2_2018_mains_p3_economy_final.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/Group_II_Mains/EconomyFinalKeyGroupII.pdf' },
  { cat: 'group2', name: 'g2_2018_mains_p2_qa.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/Group_II_Mains/PAPER_II_AP_SOCIAL_HISTORY_AND_CONSTITUTION.pdf' },
  { cat: 'group2', name: 'g2_2018_mains_p3_qa.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/Group_II_Mains/PAPER_III_PLANNING_IN_INDIA_AND_INDIAN_ECONOMY.pdf' },
  { cat: 'group2', name: 'g2_2023_screening_final.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/112023/FinalKeys/Group-II_ScreeningTest_11_2023_FinalKey.pdf' },
  { cat: 'group2', name: 'g2_2023_mains_p1_final_qp.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/112023/MainsFinalKeys_04042025/GroupIIMainsPaper_I_SeriesAFinalKey112023.pdf' },
  { cat: 'group2', name: 'g2_2023_mains_p2_final_qp.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/112023/MainsFinalKeys_04042025/Group_II_Mains_Paper_II_Series_A_FinalKey112023.pdf' },

  // AEE Electrical + Allied Electrical
  { cat: 'aee', name: 'aee_2016_elect_final.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/AEE/Final%20Paper%20For%20AEE%20(Elect)%20with%20Ans-One.pdf' },
  { cat: 'aee', name: 'aee_2018_gsma_final.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/AEE_ACE_AD/GS_AEE_ACE_AD_FinalKey.pdf' },
  { cat: 'aee', name: 'aee_2018_elect_p2_final.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/AEE_ACE_AD/Elect_Eng_Pape_II_FinalKey.pdf' },
  { cat: 'aee', name: 'aee_2018_elect_p3_final.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/AEE_ACE_AD/Elec_Engineering_PaperIII_FinalKey.pdf' },
  { cat: 'aee', name: 'aee_2018_elect_p2_qa.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/AEE_ACE_AD/Elect_Eng_Pape_II_RK.pdf' },
  { cat: 'aee', name: 'aee_2018_elect_p3_qa.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/AEE_ACE_AD/Elec_Engineering_Paper_III_RK.pdf' },
  { cat: 'aee', name: 'aee_2022_gsma_final.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/AEE_192022_280820233/FinalKeys/Paper_GSMA_192022_09112023.pdf' },
  { cat: 'aee', name: 'elec_inspector_2024_p2_final.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/102024/FinalKeys/Paper%20II%20Electrical%20Engineering_102024.pdf' },
  { cat: 'aee', name: 'pl_2023_eee_final.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/132023/FinalKeys/ElectricalElectronicsEngineering.pdf' },
  { cat: 'aee', name: 'pl_2018_eee_final.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/082018/FinalKeys/35211417_Electrical_and_Electronics_Engineering_28th%20Oct%202018%20S2.pdf' },
  { cat: 'aee', name: 'insp_factories_2008_elec.pdf', url: 'https://psc.ap.gov.in/Documents/NotificationDocuments/Notification%20No.%2002-2008%20_Inspector%20of%20Factories%20(Electrical).PDF' },

  // IPO + Allied Applied Science / Engg / Mgmt
  { cat: 'ipo', name: 'ipo_2022_p2_final.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/NonGazetted_11_2022/PC_07_112022/FinalKeys/Paper%20II%20Applied%20Science%20and%20Engineering.pdf' },
  { cat: 'ipo', name: 'ipo_2022_p1_gsma_initial.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/NonGazetted_11_2022/PC_07_112022/InitialKeys/Paper%20I%20GSMA%20common%20for%20various%20posts_10102023.pdf' },
  { cat: 'ipo', name: 'pl_2023_physics_final.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/132023/FinalKeys/Physics.pdf' },
  { cat: 'ipo', name: 'pl_2023_chem_final.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/132023/FinalKeys/Chemistry.pdf' },
  { cat: 'ipo', name: 'pl_2023_math_final.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/132023/FinalKeys/Mathematics.pdf' },
  { cat: 'ipo', name: 'pl_2023_cs_final.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/132023/FinalKeys/ComputerEngineering.pdf' },

  // ASWO / ATWO / BC Welfare
  { cat: 'welfare', name: 'aswo_2024_p1_gsma_final.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/052024/FinalKeys/PaperI_GSMA_common.pdf' },
  { cat: 'welfare', name: 'aswo_2024_p2_sch_final.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/052024/FinalKeys/Paper%20II%20Subject%20SCH_30th%20Apr%202025_S1_052024.pdf' },
  { cat: 'welfare', name: 'aswo_2024_p3_const_welfare_final.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/052024/FinalKeys/Paper%20III%20Subject_30th%20Apr%202025_S2_052024.pdf' },
  { cat: 'welfare', name: 'aswo_2019_p1_gsma_final.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/Gazetted_14_2019/FinalKeys/PC1/8625212_GSMA22S1.pdf' },
  { cat: 'welfare', name: 'aswo_2019_p2_sch_final.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/Gazetted_14_2019/FinalKeys/PC1/19273224_SCH%20GAZETTED.pdf' },
  { cat: 'welfare', name: 'aswo_2019_p3_law_welfare_final.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/Gazetted_14_2019/FinalKeys/PC1/8625211_LAW.pdf' },
  { cat: 'welfare', name: 'bc_welfare_2018_gsma_final.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/Asst_Bc_Social_Tribal/BC_WELFARE_FINAL_KEY.pdf' },

  // EO Grade III & Endowments
  { cat: 'eo', name: 'eo_2025_p1_gsma_final.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/102025/FinalKeys/GSMA.pdf' },
  { cat: 'eo', name: 'eo_2025_p2_hindu_final.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/102025/FinalKeys/PaperII.pdf' },
  { cat: 'eo', name: 'eo_2021_p1_gsma_final.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/24_2021/FinalKeys/6306801053_TNR_NEW_GSMA.pdf' },
  { cat: 'eo', name: 'eo_2021_p2_hindu_final.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/24_2021/FinalKeys/6306801088_TNR_NEW_HinduPhilosophy.pdf' },
  { cat: 'eo', name: 'ac_endowments_2019_p2_hindu_law.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/AEE_ACE_AD/Hindu%20Law%20QA%20Paper%20II-13.05.19%20FN.pdf' },
  { cat: 'eo', name: 'ac_endowments_2019_p3_act.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/AEE_ACE_AD/Hindu%20Relegious%20Endows%20Act%2013.05.2019.pdf' },
  { cat: 'eo', name: 'ac_endowments_2021_p2_hindu_law.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/Gazetted_19_2021/FinalKeys/PC6_1.pdf' },
  { cat: 'eo', name: 'ac_endowments_2021_p3_act.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/Gazetted_19_2021/FinalKeys/PC6_2.pdf' },

  // Common GSMA across 2012-2026
  { cat: 'gsma', name: 'gsma_2012_common.pdf', url: 'https://psc.ap.gov.in/Documents/NotificationDocuments/NotificationNo%2030-2008_GeneralScience%20and%20Mental%20Ability_CommontoAll_GS_500_2012_SERIES-B_GS%20and%20MA.pdf' },
  { cat: 'gsma', name: 'gsma_2025_272025_final.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/272025/FinalKeys/GSMA.pdf' },
  { cat: 'gsma', name: 'gsma_2025_fro_112024_final.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/112024/FinalKeys/FRO_FinalKey_112024_30042025.pdf' },
  { cat: 'gsma', name: 'gsma_2025_fso_072025_final.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/072025/FinalKeys/FSO_FinalKey_072025_09102025.pdf' },
  { cat: 'gsma', name: 'gsma_2025_172025_final.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/172025/FinalKeys/GSMA.pdf' },
  { cat: 'gsma', name: 'gsma_2025_222025_final.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/222025/FinalKeys/GSMA.pdf' },
  { cat: 'gsma', name: 'gsma_2024_deo_142023_final.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/DEO_142023/Finalkeys/DEO_Mains_FinalKeys_PaperI.pdf' },
  { cat: 'gsma', name: 'gsma_2019_fro_final.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/FRO/FRO_FINAL_KEYS.pdf' },
  { cat: 'gsma', name: 'gsma_2019_eo_apro_final.pdf', url: 'https://psc.ap.gov.in/Documents/KEYS/EO_APRO_RO/FinalKey_GSMA.pdf' },
];

async function main() {
  const manifest = [];
  for (const t of TARGETS) {
    const dest = path.resolve('raw_backup/pdfs', t.cat, t.name);
    try {
      await downloadPdf(t.url, dest);
      const size = fs.statSync(dest).size;
      manifest.push({ ...t, dest, size, ok: true });
      console.log(`[OK] ${t.cat}/${t.name} (${(size / 1024).toFixed(1)} KB)`);
    } catch (err) {
      manifest.push({ ...t, dest, size: 0, ok: false, error: err.message });
      console.log(`[ERR] ${t.cat}/${t.name}: ${err.message}`);
    }
  }
  fs.writeFileSync('raw_backup/crawl/downloaded_pdfs_manifest.json', JSON.stringify(manifest, null, 2));
  console.log(`Downloaded ${manifest.filter((x) => x.ok).length}/${manifest.length} PDFs!`);
}

main().catch(console.error);
