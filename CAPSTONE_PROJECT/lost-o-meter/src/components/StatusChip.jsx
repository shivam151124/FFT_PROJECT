import React from 'react';

const LABELS = { DRAFT: 'Not started', LIVE: 'Live', ENDED: 'Ended' };

export default function StatusChip({ status }) {
  let classes = 'bg-gray-100 text-gray-700';
  if (status === 'LIVE') classes = 'bg-amber-accent text-forest-900';
  if (status === 'ENDED') classes = 'bg-forest-100 text-forest-900';

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-0.5 rounded-full ${classes}`}>
      {status === 'LIVE' && <span className="w-1.5 h-1.5 rounded-full bg-forest-900 motion-safe:animate-pulse" />}
      {LABELS[status] || status}
    </span>
  );
}
