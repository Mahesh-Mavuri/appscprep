/**
 * APPSC Prep Vault — Personal Google Sheets Sync Bridge
 *
 * SETUP IN YOUR OWN GOOGLE ACCOUNT:
 * 1. Create a new Google Sheet in Google Drive (e.g. "APPSC Prep Tracker DB").
 * 2. Click Extensions -> Apps Script, delete placeholder code, and paste this file.
 * 3. Go to Project Settings -> Script Properties -> Add script property:
 *      SYNC_KEY = <your-private-random-passkey>
 * 4. Click Deploy -> New deployment -> Select type: Web app
 *      - Execute as: Me (your Google account)
 *      - Who has access: Anyone (requests still require your private SYNC_KEY!)
 * 5. Copy the Web App URL and paste URL + SYNC_KEY into APPSC Prep Vault -> Sync Settings.
 */

function doGet(e) {
  return handleRequest_(e && e.parameter ? e.parameter : {}, null);
}

function doPost(e) {
  var body = {};
  try {
    if (e && e.postData && e.postData.contents) {
      body = JSON.parse(e.postData.contents);
    }
  } catch (err) {
    return jsonResponse_({ ok: false, error: 'Invalid JSON body' });
  }
  return handleRequest_(e && e.parameter ? e.parameter : {}, body);
}

function handleRequest_(params, body) {
  var props = PropertiesService.getScriptProperties();
  var expectedKey = props.getProperty('SYNC_KEY');
  var providedKey = (body && body.syncKey) || params.syncKey || '';

  if (!expectedKey || providedKey !== expectedKey) {
    return jsonResponse_({ ok: false, error: 'Unauthorized: invalid or missing SYNC_KEY' });
  }

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var stateSheet = ensureSheet_(ss, 'Vault_Progress_DB', ['userKey', 'updatedAt', 'payloadJson']);
  var summarySheet = ensureSheet_(ss, 'Exam_Readiness_Summary', [
    'Updated At',
    'User',
    'Bookmarked PYQs',
    'Revised PYQs',
    'Topics Prepared',
    'Attempted MCQs',
    'Correct MCQs',
  ]);

  var action = (body && body.action) || params.action || 'pull';
  var userKey = ((body && body.userKey) || params.userKey || 'mahesh').toLowerCase();

  if (action === 'pull') {
    var existing = findUserRow_(stateSheet, userKey);
    if (!existing) {
      return jsonResponse_({ ok: true, found: false, progress: null });
    }
    return jsonResponse_({
      ok: true,
      found: true,
      updatedAt: existing.updatedAt,
      progress: JSON.parse(existing.payloadJson),
    });
  }

  if (action === 'push') {
    var progress = (body && body.progress) || {};
    var nowIso = new Date().toISOString();
    var serialized = JSON.stringify(progress);
    var existingRow = findUserRow_(stateSheet, userKey);

    if (existingRow) {
      stateSheet.getRange(existingRow.rowIndex, 2, 1, 2).setValues([[nowIso, serialized]]);
    } else {
      stateSheet.appendRow([userKey, nowIso, serialized]);
    }

    // Update human-readable summary row in Exam_Readiness_Summary
    var attempts = progress.attempts || {};
    var attemptKeys = Object.keys(attempts);
    var correctCount = 0;
    for (var i = 0; i < attemptKeys.length; i++) {
      if (attempts[attemptKeys[i]] && attempts[attemptKeys[i]].isCorrect === true) {
        correctCount++;
      }
    }
    var summaryRow = [
      nowIso,
      userKey,
      (progress.bookmarks || []).length,
      (progress.revised || []).length,
      (progress.completedUnits || []).length,
      attemptKeys.length,
      correctCount,
    ];
    if (summarySheet.getLastRow() >= 2) {
      summarySheet.getRange(2, 1, 1, summaryRow.length).setValues([summaryRow]);
    } else {
      summarySheet.appendRow(summaryRow);
    }

    return jsonResponse_({ ok: true, savedAt: nowIso });
  }

  return jsonResponse_({ ok: false, error: 'Unsupported action: ' + action });
}

function ensureSheet_(ss, name, headers) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(headers);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function findUserRow_(sheet, userKey) {
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return null;
  var values = sheet.getRange(2, 1, lastRow - 1, 3).getValues();
  for (var i = 0; i < values.length; i++) {
    if (String(values[i][0]).toLowerCase() === userKey) {
      return {
        rowIndex: i + 2,
        userKey: values[i][0],
        updatedAt: values[i][1],
        payloadJson: values[i][2] || '{}',
      };
    }
  }
  return null;
}

function jsonResponse_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}
