const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });
const mysql = require('mysql2/promise');

const outDir = path.resolve(__dirname, '..', 'reports');
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

const tests = [
  { id: 1, name: 'Display all unpaid fines', sql: "SELECT * FROM fines WHERE fine_status = 'unpaid';" },
  { id: 2, name: 'View payments for resident 3', sql: `SELECT p.* FROM payments p JOIN fines f ON p.fine_id = f.fine_id JOIN violations v ON f.violation_id = v.violation_id WHERE v.resident_id = 3;` },
  { id: 3, name: 'Residents with outstanding fines', sql: "SELECT r.full_name, v.violation_id, f.fine_id, f.amount FROM residents r JOIN violations v ON r.resident_id = v.resident_id JOIN fines f ON v.violation_id = f.violation_id WHERE f.fine_status = 'unpaid';" },
  { id: 4, name: 'Unpaid fines with dates', sql: "SELECT fine_id, amount, issued_date FROM fines WHERE fine_status = 'unpaid';" },
  { id: 5, name: 'Display paid fines', sql: "SELECT * FROM fines WHERE fine_status = 'paid';" },
  { id: 6, name: 'Display resident records', sql: "SELECT * FROM residents ORDER BY resident_id;" },
  { id: 7, name: 'Display payment records', sql: "SELECT * FROM payments ORDER BY payment_id;" },
  { id: 8, name: 'Display audit logs', sql: "SELECT * FROM audit_logs ORDER BY log_id;" },
  { id: 9, name: 'Display user preferences', sql: "SELECT * FROM user_preferences ORDER BY user_id;" },
  { id: 10, name: 'Display violation summary', sql: "SELECT vt.type_name, COUNT(v.violation_id) AS violation_count FROM violation_types vt LEFT JOIN violations v ON vt.type_id = v.type_id GROUP BY vt.type_name ORDER BY vt.type_name;" }
];

async function run() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASS || '',
    database: process.env.DB_NAME || 'brgy_finetrack',
    multipleStatements: false
  });

  console.log('Connected to DB, running tests...');

  for (const t of tests) {
    try {
      const [rows] = await connection.execute(t.sql);
      const jsonPath = path.join(outDir, `figure${t.id}.json`);
      const csvPath = path.join(outDir, `figure${t.id}.csv`);
      const htmlPath = path.join(outDir, `figure${t.id}.html`);

      fs.writeFileSync(jsonPath, JSON.stringify(rows, null, 2));

      // Write CSV
      if (Array.isArray(rows) && rows.length > 0) {
        const cols = Object.keys(rows[0]);
        const csv = [cols.join(',')]
          .concat(rows.map(r => cols.map(c => JSON.stringify(r[c] === null ? '' : r[c])).join(','))).join('\n');
        fs.writeFileSync(csvPath, csv);
      } else {
        fs.writeFileSync(csvPath, '');
      }

      // Write simple HTML
      const html = `<!doctype html><html><head><meta charset="utf-8"><title>Figure ${t.id} - ${t.name}</title><style>table{border-collapse:collapse;width:100%}th,td{border:1px solid #ccc;padding:6px;text-align:left}</style></head><body><h2>Figure ${t.id}: ${t.name}</h2>` +
        (Array.isArray(rows) && rows.length > 0 ? '<table><thead><tr>' + Object.keys(rows[0]).map(h => `<th>${h}</th>`).join('') + '</tr></thead><tbody>' + rows.map(r => '<tr>' + Object.values(r).map(v => `<td>${(v===null?'':escapeHtml(String(v)))}</td>`).join('') + '</tr>').join('') + '</tbody></table>' : `<pre>${escapeHtml(JSON.stringify(rows, null, 2))}</pre>`) +
        `</body></html>`;
      fs.writeFileSync(htmlPath, html);

      console.log(`Saved Figure ${t.id} -> ${jsonPath}, ${csvPath}, ${htmlPath}`);
    } catch (err) {
      console.error(`Test ${t.id} failed:`, err.message);
      const errPath = path.join(outDir, `figure${t.id}_error.txt`);
      fs.writeFileSync(errPath, err.stack || err.message);
    }
  }

  await connection.end();
  console.log('All tests completed. Outputs are in backend/reports/');
}

function escapeHtml(str) {
  return str.replace(/[&<>\"]/g, s => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[s]));
}

run().catch(err => {
  console.error('Runner failed:', err);
  process.exit(1);
});
