import React from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
  CartesianGrid
} from 'recharts';

function clock(time, withSeconds) {
  const d = new Date(time);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return withSeconds ? `${hh}:${mm}:${ss}` : `${hh}:${mm}`;
}

export default function TimelineChart({ timeline = [], thresholdPct = 25 }) {
  const latest = timeline.length > 0 ? timeline[timeline.length - 1].lostPct : 0;

  return (
    <section aria-labelledby="timeline-title" className="bg-white p-6 rounded-2xl border border-forest-100 shadow-sm">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <h2 id="timeline-title" className="text-xs font-bold text-forest-600 uppercase tracking-wider">
            Last 10 minutes
          </h2>
          <p className="text-xs text-forest-600 mt-0.5">
            Share of the class marked lost
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs text-forest-600 flex-shrink-0">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-forest-700 rounded" />
            % lost
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 border-t-2 border-dashed border-lost-dark" />
            {thresholdPct}% limit
          </span>
        </div>
      </div>

      <div
        className="h-44 w-full"
        role="img"
        aria-label={`Line chart of the share of students marked lost over the last 10 minutes. Latest reading ${latest}%.`}
      >
        {timeline.length === 0 ? (
          <div className="h-full flex items-center justify-center text-sm text-forest-600">
            The chart fills in every few seconds once students join.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={timeline} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid stroke="#E5EDE9" vertical={false} />
              <XAxis
                dataKey="time"
                tickFormatter={(t) => clock(t, false)}
                minTickGap={40}
                tick={{ fontSize: 11, fill: '#3D5A50' }}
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
                content={({ active, payload }) => {
                  if (!active || !payload || !payload.length) return null;
                  const item = payload[0].payload;
                  return (
                    <div className="bg-forest-900 text-white p-2 rounded-lg shadow text-xs tabular-nums">
                      <div className="font-bold">{clock(item.time, true)}</div>
                      <div>Lost: <span className="text-amber-accent font-bold">{item.lostPct}%</span></div>
                      <div>Slide {item.slide}</div>
                    </div>
                  );
                }}
              />
              <ReferenceLine
                y={thresholdPct}
                stroke="#B5401D"
                strokeDasharray="4 4"
                strokeWidth={1.5}
              />
              <Line
                type="monotone"
                dataKey="lostPct"
                stroke="#2E7D5B"
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </section>
  );
}
