import React from 'react';
import { exportReportToCsv } from '../../lib/exportCsv';
import { exportReportToPdf } from '../../lib/exportPdf';
import Icon from '../Icon';

export default function ExportBar({ sessionReport, sessionTitle, dateText }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={() => exportReportToCsv(sessionReport, sessionTitle)}
        className="min-h-[44px] px-4 bg-white hover:bg-forest-50 text-forest-900 font-bold text-sm rounded-xl border border-forest-200 shadow-sm flex items-center gap-2 transition-colors"
      >
        <Icon name="csv" />
        Download CSV
      </button>

      <button
        type="button"
        onClick={() => exportReportToPdf(sessionReport, sessionTitle, dateText)}
        className="min-h-[44px] px-4 bg-forest-900 hover:bg-forest-700 text-white font-bold text-sm rounded-xl shadow-sm flex items-center gap-2 transition-colors"
      >
        <Icon name="download" />
        Download PDF
      </button>
    </div>
  );
}
