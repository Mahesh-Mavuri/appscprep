import fs from 'node:fs';
import path from 'node:path';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';

function extractGlyphText(glyphArray) {
  if (!Array.isArray(glyphArray)) return '';
  let out = '';
  for (const g of glyphArray) {
    if (typeof g === 'number') {
      if (g < -120) out += ' ';
    } else if (g && typeof g === 'object' && g.unicode) {
      out += g.unicode;
    }
  }
  return out;
}

function cleanText(s) {
  return String(s || '')
    .replace(/\u0000/g, '')
    .replace(/[\u0C00-\u0C7F]+/g, '') // strip Telugu script blocks when mixed
    .replace(/\s+/g, ' ')
    .trim();
}

function stripArtifacts(s) {
  return cleanText(s)
    .replace(/^Marks Display Text\s*:\s*1\/3\s*Option Orientation\s*:\s*Vertical\s*/i, '')
    .replace(/^Negative Marks Display Text\s*:\s*1\/3\s*Option Orientation\s*:\s*Vertical\s*/i, '')
    .replace(/^Correct Marks\s*:\s*[\d.]+\s*Wrong Marks\s*:\s*[\d.]+\s*/i, '')
    .replace(/^\d{1,2}\/\d{1,2}\/\d{2},\s*\d{1,2}:\d{2}\s*[AP]M\s*\d+\/\d+\s*/i, '')
    .replace(/\s*\d{1,2}\/\d{1,2}\/\d{2},\s*\d{1,2}:\d{2}\s*[AP]M\s*\d+\/\d+\s*/gi, ' ')
    .replace(/\s*\.\s*$/, '')
    .trim();
}

/**
 * Parser for TCSiON CAE Chrome Print-to-PDF (eo_2021_p1_gsma_final.pdf, eo_2021_p2_hindu_final.pdf)
 * Runs appear in exact reading order with RGB colors (#008000 = green/correct, #ff0000 = red/wrong).
 */
