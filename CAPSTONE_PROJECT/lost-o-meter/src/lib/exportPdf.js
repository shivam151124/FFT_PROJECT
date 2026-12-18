import { jsPDF } from 'jspdf';
import { pctOrDash } from './analytics';

function shorten(text, max) {
  return text.length > max ? text.substring(0, max - 3) + '...' : text;
}

function drawTableHeader(doc, y) {
  doc.setFillColor(237, 243, 240);
  doc.rect(14, y, 182, 8, 'F');
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(23, 51, 43);
  doc.text('Slide', 16, y + 5);
  doc.text('Heading', 32, y + 5);
  doc.text('Peak lost', 105, y + 5);
  doc.text('Lost / Got it', 128, y + 5);
  doc.text('Resolved', 156, y + 5);
  doc.text('Nudged', 180, y + 5);
  doc.setFont('helvetica', 'normal');
  return y + 13;
}

export function exportReportToPdf(sessionReport, sessionTitle = 'Lost-o-meter session', dateText = '') {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  doc.setFillColor(23, 51, 43);
  doc.rect(0, 0, 210, 24, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('Lost-o-meter report', 14, 15);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(dateText || new Date().toLocaleDateString(), 196, 15, { align: 'right' });

  let y = 34;

  doc.setTextColor(23, 51, 43);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text(shorten(sessionTitle, 60), 14, y);
  y += 7;

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(77, 95, 88);
  const durationMin = Math.max(1, Math.round(sessionReport.durationSeconds / 60));
  const summary = `Students: ${sessionReport.totalStudents}   ·   Duration: ${durationMin} min   ·   Signals: ${sessionReport.totalSignals}   ·   Resolved: ${pctOrDash(sessionReport.overallResolutionRate)}   ·   Nudge limit: ${sessionReport.thresholdPct}%`;
  const summaryLines = doc.splitTextToSize(summary, 182);
  doc.text(summaryLines, 14, y);
  y += summaryLines.length * 5 + 7;

  if (sessionReport.topReTeachList && sessionReport.topReTeachList.length > 0) {
    const boxHeight = 14 + sessionReport.topReTeachList.length * 6;
    doc.setFillColor(253, 242, 239);
    doc.setDrawColor(181, 64, 29);
    doc.roundedRect(14, y, 182, boxHeight, 2, 2, 'FD');

    doc.setTextColor(181, 64, 29);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('Start the next class with these slides', 20, y + 8);

    doc.setFontSize(9);
    doc.setTextColor(23, 51, 43);
    doc.setFont('helvetica', 'normal');
    sessionReport.topReTeachList.forEach((item, idx) => {
      const resolved = item.resolutionRate === null ? '' : `, ${item.resolutionRate}% resolved`;
      const line = `${idx + 1}. Slide ${item.slideNo}: ${shorten(item.heading, 48)}  (peak ${item.peakLostPct}% lost, ${item.lostTaps} taps${resolved})`;
      doc.text(line, 20, y + 15 + idx * 6);
    });

    y += boxHeight + 10;
  }

  doc.setTextColor(23, 51, 43);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('All slides', 14, y);
  y += 4;
  y = drawTableHeader(doc, y);

  sessionReport.slideMetrics.forEach((slide) => {
    if (y > 275) {
      doc.addPage();
      y = drawTableHeader(doc, 16);
    }

    if (slide.peakLostPct >= sessionReport.thresholdPct) {
      doc.setFillColor(253, 242, 239);
      doc.rect(14, y - 4.5, 182, 7, 'F');
      doc.setTextColor(181, 64, 29);
    } else {
      doc.setTextColor(23, 51, 43);
    }

    doc.text(String(slide.slideNo), 16, y);
    doc.text(shorten(slide.heading, 44), 32, y);
    doc.text(`${slide.peakLostPct}%`, 105, y);
    doc.text(`${slide.lostTaps} / ${slide.gotItTaps}`, 128, y);
    doc.text(pctOrDash(slide.resolutionRate), 156, y);
    doc.text(slide.nudged ? 'Yes' : 'No', 180, y);

    y += 7;
  });

  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    doc.setFontSize(8);
    doc.setTextColor(88, 112, 104);
    doc.text('Lost-o-meter  ·  Frontend Frameworks & Technologies capstone  ·  Alliance University', 14, 288);
    doc.text(`Page ${p} of ${pages}`, 196, 288, { align: 'right' });
  }

  doc.save(`${sessionTitle.replace(/[^\w-]+/g, '_')}_report.pdf`);
}
