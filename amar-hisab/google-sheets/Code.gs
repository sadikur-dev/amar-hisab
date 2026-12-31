/**
 * Amar Hisab (আমার হিসাব) — Google Sheets Backend (Apps Script)
 *
 * Setup Steps:
 * 1. Open Google Sheets (sheets.google.com) and create a new spreadsheet named "Amar Hisab DB".
 * 2. Go to Extensions -> Apps Script.
 * 3. Delete any code in Code.gs and paste this entire script.
 * 4. Click Deploy -> New deployment -> Select type: Web app.
 * 5. Set "Execute as": Me, and "Who has access": Anyone.
 * 6. Click Deploy, authorize, and copy the Web App URL (ends with /exec).
 * 7. Paste that URL into Amar Hisab app -> Settings -> Google Sheets Sync.
 */

const TX_SHEET = 'Transactions';
const PROJ_SHEET = 'Projects';

/**
 * Optional PIN protection (Recommended if your GitHub repo is public).
 * Set your PIN in Apps Script -> Project Settings -> Script Properties:
 *   Key: SYNC_PIN   Value: <your-pin>
 * Or replace '' below directly inside your private Google Apps Script editor.
 */
const DEFAULT_SYNC_PIN = '';

function getExpectedPin() {
  const propPin = PropertiesService.getScriptProperties().getProperty('SYNC_PIN');
  if (propPin && propPin.trim()) return propPin.trim();
  return String(DEFAULT_SYNC_PIN || '').trim();
}

function isAuthorized(providedPin) {
  const expected = getExpectedPin();
  if (!expected) return true; // If no PIN is configured, keep open (legacy mode)
  return String(providedPin || '').trim() === expected;
}

const TX_HEADERS = [
  'id',
  'date',
  'person',
  'direction',
  'category',
  'amount',
  'projectId',
  'note',
  'isRepayment',
  'createdAt',
];

const PROJ_HEADERS = [
  'id',
  'name',
  'budget',
  'icon',
  'color',
  'description',
  'createdAt',
];

function getOrCreateSheet(name, headers) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function sheetToObjects(sheet, headers) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];
  const values = sheet.getRange(2, 1, lastRow - 1, headers.length).getValues();
  return values
    .filter((row) => row[0] !== '' && row[0] !== null)
    .map((row) => {
      const obj = {};
      headers.forEach((h, i) => {
        let val = row[i];
        if (h === 'amount' || h === 'budget') {
          val = Number(val) || 0;
        } else if (h === 'isRepayment') {
          val = val === true || val === 'true' || val === 'TRUE';
        } else if (val instanceof Date) {
          val = Utilities.formatDate(val, Session.getScriptTimeZone(), 'yyyy-MM-dd');
        } else {
          val = val === null || val === undefined ? '' : String(val);
        }
        obj[h] = val;
      });
      return obj;
    });
}

function objectsToSheet(sheet, headers, list) {
  sheet.clearContents();
  sheet.appendRow(headers);
  sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
  sheet.setFrozenRows(1);
  if (list && list.length > 0) {
    const rows = list.map((item) => headers.map((h) => (item[h] !== undefined ? item[h] : '')));
    sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
  }
}

function jsonResponse(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function doGet(e) {
  try {
    const providedPin = e && e.parameter ? e.parameter.pin : '';
    if (!isAuthorized(providedPin)) {
      return jsonResponse({ ok: false, error: 'ভুল পিন! সেটিংসে সঠিক Sync PIN দিন।' });
    }
    const txSheet = getOrCreateSheet(TX_SHEET, TX_HEADERS);
    const projSheet = getOrCreateSheet(PROJ_SHEET, PROJ_HEADERS);
    return jsonResponse({
      ok: true,
      transactions: sheetToObjects(txSheet, TX_HEADERS),
      projects: sheetToObjects(projSheet, PROJ_HEADERS),
      syncedAt: new Date().toISOString(),
    });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents || '{}');
    if (!isAuthorized(body.pin)) {
      return jsonResponse({ ok: false, error: 'ভুল পিন! সেটিংসে সঠিক Sync PIN দিন।' });
    }
    const txSheet = getOrCreateSheet(TX_SHEET, TX_HEADERS);
    const projSheet = getOrCreateSheet(PROJ_SHEET, PROJ_HEADERS);

    if (body.action === 'sync') {
      if (Array.isArray(body.transactions)) {
        objectsToSheet(txSheet, TX_HEADERS, body.transactions);
      }
      if (Array.isArray(body.projects)) {
        objectsToSheet(projSheet, PROJ_HEADERS, body.projects);
      }
      return jsonResponse({
        ok: true,
        count: {
          transactions: (body.transactions || []).length,
          projects: (body.projects || []).length,
        },
        syncedAt: new Date().toISOString(),
      });
    }

    if (body.action === 'add' && body.transaction) {
      const tx = body.transaction;
      txSheet.appendRow(TX_HEADERS.map((h) => (tx[h] !== undefined ? tx[h] : '')));
      return jsonResponse({ ok: true, id: tx.id, syncedAt: new Date().toISOString() });
    }

    return jsonResponse({ ok: false, error: 'Unknown action' });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}