async function parseTcsIonPrintPdf(pdfPath) {
  const data = new Uint8Array(fs.readFileSync(pdfPath));
  const doc = await pdfjsLib.getDocument({ data, verbosity: 0 }).promise;
  const runs = [];

  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const opList = await page.getOperatorList();
    let colorStack = ['#000000'];
    let curColor = '#000000';

    for (let i = 0; i < opList.fnArray.length; i++) {
      const fn = opList.fnArray[i];
      const args = opList.argsArray[i];
      if (fn === pdfjsLib.OPS.save) {
        colorStack.push(curColor);
      } else if (fn === pdfjsLib.OPS.restore) {
        curColor = colorStack.pop() || '#000000';
      } else if (fn === pdfjsLib.OPS.setFillRGBColor) {
        curColor = String(args?.[0] || '#000000').toLowerCase();
      } else if (fn === pdfjsLib.OPS.showText || fn === pdfjsLib.OPS.showSpacedText) {
        const txt = extractGlyphText(args?.[0]);
        if (txt) {
          runs.push({ page: p, color: curColor, text: txt });
        }
      }
    }
  }

  // Filter out white page headers/footers and combine consecutive runs of same color/line intent
  const items = [];
  let cur = null;
  let mode = 'header'; // 'stem' | 'options'
  let curOpt = null;
  let lastOptColor = null;

  // Build logical tokens from runs
  const tokens = [];
  for (const r of runs) {
    if (r.color === '#ffffff') continue;
    const raw = r.text.replace(/\u0000/g, '');
    if (!raw.trim()) continue;
    // Check if mostly Telugu
    const tel = (raw.match(/[\u0C00-\u0C7F]/g) || []).length;
    const asc = (raw.match(/[A-Za-z0-9]/g) || []).length;
    if (tel > 2 && asc === 0) continue;
    tokens.push({ page: r.page, color: r.color, raw });
  }

  // Merge adjacent tokens into logical strings split at Question Number / Options : / option number `1.`..`4.`
  // In TCSiON print PDFs, option numbers `1.`, `2.`, `3.`, `4.` are separate runs in #ff0000 or #008000!
  // Also note that after English option text (e.g. `14`), Telugu duplicate (`14`) appears in the same color!
  let i = 0;
  while (i < tokens.length) {
    const t = tokens[i];
    const clean = t.raw.replace(/[\u0C00-\u0C7F]/g, '').trim();
    if (!clean) { i++; continue; }

    if (/^Question Number\s*:/i.test(clean)) {
      // Collect full Question Number header (preserve exact spacing from raw tokens so split digits like "1"+"1" stay "11")
      let hdr = t.raw.replace(/\u0000/g, '').replace(/[\u0C00-\u0C7F]/g, '');
      while (i + 1 < tokens.length && !/Wrong Marks\s*:/i.test(hdr)) {
        i++;
        const nextRaw = tokens[i].raw.replace(/\u0000/g, '').replace(/[\u0C00-\u0C7F]/g, '');
        hdr += (/^\d/.test(nextRaw) && /\d$/.test(hdr)) ? nextRaw : (' ' + nextRaw);
      }
      if (i + 1 < tokens.length && /^\.\d+$/.test(tokens[i + 1].raw.trim())) {
        i++;
        hdr += tokens[i].raw.trim();
      }
      const m = hdr.replace(/\s+/g, ' ').match(/Question Number\s*:\s*(\d+)\s+Question Id\s*:\s*(\d+)/i);
      if (curOpt && cur) cur.options.push(curOpt);
      curOpt = null;
      mode = 'stem';
      if (m) {
        cur = { qNo: Number(m[1]), qId: m[2], page: t.page, stemParts: [], options: [], isIgnored: false };
        items.push(cur);
      }
      i++;
      continue;
    }

    if (!cur) { i++; continue; }

    if (/^Options\s*:$/i.test(clean)) {
      mode = 'options';
      i++;
      continue;
    }

    if (/^Note:\s*For this question/i.test(clean) || /question is ignored for all/i.test(clean)) {
      cur.isIgnored = true;
      i++;
      continue;
    }
    if (cur.isIgnored && mode === 'stem' && /(discrepancy is found|candidates\.|question\/answer)/i.test(clean)) {
      i++;
      continue;
    }

    if (mode === 'stem') {
      if (!/^(Question Mandatory|Instruction Time|Correct Marks|Wrong Marks)/i.test(clean)) {
        cur.stemParts.push(clean);
      }
      i++;
      continue;
    }

    // mode === 'options'
    const optNumMatch = clean.match(/^([1-4])\.$/);
    if (optNumMatch && (t.color === '#ff0000' || t.color === '#008000')) {
      if (curOpt) cur.options.push(curOpt);
      curOpt = {
        num: optNumMatch[1],
        rawTokens: [],
        isCorrect: t.color === '#008000',
      };
      lastOptColor = t.color;
      i++;
      continue;
    }

    if (curOpt && (t.color === '#ff0000' || t.color === '#008000')) {
      // Check if this run contains Telugu characters in original raw token -> if so, it's Telugu line, skip!
      const hadTelugu = /[\u0C00-\u0C7F]/.test(t.raw);
      if (!hadTelugu) {
        curOpt.rawTokens.push(t.raw);
      }
      if (t.color === '#008000') curOpt.isCorrect = true;
    }
    i++;
  }
  if (curOpt && cur) cur.options.push(curOpt);

  // Clean up options: if numeric/short option duplicated for Telugu (e.g. ['14', '14'] or ['₹25', '₹25']), deduplicate!
  return items.map((q) => {
    const stem = q.stemParts
      .join(' ')
      .replace(/Question Mandatory\s*:.*?Wrong Marks\s*:\s*[\d.]+/gi, '')
      .replace(/Instruction Time\s*:\s*\d+/gi, '')
      .replace(/Correct Marks\s*:\s*[\d.]+\s*Wrong Marks\s*:\s*[\d.]+/gi, '')
      .replace(/\s+/g, ' ')
      .trim();

    const options = q.options.map((o) => {
      let toks = o.rawTokens.map((x) => x.trim()).filter(Boolean);
      // Detect exact half-duplication (English token(s) followed by identical Telugu numeric token(s), e.g., ["1", "1", "11"] or ["14", "14"] or ["1932", "1932"])
      const joined = toks.join(' ').replace(/\s+/g, ' ').trim();
      let text = joined;
      // Case: "5 5", "14 14", "1955 1955", "1 1 11" -> if second half equals first half without spaces
      const words = joined.split(' ');
      if (words.length >= 2 && words.length % 2 === 0) {
        const half = words.length / 2;
        if (words.slice(0, half).join(' ') === words.slice(half).join(' ')) {
          text = words.slice(0, half).join(' ');
        }
      }
      // Special split-digit case like "1 1 11" -> last token is "11"
      if (/^(\d)\s+(\d)\s+\1\2$/.test(joined)) {
        text = joined.split(' ').pop();
      }
      // Special case like "1932 1932" already handled; check "1 1" -> "1"
      return { num: o.num, text, isCorrect: o.isCorrect };
    });

    const correctOpt = options.find((o) => o.isCorrect);
    return {
      qNo: q.qNo,
      qId: q.qId,
      page: q.page,
      stem,
      options,
      correctOption: q.isIgnored ? null : (correctOpt ? correctOpt.num : null),
      correctText: q.isIgnored ? 'DELETED / IGNORED' : (correctOpt ? correctOpt.text : null),
      isDeleted: q.isIgnored,
    };
  });
}

