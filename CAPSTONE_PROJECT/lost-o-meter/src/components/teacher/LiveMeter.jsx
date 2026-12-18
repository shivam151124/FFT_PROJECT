import React from 'react';

export default function LiveMeter({ lostPct, lostCount, totalPresent, thresholdPct, isNudged }) {
  const circumference = 2 * Math.PI * 56;
  const strokeDashoffset = circumference - (lostPct / 100) * circumference;

  let statusText = 'Most of the class is following.';
  if (totalPresent === 0) {
    statusText = 'Waiting for students to join.';
  } else if (isNudged) {
    statusText = 'Over your limit. A quick check-in could help.';
  }

  return (
    <section
      aria-labelledby="meter-title"
      className={`p-6 rounded-2xl border shadow-sm transition-colors ${
        isNudged ? 'bg-lost-light border-lost' : 'bg-white border-forest-100'
      }`}
    >
      <div className="flex items-center justify-between gap-3 mb-4">
        <h2 id="meter-title" className="text-xs font-bold text-forest-600 uppercase tracking-wider">
          Live meter
        </h2>
        <span className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${
          isNudged ? 'bg-lost-dark text-white' : 'bg-forest-100 text-forest-900'
        }`}>
          {isNudged ? `Over ${thresholdPct}% limit` : `Limit ${thresholdPct}%`}
        </span>
      </div>

      <div className="flex items-center justify-around gap-6">
        <div className="relative w-32 h-32 flex items-center justify-center flex-shrink-0">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 128 128" aria-hidden="true">
            <circle
              cx="64"
              cy="64"
              r="56"
              stroke="currentColor"
              strokeWidth="10"
              className="text-forest-100"
              fill="transparent"
            />
            <circle
              cx="64"
              cy="64"
              r="56"
              stroke="currentColor"
              strokeWidth="10"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              className={`transition-[stroke-dashoffset] duration-500 ${
                isNudged ? 'text-lost' : (lostPct >= 15 ? 'text-amber-accent' : 'text-forest-700')
              }`}
              fill="transparent"
            />
          </svg>

          <div className="absolute flex flex-col items-center justify-center text-center">
            <span className={`text-3xl font-extrabold ${isNudged ? 'text-lost-dark' : 'text-forest-900'}`}>
              {lostPct}%
            </span>
            <span className="text-[11px] uppercase font-bold text-forest-600">
              lost
            </span>
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <div className="text-xs text-forest-600">Students lost</div>
            <div className="text-2xl font-bold text-forest-900 tabular-nums">
              {lostCount} <span className="text-sm font-normal text-forest-600">of {totalPresent}</span>
            </div>
          </div>
          <div>
            <div className="text-xs text-forest-600">Right now</div>
            <div className="text-sm font-semibold text-forest-800 max-w-[12rem] text-pretty">
              {statusText}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
