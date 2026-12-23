/**
 * Life Shape account backend (Google Apps Script).
 *
 * Setup:
 * 1. Open the Google Sheet you want to use, then Extensions > Apps Script.
 *    This script is bound to that sheet, so accounts are saved inside it.
 * 2. Paste this file, set SALT, and name the tab/sender below if you like.
 * 3. Run any function once (for example doPost) to approve the permissions
 *    for Sheets and Gmail.
 * 4. Deploy > New deployment > Web app > Execute as: Me, Access: Anyone.
 * 5. Copy the web-app URL into js/core/config.js (SCRIPT_URL).
 * After any later edit: Deploy > Manage deployments > Edit > New version.
 */
const SALT = 'CHANGE_THIS_TO_A_LONG_RANDOM_STRING'; // set the real value only here in Apps Script, not in GitHub

// ----- Your names: change freely -----
const SHEET_NAME  = 'Users';          // tab inside this spreadsheet that stores accounts
const APP_NAME    = 'Life Shape';     // shown in emails
const SITE_URL    = 'https://YOURNAME.github.io/life-shape/'; // link in the email button
const SENDER_NAME = 'Life Shape';     // "from" name on emails
const SEND_PASSWORD_IN_EMAIL = false;  // set false to leave the password out of emails

const HEADERS = ['Created', 'Name', 'Email', 'PasswordHash', 'LastLogin', 'LoginCount'];

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet(); // the sheet this script lives in
  let sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
  const head = sh.getRange(1, 1, 1, HEADERS.length).getValues()[0];
  if (head.join('|') !== HEADERS.join('|')) sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
  return sh;
}
function hash_(pw) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, SALT + pw);
  return bytes.map(b => ('0' + (b & 0xff).toString(16)).slice(-2)).join('');
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function esc_(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function fmt_(d) { return Utilities.formatDate(new Date(d), Session.getScriptTimeZone(), 'EEE d MMM yyyy, HH:mm'); }

function sendEmail_(kind, p) {
  try {
    const isNew = kind === 'signup';
    const subject = isNew ? `Welcome to ${APP_NAME}, ${p.name}` : `You're logged in to ${APP_NAME}`;
    const rows = [
      ['Name', p.name], ['Email', p.email],
      ['Password', SEND_PASSWORD_IN_EMAIL ? p.password : 'Hidden for your security'],
      ['Account created', fmt_(p.created)], ['This login', fmt_(p.now)], ['Total logins', p.logins]
    ];
    const table = rows.map(r => `<tr><td style="padding:6px 14px 6px 0;color:#5b6b8c">${r[0]}</td><td style="padding:6px 0;font-weight:600">${esc_(r[1])}</td></tr>`).join('');
    const html = `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#0a1b3d">
      <h2 style="color:#1f5bff;margin-bottom:4px">${isNew ? 'Welcome aboard' : 'Welcome back'}, ${esc_(p.name)}</h2>
      <p>${isNew ? `Your ${APP_NAME} account is ready.` : `You just logged in to ${APP_NAME}.`} Here are your profile details.</p>
      <table style="border-collapse:collapse;margin:12px 0">${table}</table>
      <h3 style="margin:20px 0 6px">Thank you report</h3>
      <p style="margin:0">Thank you for being part of ${APP_NAME}. ${isNew
        ? 'This is your first session: you now have an endless world, real physics and shapes waiting for you.'
        : `This was login number ${esc_(p.logins)}. Every world you build here is yours.`}</p>
      <p style="margin:18px 0"><a href="${SITE_URL}" style="background:#1f5bff;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:600">Open ${APP_NAME}</a></p>
      <p style="color:#5b6b8c;font-size:12px">${SEND_PASSWORD_IN_EMAIL ? 'This email contains your password. Delete it after reading and do not forward it. ' : ''}If this was not you, reply to this email.</p></div>`;
    MailApp.sendEmail({ to: p.email, subject: subject, htmlBody: html, name: SENDER_NAME });
  } catch (err) { console.error('Email failed: ' + err); } // an email problem must never block the login
}

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    const email = String(d.email || '').trim().toLowerCase(), pw = String(d.password || '');
    if (!email || pw.length < 6) return out_({ ok: false, error: 'Enter an email and a password of at least 6 characters.' });
    const cache = CacheService.getScriptCache(), tries = Number(cache.get('t:' + email)) || 0;
    if (tries >= 10) return out_({ ok: false, error: 'Too many attempts. Wait 10 minutes.' });
    cache.put('t:' + email, String(tries + 1), 600);
    LockService.getScriptLock().waitLock(10000);
    const sh = sheet_(), rows = sh.getDataRange().getValues();
    const idx = rows.findIndex((r, i) => i > 0 && String(r[2]).toLowerCase() === email);
    const now = new Date();

    if (d.action === 'signup') {
      if (idx > 0) return out_({ ok: false, error: 'An account with this email already exists. Log in instead.' });
      const name = (String(d.name || '').trim() || email).replace(/^[=+\-@]+/, '').slice(0, 60);
      if (!/^[^\s@=+\-][^\s@]*@[^\s@]+\.[^\s@]+$/.test(email)) return out_({ ok: false, error: 'Enter a valid email address.' });
      sh.appendRow([now, name, email, hash_(pw), now, 1]);
      sendEmail_('signup', { name, email, password: pw, created: now, now, logins: 1 });
      return out_({ ok: true, name: name, email: email });
    }
    if (d.action === 'login') {
      if (idx < 0 || rows[idx][3] !== hash_(pw)) return out_({ ok: false, error: 'Email or password is incorrect.' });
      const logins = (Number(rows[idx][5]) || 0) + 1;
      sh.getRange(idx + 1, 5, 1, 2).setValues([[now, logins]]);
      sendEmail_('login', { name: rows[idx][1], email, password: pw, created: rows[idx][0], now, logins });
      return out_({ ok: true, name: rows[idx][1], email: email });
    }
    return out_({ ok: false, error: 'Unknown request.' });
  } catch (err) { return out_({ ok: false, error: 'Server error. Try again.' }); }
}