/**
 * Parser for APOnline PDFs with 8-12 digit option IDs (ac_endowments_2021_p2_hindu_law.pdf, ac_endowments_2021_p3_act.pdf)
 */
async function parseApOnlineLongOptPdf(pdfPath) {
  const data = new Uint8Array(fs.readFileSync(pdfPath));
  const doc = await pdfjsLib.getDocument({ data, verbosity: 0 }).promise;
  const runs = [];

  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const opList = await page.getOperatorList();
    let colorStack = ['#000000'];
    let curColor = '#000000';
    let curY = 0;

    for (let i = 0; i < opList.fnArray.length; i++) {
      const fn = opList.fnArray[i];
      const args = opList.argsArray[i];
      if (fn === pdfjsLib.OPS.save) colorStack.push(curColor);
      else if (fn === pdfjsLib.OPS.restore) curColor = colorStack.pop() || '#000000';
      else if (fn === pdfjsLib.OPS.beginText) curY = 0;
      else if (fn === pdfjsLib.OPS.setFillRGBColor) curColor = String(args?.[0] || '#000000').toLowerCase();
      else if (fn === pdfjsLib.OPS.setTextMatrix && args) {
        const m = args.length === 1 ? args[0] : args;
        curY = Math.round(m?.[5] ?? 0);
      } else if (fn === pdfjsLib.OPS.moveText && args) {
        const dy = Array.isArray(args[0]) ? args[0][1] : args[1];
        curY = Math.round(curY + (dy ?? 0));
      } else if (fn === pdfjsLib.OPS.nextLine) curY -= 12;
      else if (fn === pdfjsLib.OPS.showText || fn === pdfjsLib.OPS.showSpacedText) {
        const txt = extractGlyphText(args?.[0]);
        if (txt.trim()) runs.push({ page: p, y: curY, color: curColor, text: txt });
      }
    }
  }

  const lines = [];
  for (const r of runs) {
    const last = lines[lines.length - 1];
    if (last && last.page === r.page && Math.abs(last.y - r.y) <= 5) {
      last.text = last.text.endsWith(' ') || r.text.startsWith(' ') ? last.text + r.text : `${last.text} ${r.text}`;
      if (r.color === '#008000') last.hasGreen = true;
      if (r.color === '#ff0000') last.hasRed = true;
    } else {
      lines.push({ page: r.page, y: r.y, text: r.text, hasGreen: r.color === '#008000', hasRed: r.color === '#ff0000' });
    }
  }

  const rawQuestions = [];
  let cur = null;
  let inOptions = false;
  let curOpt = null;

  for (const ln of lines) {
    const clean = ln.text.replace(/\s+/g, ' ').trim();
    if (!clean) continue;
    const qMatch = clean.match(/^Question Number\s*:\s*(\d+)\s+Question Id\s*:\s*(\d+)/i);
    if (qMatch) {
      if (curOpt && cur) cur.options.push(curOpt);
      curOpt = null;
      inOptions = false;
      cur = { qNo: Number(qMatch[1]), qId: qMatch[2], page: ln.page, lines: [], options: [] };
      rawQuestions.push(cur);
      continue;
    }
    if (!cur) continue;
    if (/^(Question Type|Question Mandatory|Instruction Time|Correct Marks|Wrong Marks|Single Line|Sub-Section|Section type|Is Question|Calculator|Response Time|Think Time|Minimum Instruction|Enable Mark|Maximum Instruction|Is Section|Examiner|Show Progress)/i.test(clean)) {
      continue;
    }
    if (/^Options\s*:$/i.test(clean)) {
      inOptions = true;
      continue;
    }
    if (!inOptions) {
      cur.lines.push(clean);
    } else {
      const optMatch = clean.match(/^(?:(\d{8,12})|([1-4]))\.\s*(.*)$/);
      if (optMatch) {
        if (curOpt) cur.options.push(curOpt);
        const num = optMatch[2] || String(cur.options.length + 1);
        curOpt = { num, optId: optMatch[1] || null, text: optMatch[3].trim(), isCorrect: ln.hasGreen };
      } else if (curOpt) {
        curOpt.text = `${curOpt.text} ${clean}`.trim();
        if (ln.hasGreen) curOpt.isCorrect = true;
      }
    }
  }
  if (curOpt && cur) cur.options.push(curOpt);

  const qMap = new Map();
  for (const q of rawQuestions) {
    const stem = q.lines.join(' ').replace(/\s+/g, ' ').trim();
    const asciiCount = (stem.match(/[A-Za-z]/g) || []).length;
    const prev = qMap.get(q.qId);
    if (!prev || asciiCount > prev._ascii) {
      const correctOpt = q.options.find((o) => o.isCorrect);
      qMap.set(q.qId, {
        qNo: q.qNo,
        qId: q.qId,
        page: q.page,
        stem,
        options: q.options,
        correctOption: correctOpt ? correctOpt.num : null,
        correctText: correctOpt ? correctOpt.text : null,
        _ascii: asciiCount,
      });
    }
  }
  return Array.from(qMap.values()).map(({ _ascii, ...rest }) => rest);
}

