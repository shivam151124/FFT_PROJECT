import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  ReferenceLine,
  CartesianGrid,
  LabelList,
} from 'recharts';

const OVER = '#E4572E';
const MIDDLE = '#F2A93B';
const LOW = '#8FB9A8';

export default function ReportChart({ slideMetrics = [], thresholdPct = 25 }) {
  const barColor = (val) => {
    if (val >= thresholdPct) return OVER;
    if (val >= 15) return MIDDLE;
    return LOW;
  };

  let worst = null;
  slideMetrics.forEach((s) => {
    if (!worst || s.peakLostPct > worst.peakLostPct) worst = s;
  });
  const summary = worst && worst.peakLostPct > 0
    ? `Bar chart of the peak share of the class lost on each of ${slideMetrics.length} slides. The highest was slide ${worst.slideNo} at ${worst.peakLostPct}%.`
    : `Bar chart of the peak share of the class lost on each of ${slideMetrics.length} slides. Nobody was marked lost.`;

  return (
    <section aria-labelledby="chart-title" className="bg-white p-6 rounded-2xl border border-forest-100 shadow-sm">
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-3 mb-4">
        <div>
          <h2 id="chart-title" className="text-base font-bold text-forest-900">
            Peak % of the class lost, per slide
          </h2>
          <p className="text-sm text-forest-600">
            Exact numbers are in the table below.
          </p>
        </div>
        <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-forest-600">
          <li className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-lost" />
            {thresholdPct}% or more
          </li>
          {thresholdPct > 15 && (
            <li className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-amber-accent" />
              {thresholdPct - 1 > 15 ? `15 to ${thresholdPct - 1}%` : '15%'}
            </li>
          )}
          <li className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-forest-300" />
            Under {Math.min(15, thresholdPct)}%
          </li>
        </ul>
      </div>

      <div className="h-72 w-full" role="img" aria-label={summary}>
        {slideMetrics.length === 0 ? (
          <div className="h-full flex items-center justify-center text-sm text-forest-600">
            No slide data for this session.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={slideMetrics} margin={{ top: 24, right: 12, left: -16, bottom: 20 }}>
              <CartesianGrid stroke="#E5EDE9" vertical={false} />
              <XAxis
                dataKey="slideNo"
                tick={{ fontSize: 11, fill: '#3D5A50' }}
                label={{ value: 'Slide', position: 'insideBottom', offset: -10, fontSize: 11, fill: '#3D5A50' }}
                tickLine={false}
                axisLine={{ stroke: '#C9D8D1' }}
              />
              <YAxis
                domain={[0, 100]}
                ticks={[0, 25, 50, 75, 100]}
                tick={{ fontSize: 11, fill: '#3D5A50' }}
                tickFormatter={(val) => `${val}%`}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                cursor={{ fill: '#EDF3F0' }}
                content={({ active, payload }) => {
                  if (!active || !payload || !payload.length) return null;
                  const item = payload[0].payload;
                  return (
                    <div className="bg-forest-900 text-white p-3 rounded-xl shadow-lg text-xs space-y-1 max-w-[16rem]">
                      <div className="font-bold border-b border-forest-700 pb-1">
                        Slide {item.slideNo}: {item.heading}
                      </div>
                      <div>Peak lost: <span className="font-bold">{item.peakLostPct}%</span></div>
                      <div>Lost taps: {item.lostTaps} · Got it: {item.gotItTaps}</div>
                      {item.carriedOver && (
                        <div className="text-amber-accent font-bold">Carried over from the slide before</div>
                      )}
                    </div>
                  );
                }}
              />
              <ReferenceLine
                y={thresholdPct}
                stroke="#B5401D"
                strokeDasharray="4 4"
                strokeWidth={1.5}
                label={{ value: `${thresholdPct}% limit`, fill: '#B5401D', fontSize: 11, position: 'insideTopRight' }}
              />
              <Bar dataKey="peakLostPct" radius={[4, 4, 0, 0]} maxBarSize={48} isAnimationActive={false}>
                {slideMetrics.map((entry) => (
                  <Cell key={entry.slideNo} fill={barColor(entry.peakLostPct)} />
                ))}
                <LabelList
                  dataKey="peakLostPct"
                  position="top"
                  formatter={(val) => (val >= thresholdPct ? `${val}%` : '')}
                  fill="#17332B"
                  fontSize={11}
                  fontWeight={700}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </section>
  );
}
