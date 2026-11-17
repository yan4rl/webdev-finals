// saves each contact form message as a new row. Row 1 headers: Timestamp | Name | Email | Message
const SHEET_NAME = 'Messages'; // tab name (falls back to the first tab)

function doPost(e) {
  try {
    const p = e.parameter || {};
    const name = clean(p.name, 100);
    const email = clean(p.email, 150);
    const message = clean(p.message, 2000);

    if (!name || !email || !message) return reply({ ok: false, error: 'missing' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return reply({ ok: false, error: 'email' });

    const book = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = book.getSheetByName(SHEET_NAME) || book.getSheets()[0];
    sheet.appendRow([new Date(), name, email, message]);
    return reply({ ok: true });
  } catch (err) {
    return reply({ ok: false, error: 'server' });
  }
}

// trim, cap length, and stop "=1+1" style text from running as a formula
function clean(value, max) {
  const v = String(value || '').trim().slice(0, max);
  return /^[=+\-@]/.test(v) ? "'" + v : v;
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