/**
 * Clean parser for bc_welfare_2018_gsma_final.txt (each page has English Qs then Telugu Qs!)
 */
function parseBcWelfare2018(txt) {
  const pages = txt.split(/--- PAGE \d+ ---/g).filter((p) => p.trim());
  const englishLines = [];
  for (const page of pages) {
    const lines = page.split('\n').map((l) => l.trim()).filter(Boolean);
    for (const ln of lines) {
      if (/^(Final key|SCREENING TEST|ASST\.|ASST |GSW\/\d+|Page \d+)/i.test(ln)) continue;
      const tel = (ln.match(/[\u0C00-\u0C7F]/g) || []).length;
      const asc = (ln.match(/[A-Za-z]/g) || []).length;
      // Once Telugu section starts on a page, skip the rest of the page!
      if (tel > 3 && tel > asc) break;
      englishLines.push(ln);
    }
  }

  // Group into questions 1..150
  const items = [];
  let cur = null;
  for (const ln of englishLines) {
    const m = ln.match(/^(\d{1,3})\.\s+(.+)$/);
    if (m) {
      const qNo = Number(m[1]);
      if (qNo >= 1 && qNo <= 150 && (!cur || qNo === cur.qNo + 1 || (qNo > cur.qNo && qNo - cur.qNo <= 5))) {
        if (cur) items.push(cur);
        cur = { qNo, lines: [m[2]] };
        continue;
      }
    }
    if (cur) cur.lines.push(ln);
  }
  if (cur) items.push(cur);

  return items.map((it) => {
    const lines = it.lines;
    const deletedIdx = lines.findIndex((l) => /\bDELETED\b/i.test(l));
    if (deletedIdx >= 0) {
      const stem = lines.slice(0, deletedIdx).join(' ').replace(/\s+/g, ' ').trim();
      return { qNo: it.qNo, stem, finalAnswerText: 'DELETED', isDeleted: true };
    }
    const ans = lines.length > 1 ? lines[lines.length - 1] : '';
    const stem = lines.length > 1 ? lines.slice(0, -1).join(' ') : lines[0];
    return {
      qNo: it.qNo,
      stem: stem.replace(/\s+/g, ' ').trim(),
      finalAnswerText: ans.replace(/\s+/g, ' ').trim(),
      isDeleted: false,
    };
  });
}

/**
 * Clean parser for ac_endowments_2019_p2_hindu_law.txt & ac_endowments_2019_p3_act.txt
 */
