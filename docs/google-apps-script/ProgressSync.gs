/**
 * APPSC Prep Vault — Personal Google Sheets Sync & Google Drive Reference Bridge
 *
 * SETUP IN YOUR OWN GOOGLE ACCOUNT:
 * 1. Create a Google Sheet in Google Drive (e.g. "APPSC Prep Tracker DB").
 * 2. Click Extensions -> Apps Script, delete placeholder code, and paste this entire file.
 * 3. Go to Project Settings -> Script Properties -> Add script property:
 *      SYNC_KEY = <your-private-random-passkey>   (also supports API_SECRET)
 *    Optional:
 *      DRIVE_FOLDER_ID = <folder-id-from-drive.google.com/drive/folders/FOLDER_ID>
 * 4. Click Deploy -> New deployment -> Select type: Web app
 *      - Execute as: Me (your Google account)
 *      - Who has access: Anyone   (every action still requires your private SYNC_KEY!)
 *    IMPORTANT: Whenever you update this script later, choose
 *      Deploy -> Manage deployments -> Edit (pencil) -> Version: "New version" -> Deploy.
 * 5. Copy the Web App URL ending in `/exec` (NOT `/dev`) and paste URL + SYNC_KEY
 *    into APPSC Prep Vault -> Admin & Sync -> Personal Google Sheets Cross-Device DB.
 */

function doGet(e) {
  var params = (e && e.parameter) ? e.parameter : {};
  return handleRequest_(params, null);
}

function doPost(e) {
  var params = (e && e.parameter) ? e.parameter : {};
  var body = {};
  try {
    if (e && e.postData && e.postData.contents) {
      body = JSON.parse(e.postData.contents);
    }
  } catch (err) {
    return outputResponse_({ ok: false, error: 'Invalid JSON body' }, params.callback);
  }
  return handleRequest_(params, body);
}

