import React from 'react';
import Icon from '../Icon';

export default function SilentNudge({ isNudged, currentSlide, lostPct, thresholdPct }) {
  if (!isNudged) return null;

  return (
    <div role="alert" className="bg-lost-dark text-white p-3 pl-4 rounded-xl shadow-md flex items-center gap-3 mb-4 animate-fadeIn">
      <Icon name="warning" className="w-6 h-6 flex-shrink-0" />
      <div>
        <p className="text-sm font-bold">
          {lostPct}% of the class is lost on slide {currentSlide}
        </p>
        <p className="text-sm text-white/90">
          That is over your {thresholdPct}% limit. Maybe pause for a quick check-in.
        </p>
      </div>
    </div>
  );
}