function parseEndowments2019Txt(txt) {
  const cleaned = txt
    .replace(/--- PAGE \d+ ---/g, '\n')
    .replace(/Hindu Law - Paper-II/gi, '')
    .replace(/HINDU RELIGIOUS ENDOWMENTS ACT/gi, '')
    .replace(/FINAL KEY/gi, '');
  const lines = cleaned.split('\n').map((l) => l.trim()).filter((l) => l && l !== '.');
  const items = [];
  let cur = null;
  for (const ln of lines) {
    const m = ln.match(/^(\d{1,3})\.\s+(.+)$/);
    if (m) {
      const qNo = Number(m[1]);
      if (qNo >= 1 && qNo <= 150 && (!cur || qNo === cur.qNo + 1 || (qNo > cur.qNo && qNo - cur.qNo <= 5))) {
        if (cur) items.push(cur);
        cur = { qNo, lines: [m[2]] };
        continue;
      }
    }
    if (cur) cur.lines.push(ln);
  }
  if (cur) items.push(cur);

  return items.map((it) => {
    const lines = it.lines;
    const deletedIdx = lines.findIndex((l) => /\bDELETED\b/i.test(l));
    if (deletedIdx >= 0) {
      const stem = lines.slice(0, deletedIdx).join(' ').replace(/\s+/g, ' ').trim();
      return { qNo: it.qNo, stem, finalAnswerText: 'DELETED', isDeleted: true };
    }
    const ans = lines.length > 1 ? lines[lines.length - 1] : '';
    const stem = lines.length > 1 ? lines.slice(0, -1).join(' ') : lines[0];
    return {
      qNo: it.qNo,
      stem: stem.replace(/\s+/g, ' ').trim(),
      finalAnswerText: ans.replace(/\s+/g, ' ').trim(),
      isDeleted: false,
    };
  });
}

/**
 * Parser for gsma_2019_eo_apro_final.txt (Notification 14/2018 EO Gr-I, 19/2018 APRO, 05/2019 RO)
 */