function handleRequest_(params, body) {
  var callback = params.callback || '';
  var props = PropertiesService.getScriptProperties();
  var expectedKey = props.getProperty('SYNC_KEY') || props.getProperty('API_SECRET') || '';
  var providedKey = (body && body.syncKey) || params.syncKey || '';

  if (!expectedKey || providedKey !== expectedKey) {
    return outputResponse_(
      { ok: false, error: 'Unauthorized: invalid or missing SYNC_KEY / API_SECRET Script Property.' },
      callback
    );
  }

  var action = (body && body.action) || params.action || 'pull';

  if (action === 'ping') {
    return outputResponse_({ ok: true, pong: new Date().toISOString() }, callback);
  }

  if (action === 'listDriveFiles') {
    var folderId = ((body && body.folderId) || params.folderId || props.getProperty('DRIVE_FOLDER_ID') || '1IpiPVmAK-LeccowG35di8IPGtPpFCWu1').trim();
    if (!folderId) {
      return outputResponse_({ ok: false, error: 'Missing Google Drive folderId (or DRIVE_FOLDER_ID Script Property).' }, callback);
    }
    try {
      var rootFolder = DriveApp.getFolderById(folderId);
      var files = [];
      var folders = [];
      collectDriveTree_(rootFolder, '', 0, files, folders);
      files.sort(function (a, b) {
        return (a.folderPath + '/' + a.name).localeCompare(b.folderPath + '/' + b.name);
      });
      return outputResponse_({
        ok: true,
        folderName: rootFolder.getName(),
        folderUrl: rootFolder.getUrl(),
        folders: folders,
        files: files,
      }, callback);
    } catch (err) {
      return outputResponse_({ ok: false, error: 'Drive folder read failed: ' + err.message }, callback);
    }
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

  var userKey = ((body && body.userKey) || params.userKey || 'mahesh').toLowerCase();

  if (action === 'pull') {
    var existing = findUserRow_(stateSheet, userKey);
    if (!existing) {
      return outputResponse_({ ok: true, found: false, progress: null }, callback);
    }
    return outputResponse_(
      {
        ok: true,
        found: true,
        updatedAt: existing.updatedAt,
        progress: JSON.parse(existing.payloadJson),
      },
      callback
    );
  }

  if (action === 'push') {
    var progress = (body && body.progress) || {};
    if (!body && params.payload) {
      progress = JSON.parse(params.payload);
    }
    var nowIso = new Date().toISOString();
    var serialized = JSON.stringify(progress);
    var existingRow = findUserRow_(stateSheet, userKey);

    if (existingRow) {
      stateSheet.getRange(existingRow.rowIndex, 2, 1, 2).setValues([[nowIso, serialized]]);
    } else {
      stateSheet.appendRow([userKey, nowIso, serialized]);
    }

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

    return outputResponse_({ ok: true, savedAt: nowIso }, callback);
  }

  return outputResponse_({ ok: false, error: 'Unsupported action: ' + action }, callback);
}

/**
 * Optional one-click setup in Apps Script Editor:
 * Creates organized subfolders inside APPSC_Reference_Books (1IpiPVmAK-LeccowG35di8IPGtPpFCWu1)
 * and fetches public official Constitution / statutory PDFs directly into your Drive.
 */
function setupAppscDriveLibrary() {
  var props = PropertiesService.getScriptProperties();
  var folderId = props.getProperty('DRIVE_FOLDER_ID') || '1IpiPVmAK-LeccowG35di8IPGtPpFCWu1';
  var root = DriveApp.getFolderById(folderId);
  var subNames = [
    '01_NCERT_Books',
    '02_AP_History_Culture',
    '03_Polity_Bare_Acts',
    '04_Economy_Surveys',
    '05_AEE_Electrical',
    '06_IPO_Management',
    '07_ASWO_Welfare_Acts',
    '08_EO_Endowments_Act30',
    '09_Science_ISRO_NDMA',
    '10_Mental_Ability_Ethics',
  ];
  var created = {};
  for (var i = 0; i < subNames.length; i++) {
    var existing = root.getFoldersByName(subNames[i]);
    created[subNames[i]] = existing.hasNext() ? existing.next() : root.createFolder(subNames[i]);
  }
  var seedPdfs = [
    {
      folder: '03_Polity_Bare_Acts',
      name: 'Constitution_of_India_Official.pdf',
      url: 'https://cdnbbsr.s3waas.gov.in/s380537a945c7aaa788ccfcdf1b99b5d8f/uploads/2024/07/20240716890312078.pdf',
    },
    {
      folder: '07_ASWO_Welfare_Acts',
      name: 'SC_ST_Prevention_of_Atrocities_Act_1989.pdf',
      url: 'https://www.indiacode.nic.in/bitstream/123456789/15338/1/scheduled_castes_and_the_scheduled_tribes.pdf',
    },
    {
      folder: '10_Mental_Ability_Ethics',
      name: '2nd_ARC_4th_Report_Ethics_in_Governance.pdf',
      url: 'https://darpg.gov.in/sites/default/files/ethics4.pdf',
    },
  ];
  for (var j = 0; j < seedPdfs.length; j++) {
    var item = seedPdfs[j];
    var f = created[item.folder];
    if (f.getFilesByName(item.name).hasNext()) continue;
    try {
      var resp = UrlFetchApp.fetch(item.url, { followRedirects: true, muteHttpExceptions: true });
      if (resp.getResponseCode() === 200) {
        var blob = resp.getBlob().setName(item.name);
        f.createFile(blob);
      }
    } catch (e) {
      Logger.log('Skipped seed ' + item.name + ': ' + e.message);
    }
  }
}

function authorizeDrive() {
  var props = PropertiesService.getScriptProperties();
  var folderId = props.getProperty('DRIVE_FOLDER_ID') || '1IpiPVmAK-LeccowG35di8IPGtPpFCWu1';
  var f = DriveApp.getFolderById(folderId);
  Logger.log('Authorized Drive folder: ' + f.getName());
  Logger.log('Authorized Sheet: ' + SpreadsheetApp.getActiveSpreadsheet().getName());
}

function collectDriveTree_(folder, prefix, depth, files, folders) {
  if (depth > 5 || files.length >= 2000) return;
  var fit = folder.getFiles();
  while (fit.hasNext() && files.length < 2000) {
    var f = fit.next();
    var fName = f.getName() || '';
    if (/\.zip$/i.test(fName)) continue;
    var fId = f.getId();
    files.push({
      id: fId,
      name: fName,
      folderPath: prefix || '/',
      url: 'https://drive.google.com/file/d/' + fId + '/view',
    });
  }
  var sit = folder.getFolders();
  while (sit.hasNext() && files.length < 2000) {
    var sub = sit.next();
    var subId = sub.getId();
    var nextPrefix = prefix ? (prefix + '/' + sub.getName()) : sub.getName();
    folders.push({
      id: subId,
      name: sub.getName(),
      path: nextPrefix,
      url: 'https://drive.google.com/drive/folders/' + subId,
    });
    collectDriveTree_(sub, nextPrefix, depth + 1, files, folders);
  }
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

function outputResponse_(obj, callback) {
  var payload = JSON.stringify(obj);
  if (callback && /^[a-zA-Z0-9_.$]+$/.test(callback)) {
    return ContentService.createTextOutput(callback + '(' + payload + ')').setMimeType(
      ContentService.MimeType.JAVASCRIPT
    );
  }
  return ContentService.createTextOutput(payload).setMimeType(
    ContentService.MimeType.JSON
  );
}
