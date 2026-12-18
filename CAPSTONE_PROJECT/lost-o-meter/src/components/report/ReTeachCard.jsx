import React from 'react';
import Icon from '../Icon';
import { pctOrDash } from '../../lib/analytics';

function adviceFor(slide, thresholdPct) {
  if (slide.carriedOver) {
    return 'The confusion carried on from the slide before. Go over that idea first.';
  }
  if (slide.peakLostPct >= thresholdPct) {
    return 'Over your limit. Explain this one again at the start of the next class.';
  }
  return 'A few students were unsure. A quick warm-up question should be enough.';
}

export default function ReTeachCard({ topReTeachList = [], thresholdPct = 25 }) {
  if (topReTeachList.length === 0) {
    return (
      <section className="bg-white border border-forest-100 rounded-2xl p-6 text-center shadow-sm">
        <Icon name="check" className="w-8 h-8 mx-auto text-forest-700 mb-2" />
        <h2 className="text-base font-bold text-forest-900">
          Nobody was marked lost
        </h2>
        <p className="text-sm text-forest-600 mt-1">
          No student tapped "I'm lost" during this session.
        </p>
      </section>
    );
  }

  return (
    <section aria-labelledby="reteach-title" className="bg-white p-6 rounded-2xl border border-forest-100 shadow-sm">
      <h2 id="reteach-title" className="text-base font-bold text-forest-900">
        Start the next class with these
      </h2>
      <p className="text-sm text-forest-600 mb-4">
        The slides where the most students were lost.
      </p>

      <ol className="space-y-3">
        {topReTeachList.map((slide, idx) => {
          const over = slide.peakLostPct >= thresholdPct;
          return (
            <li
              key={slide.slideNo}
              className={`p-4 rounded-xl border flex flex-col md:flex-row md:items-center justify-between gap-3 ${
                over ? 'bg-lost-light border-lost/40' : 'bg-forest-50 border-forest-100'
              }`}
            >
              <div className="flex items-start gap-3">
                <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-extrabold flex-shrink-0 text-white ${
                  over ? 'bg-lost-dark' : 'bg-forest-700'
                }`}>
                  {idx + 1}
                </span>
                <div>
                  <h3 className="text-sm font-bold text-forest-900">
                    Slide {slide.slideNo}: {slide.heading}
                  </h3>
                  <p className="text-sm text-forest-600 mt-0.5 text-pretty">
                    {adviceFor(slide, thresholdPct)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4 flex-shrink-0 self-end md:self-center">
                <div className="text-right">
                  <div className={`text-base font-extrabold ${over ? 'text-lost-dark' : 'text-forest-900'}`}>
                    {slide.peakLostPct}%
                  </div>
                  <div className="text-[11px] font-semibold text-forest-600 uppercase">Peak lost</div>
                </div>
                <div className="text-right border-l border-forest-200 pl-4">
                  <div className="text-base font-extrabold text-forest-700">
                    {pctOrDash(slide.resolutionRate)}
                  </div>
                  <div className="text-[11px] font-semibold text-forest-600 uppercase">Resolved</div>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