function parseGsma2019EoApro(txt) {
  const pages = txt.split(/--- PAGE \d+ ---/g).filter((p) => p.trim());
  const englishLines = [];
  for (const page of pages) {
    const lines = page.split('\n').map((l) => l.trim()).filter(Boolean);
    for (const ln of lines) {
      if (/^(FINAL KEY|GENERAL STUDIES|NOTIFICATION NO\.|SERVICE\.|\(GENERAL RECRUITMENT|\(ONLY FOR WOMEN|SUBORDINATE SERVICE)/i.test(ln)) continue;
      const tel = (ln.match(/[\u0C00-\u0C7F]/g) || []).length;
      const asc = (ln.match(/[A-Za-z]/g) || []).length;
      if (tel > 3 && tel > asc) continue;
      // Skip duplicate Telugu "Codes:" block if same
      englishLines.push(ln);
    }
  }
  const items = [];
  let cur = null;
  for (const ln of englishLines) {
    const m = ln.match(/^(\d{1,3})\s*[:.]\s+(.+)$/);
    if (m) {
      const qNo = Number(m[1]);
      if (qNo >= 1 && qNo <= 150 && (!cur || qNo === cur.qNo + 1)) {
        if (cur) items.push(cur);
        cur = { qNo, lines: [m[2]] };
        continue;
      }
    }
    if (cur) cur.lines.push(ln);
  }
  if (cur) items.push(cur);

  return items.map((it) => {
    const lines = it.lines;
    const isDeleted = lines.some((l) => /\bDELETED\b/i.test(l));
    if (isDeleted) {
      return { qNo: it.qNo, stem: lines.filter((l) => !/\bDELETED\b/i.test(l)).join(' ').trim(), finalAnswerText: 'DELETED', isDeleted: true };
    }
    // Note: Telugu copy of answer/codes might appear after English answer if non-Telugu text like "IV III II I" or "b, d, a, c" or "4"
    // Deduplicate trailing identical line if repeated for Telugu
    let cleanLines = [...lines];
    if (cleanLines.length >= 3 && cleanLines[cleanLines.length - 1] === cleanLines[cleanLines.length - 2]) {
      cleanLines.pop();
    }
    const ans = cleanLines.length > 1 ? cleanLines[cleanLines.length - 1] : '';
    const stem = cleanLines.length > 1 ? cleanLines.slice(0, -1).join(' ') : cleanLines[0];
    return {
      qNo: it.qNo,
      stem: stem.replace(/\s+/g, ' ').trim(),
      finalAnswerText: ans.replace(/\s+/g, ' ').trim(),
      isDeleted: false,
    };
  });
}

async function main() {
  fs.mkdirSync('raw_backup/parsed_clean', { recursive: true });

  const eo21p2 = await parseTcsIonPrintPdf('raw_backup/pdfs/eo/eo_2021_p2_hindu_final.pdf');
  fs.writeFileSync('raw_backup/parsed_clean/eo_2021_p2.json', JSON.stringify(eo21p2, null, 2));
  console.log('eo_2021_p2:', eo21p2.length, 'keyed:', eo21p2.filter((x) => x.correctOption).length, 'deleted:', eo21p2.filter((x) => x.isDeleted).length);

  const eo21p1 = await parseTcsIonPrintPdf('raw_backup/pdfs/eo/eo_2021_p1_gsma_final.pdf');
  fs.writeFileSync('raw_backup/parsed_clean/eo_2021_p1.json', JSON.stringify(eo21p1, null, 2));
  console.log('eo_2021_p1:', eo21p1.length, 'keyed:', eo21p1.filter((x) => x.correctOption).length, 'deleted:', eo21p1.filter((x) => x.isDeleted).length);

  const ac21p2 = await parseApOnlineLongOptPdf('raw_backup/pdfs/eo/ac_endowments_2021_p2_hindu_law.pdf');
  fs.writeFileSync('raw_backup/parsed_clean/ac_endowments_2021_p2.json', JSON.stringify(ac21p2, null, 2));
  console.log('ac_endowments_2021_p2:', ac21p2.length, 'keyed:', ac21p2.filter((x) => x.correctOption).length);

  const ac21p3 = await parseApOnlineLongOptPdf('raw_backup/pdfs/eo/ac_endowments_2021_p3_act.pdf');
  fs.writeFileSync('raw_backup/parsed_clean/ac_endowments_2021_p3.json', JSON.stringify(ac21p3, null, 2));
  console.log('ac_endowments_2021_p3:', ac21p3.length, 'keyed:', ac21p3.filter((x) => x.correctOption).length);

  const bc18 = parseBcWelfare2018(fs.readFileSync('raw_backup/extracted_text/welfare/bc_welfare_2018_gsma_final.txt', 'utf8'));
  fs.writeFileSync('raw_backup/parsed_clean/bc_welfare_2018_gsma_final.json', JSON.stringify(bc18, null, 2));
  console.log('bc_welfare_2018:', bc18.length, 'deleted:', bc18.filter((x) => x.isDeleted).length, 'q3:', bc18[2]);

  const ac19p2 = parseEndowments2019Txt(fs.readFileSync('raw_backup/extracted_text/eo/ac_endowments_2019_p2_hindu_law.txt', 'utf8'));
  fs.writeFileSync('raw_backup/parsed_clean/ac_endowments_2019_p2.json', JSON.stringify(ac19p2, null, 2));
  console.log('ac_endowments_2019_p2:', ac19p2.length, 'deleted:', ac19p2.filter((x) => x.isDeleted).length, 'q1:', ac19p2[0]);

  const ac19p3 = parseEndowments2019Txt(fs.readFileSync('raw_backup/extracted_text/eo/ac_endowments_2019_p3_act.txt', 'utf8'));
  fs.writeFileSync('raw_backup/parsed_clean/ac_endowments_2019_p3.json', JSON.stringify(ac19p3, null, 2));
  console.log('ac_endowments_2019_p3:', ac19p3.length, 'deleted:', ac19p3.filter((x) => x.isDeleted).length, 'q1:', ac19p3[0]);

  const gsma19eo = parseGsma2019EoApro(fs.readFileSync('raw_backup/extracted_text/gsma/gsma_2019_eo_apro_final.txt', 'utf8'));
  fs.writeFileSync('raw_backup/parsed_clean/gsma_2019_eo_apro.json', JSON.stringify(gsma19eo, null, 2));
  console.log('gsma_2019_eo_apro:', gsma19eo.length, 'deleted:', gsma19eo.filter((x) => x.isDeleted).length, 'q1:', gsma19eo[0]);
}

main();
