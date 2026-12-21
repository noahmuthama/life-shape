/**
 * Life Shape account backend (Google Apps Script).
 * Setup: create a Google Sheet, Extensions > Apps Script, paste this file, then
 * Deploy > New deployment > Web app > Execute as: Me, Access: Anyone.
 * Copy the web-app URL into js/core/config.js (SCRIPT_URL).
 */
const SALT = 'CHANGE_THIS_TO_A_LONG_RANDOM_STRING';

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName('Users');
  if (!sh) { sh = ss.insertSheet('Users'); sh.appendRow(['Created', 'Name', 'Email', 'PasswordHash']); }
  return sh;
}
function hash_(pw) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, SALT + pw);
  return bytes.map(b => ('0' + (b & 0xff).toString(16)).slice(-2)).join('');
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    const email = String(d.email || '').trim().toLowerCase(), pw = String(d.password || '');
    if (!email || pw.length < 6) return out_({ ok: false, error: 'Enter an email and a password of at least 6 characters.' });
    const sh = sheet_(), rows = sh.getDataRange().getValues();
    const row = rows.slice(1).find(r => String(r[2]).toLowerCase() === email);
    if (d.action === 'signup') {
      if (row) return out_({ ok: false, error: 'An account with this email already exists. Log in instead.' });
      const name = String(d.name || '').trim() || email;
      sh.appendRow([new Date(), name, email, hash_(pw)]);
      return out_({ ok: true, name: name, email: email });
    }
    if (d.action === 'login') {
      if (!row || row[3] !== hash_(pw)) return out_({ ok: false, error: 'Email or password is incorrect.' });
      return out_({ ok: true, name: row[1], email: email });
    }
    return out_({ ok: false, error: 'Unknown request.' });
  } catch (err) { return out_({ ok: false, error: 'Server error. Try again.' }); }
}
