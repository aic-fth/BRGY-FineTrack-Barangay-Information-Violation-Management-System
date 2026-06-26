const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer');

async function run() {
  const reportsDir = path.resolve(__dirname, '..', 'reports');
  const outPdf = path.join(reportsDir, 'SYSTEM_TESTING_THESIS_STYLE.pdf');
  const outPdfSample = path.join(reportsDir, 'SYSTEM_TESTING_SAMPLE_STYLE.pdf');
  const files = fs.readdirSync(reportsDir)
    .filter(f => /^figure\d+\.html$/.test(f))
    .sort((a,b) => Number(a.match(/figure(\d+)\.html/)[1]) - Number(b.match(/figure(\d+)\.html/)[1]));

  if (files.length === 0) {
    console.error('No figure HTML files found in', reportsDir);
    process.exit(1);
  }

  const browser = await puppeteer.launch({ args: ['--no-sandbox','--disable-setuid-sandbox'] });
  const page = await browser.newPage();

  // Take individual screenshots
  for (const f of files) {
    const fileUrl = 'file://' + path.join(reportsDir, f);
    await page.goto(fileUrl, { waitUntil: 'networkidle0' });
    const pngPath = path.join(reportsDir, f.replace('.html', '.png'));
    await page.screenshot({ path: pngPath, fullPage: true });
    console.log('Saved', pngPath);
  }

  // Build thesis-style combined HTML
  let combined = `<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <title>SYSTEM TESTING</title>
  <style>
    @page { size: A4; margin: 20mm 16mm 20mm 16mm; }
    body { font-family: "Times New Roman", serif; color: #111; font-size: 12pt; line-height: 1.35; }
    .page { page-break-after: always; }
    .section-title { font-weight: 700; text-transform: uppercase; margin: 0 0 8px 0; }
    .section-text { margin: 0 0 14px 0; text-align: justify; }
    .panel {
      border: 1px solid #8fa3bf;
      padding: 6px;
      margin: 0 0 12px 0;
      break-inside: avoid;
      page-break-inside: avoid;
      background: #f8fbff;
    }
    .panel h4 {
      margin: 0 0 6px 0;
      font-size: 11.5pt;
      color: #1e3a5f;
      font-weight: 700;
    }
    .img-wrap { border: 1px solid #bcc9d8; background: #fff; padding: 4px; }
    .img-wrap img { width: 100%; height: auto; display: block; }
    .caption { margin-top: 4px; font-size: 10.5pt; color: #23384f; }
  </style>
</head>
<body>
  <div class="page">
    <h3 class="section-title">Screenshots</h3>
    <p class="section-text">The following screenshots provide visual evidence of the database functionality during system testing. Each figure corresponds to one test case output generated from the BRGY-FineTrack SQL validation workflow.</p>
`;

  for (const f of files) {
    const n = Number(f.match(/figure(\d+)\.html/)[1]);
    const png = `figure${n}.png`;
    combined += `
    <div class="panel">
      <h4>Figure ${n}</h4>
      <div class="img-wrap"><img src="${png}" alt="Figure ${n} screenshot"></div>
      <div class="caption">System Testing Output for TC-${String(n).padStart(2, '0')}</div>
    </div>`;

    if (n % 2 === 0 && n !== files.length) {
      combined += `</div><div class="page">`;
    }
  }

  combined += `
  </div>
</body>
</html>`;

  const tmpFile = path.join(reportsDir, 'combined_report.html');
  fs.writeFileSync(tmpFile, combined, 'utf8');

  await page.goto('file://' + tmpFile, { waitUntil: 'networkidle0' });
  await page.pdf({ path: outPdf, format: 'A4', printBackground: true });
  console.log('Saved PDF:', outPdf);

  // Build sample-like combined HTML (closer to provided screenshot format)
  const captions = {
    1: 'SQL Query and Result of list of all unpaid fines',
    2: 'SQL Query and Result of resident payment records',
    3: 'SQL Query and Result of residents with unpaid fines',
    4: 'SQL Query and Result of fines currently unpaid',
    5: 'SQL Query and Result of paid fines',
    6: 'SQL Query and Result of resident records',
    7: 'SQL Query and Result of payment records',
    8: 'SQL Query and Result of audit logs',
    9: 'SQL Query and Result of user preferences',
    10: 'SQL Query and Result of violation type summary'
  };

  const queries = {
    1: "SELECT * FROM fines WHERE fine_status = 'unpaid';",
    2: "SELECT p.* FROM payments p JOIN fines f ON p.fine_id = f.fine_id JOIN violations v ON f.violation_id = v.violation_id WHERE v.resident_id = 3;",
    3: "SELECT r.full_name, v.violation_id, f.fine_id, f.amount FROM residents r JOIN violations v ON r.resident_id = v.resident_id JOIN fines f ON v.violation_id = f.violation_id WHERE f.fine_status = 'unpaid';",
    4: "SELECT fine_id, amount, issued_date FROM fines WHERE fine_status = 'unpaid';",
    5: "SELECT * FROM fines WHERE fine_status = 'paid';",
    6: "SELECT * FROM residents ORDER BY resident_id;",
    7: "SELECT * FROM payments ORDER BY payment_id;",
    8: "SELECT * FROM audit_logs ORDER BY log_id;",
    9: "SELECT * FROM user_preferences ORDER BY user_id;",
    10: "SELECT vt.type_name, COUNT(v.violation_id) AS violation_count FROM violation_types vt LEFT JOIN violations v ON vt.type_id = v.type_id GROUP BY vt.type_name ORDER BY vt.type_name;"
  };

  const expectedOutputs = {
    1: 'List of all unpaid fines',
    2: 'All payment records for that resident',
    3: 'List of residents with unpaid fines and amounts',
    4: 'Unpaid fines with dates',
    5: 'List of paid fines',
    6: 'All resident records',
    7: 'All payment records',
    8: 'All audit log records',
    9: 'All user preference records',
    10: 'Violation counts by type'
  };

  let sampleHtml = `<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <title>System Testing Screenshots</title>
  <style>
    @page { size: A4; margin: 22mm 18mm 20mm 18mm; }
    body { font-family: "Times New Roman", serif; color: #111; font-size: 12pt; line-height: 1.25; }
    h3 { margin: 0 0 4px 0; font-size: 14pt; text-decoration: underline; }
    .intro { margin: 0 0 12px 16px; font-size: 12pt; }
    .section-title { margin: 8px 0 8px 0; font-size: 13pt; }
    .figure-block {
      margin: 0 0 14px 0;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .figure-image {
      border: 1px solid #888;
      padding: 4px;
      background: #fff;
    }
    .sql-box {
      margin: 6px 0 8px 0;
      border: 1px solid #b0b0b0;
      background: #f2f2f2;
      padding: 6px 8px;
      font-size: 10.5pt;
      line-height: 1.2;
      white-space: pre-wrap;
      word-break: break-word;
    }
    .expected-box {
      margin: 0 0 8px 0;
      border: 1px solid #d0c090;
      background: #fff8dc;
      padding: 6px 8px;
      font-size: 10.5pt;
      line-height: 1.2;
      white-space: pre-wrap;
      word-break: break-word;
    }
    .figure-image img {
      width: 100%;
      height: auto;
      display: block;
    }
    .figure-caption {
      margin: 6px 0 0 0;
      text-align: center;
      font-style: italic;
      font-size: 14pt;
    }
    .page { page-break-after: always; }
  </style>
</head>
<body>
  <div class="page">
    <h3>Screenshots</h3>
    <p class="intro">The following screenshots provide visual evidence of the database's functionality during testing:</p>
    <div class="section-title">Screenshot of outputs in Test Cases</div>
`;

  for (const f of files) {
    const n = Number(f.match(/figure(\d+)\.html/)[1]);
    const png = `figure${n}.png`;
    sampleHtml += `
    <div class="figure-block">
      <div class="sql-box">SQL Query:\n${queries[n] || 'SELECT ...;'}</div>
      <div class="expected-box">Expected Output:\n${expectedOutputs[n] || 'Expected output available in the figure result'}</div>
      <div class="figure-image"><img src="${png}" alt="Figure ${n}"></div>
      <div class="figure-caption">Figure ${n}: ${captions[n] || 'SQL Query and Result'}</div>
    </div>`;

    if (n % 2 === 0 && n !== files.length) {
      sampleHtml += `</div><div class="page">`;
    }
  }

  sampleHtml += `
  </div>
</body>
</html>`;

  const sampleFile = path.join(reportsDir, 'combined_sample_style.html');
  fs.writeFileSync(sampleFile, sampleHtml, 'utf8');

  await page.goto('file://' + sampleFile, { waitUntil: 'networkidle0' });
  await page.pdf({
    path: outPdfSample,
    format: 'A4',
    printBackground: true,
    displayHeaderFooter: true,
    headerTemplate: '<div></div>',
    footerTemplate: '<div style="width:100%;text-align:center;font-size:11px;color:#222;"><span class="pageNumber"></span></div>',
    margin: { top: '22mm', bottom: '18mm', left: '18mm', right: '18mm' }
  });
  console.log('Saved PDF:', outPdfSample);

  await browser.close();
}

run().catch(err => {
  console.error('Error generating PDF/screenshots:', err);
  process.exit(1);
});
