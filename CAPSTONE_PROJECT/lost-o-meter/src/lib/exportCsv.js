function csvText(value) {
  let text = String(value || '');
  if (/^[=+\-@]/.test(text)) {
    text = "'" + text;
  }
  return `"${text.replace(/"/g, '""')}"`;
}

export function exportReportToCsv(sessionReport, sessionTitle = 'Lost-o-meter session') {
  const headers = [
    'Slide',
    'Heading',
    'Peak lost (%)',
    'Total signals',
    'Lost taps',
    'Got it taps',
    'Expired',
    'Resolved (%)',
    'Time on slide (s)',
    'Carried over',
    'Nudged'
  ];

  const rows = sessionReport.slideMetrics.map((s) => [
    s.slideNo,
    csvText(s.heading),
    s.peakLostPct,
    s.totalSignals,
    s.lostTaps,
    s.gotItTaps,
    s.expiredCount,
    s.resolutionRate === null ? '' : s.resolutionRate,
    s.timeSpentSeconds,
    s.carriedOver ? 'Yes' : 'No',
    s.nudged ? 'Yes' : 'No'
  ]);

  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
  const blob = new Blob(['﻿' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${sessionTitle.replace(/[^\w-]+/g, '_')}_report.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
