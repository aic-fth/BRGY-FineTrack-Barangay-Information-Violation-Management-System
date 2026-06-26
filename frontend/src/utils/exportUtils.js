import jsPDF from 'jspdf';

export const exportToCSV = (data, filename) => {
  if (!data || !data.length) return;
  const headers = Object.keys(data[0]).join(",");
  const rows = data.map(obj => 
    Object.values(obj).map(val => `"${val}"`).join(",")
  );
  const csvContent = "data:text/csv;charset=utf-8," + [headers, ...rows].join("\n");
  
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  link.remove();
};

// PHASE 5: Printable PDF Reports (manual table)
export const exportIncidentReport = (incidents, title = 'BRGY-FINETRACK: OFFICIAL INCIDENT REPORT') => {
  if (!incidents || !incidents.length) return;
  
  const doc = new jsPDF();
  doc.setFontSize(18);
  doc.setTextColor(0, 150, 255);
  doc.text(title, 14, 22);
  
  doc.setFontSize(10);
  doc.setTextColor(100);
  doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 30);
  doc.text(`Total Incidents: ${incidents.length}`, 14, 36);
  
  // Manual table header
  let yPos = 46;
  doc.setFontSize(9);
  doc.setTextColor(0);
  doc.setFillColor(200, 220, 255);
  doc.rect(14, yPos - 4, 182, 8, 'F');
  doc.text("Date", 16, yPos);
  doc.text("Resident", 50, yPos);
  doc.text("Violation", 90, yPos);
  doc.text("Severity", 145, yPos);
  doc.text("Status", 170, yPos);
  
  // Table rows
  yPos += 8;
  doc.setTextColor(60);
  incidents.forEach((inc, index) => {
    if (yPos > 270) {
      doc.addPage();
      yPos = 20;
    }
    if (index % 2 === 0) {
      doc.setFillColor(245, 250, 255);
      doc.rect(14, yPos - 4, 182, 6, 'F');
    }
    doc.text(String(new Date(inc.violation_date).toLocaleDateString()), 16, yPos);
    doc.text(String(inc.resident_id || '').slice(0, 12), 50, yPos);
    doc.text(String(inc.ViolationType?.type_name || 'Unknown').slice(0, 20), 90, yPos);
    doc.text(String(inc.severity || 'N/A'), 145, yPos);
    doc.text(String(inc.status || 'N/A'), 170, yPos);
    yPos += 6;
  });
  
  doc.save(`Brgy_Report_${Date.now()}.pdf`);
};

export const exportSummaryPDF = ({ title, subtitle, stats = {}, data = [] }) => {
  const doc = new jsPDF();
  doc.setFontSize(18);
  doc.setTextColor(0, 150, 255);
  doc.text(title || 'BRGY-FineTrack Summary', 14, 20);
  
  doc.setFontSize(11);
  doc.setTextColor(80);
  doc.text(subtitle || `Generated: ${new Date().toLocaleString()}`, 14, 28);
  
  let yPos = 40;
  doc.setFontSize(12);
  doc.setTextColor(0);
  Object.entries(stats).forEach(([key, value]) => {
    doc.text(`${key}: ${value}`, 14, yPos);
    yPos += 8;
  });
  
  if (data.length > 0 && yPos < 250) {
    yPos += 10;
    doc.setFontSize(10);
    doc.setTextColor(0);
    const columns = Object.keys(data[0]);
    doc.setFillColor(200, 220, 255);
    doc.rect(14, yPos - 4, 182, 6, 'F');
    doc.text(columns.join(" | "), 16, yPos);
    yPos += 6;
    
    doc.setTextColor(60);
    data.slice(0, 30).forEach((row, idx) => {
      if (idx % 2 === 0) {
        doc.setFillColor(245, 250, 255);
        doc.rect(14, yPos - 4, 182, 6, 'F');
      }
      doc.text(columns.map(col => String(row[col] ?? '')).join(" | "), 16, yPos);
      yPos += 6;
    });
  }
  
  doc.save(`Summary_${Date.now()}.pdf`);
};
