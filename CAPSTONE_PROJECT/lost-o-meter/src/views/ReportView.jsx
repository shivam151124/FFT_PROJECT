import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { rtdb, dbPaths, ref, get } from '../lib/firebase';
import { computeSessionReport, pctOrDash } from '../lib/analytics';
import ReportChart from '../components/report/ReportChart';
import ReTeachCard from '../components/report/ReTeachCard';
import ExportBar from '../components/report/ExportBar';
import Icon from '../components/Icon';

function formatTime(seconds) {
  if (!seconds) return '-';
  const min = Math.floor(seconds / 60);
  const sec = seconds % 60;
  if (min === 0) return `${sec}s`;
  return `${min}m ${String(sec).padStart(2, '0')}s`;
}

function StatTile({ label, value, note, valueClass }) {
  return (
    <div className="bg-white p-5 rounded-2xl border border-forest-100 shadow-sm">
      <span className="text-xs font-bold text-forest-600 uppercase tracking-wider block">
        {label}
      </span>
      <div className={`text-3xl font-black mt-1 ${valueClass || 'text-forest-900'}`}>
        {value}
      </div>
      <span className="text-xs text-forest-600">{note}</span>
    </div>
  );
}

export default function ReportView() {
  const { sessionId } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [report, setReport] = useState(null);
  const [session, setSession] = useState(null);
  const [lecture, setLecture] = useState(null);

  useEffect(() => {
    if (!sessionId) return;
    let cancelled = false;

    async function loadReport() {
      try {
        const sSnap = await get(ref(rtdb, dbPaths.session(sessionId)));
        const sData = sSnap.val();
        if (!sData) {
          if (!cancelled) setLoading(false);
          return;
        }

        const [viewsSnap, signalsSnap, partsSnap, lectureSnap] = await Promise.all([
          get(ref(rtdb, dbPaths.views(sessionId))),
          get(ref(rtdb, dbPaths.signals(sessionId))),
          get(ref(rtdb, dbPaths.participants(sessionId))),
          sData.lecture_id ? get(ref(rtdb, dbPaths.lecture(sData.lecture_id))) : Promise.resolve(null),
        ]);
        if (cancelled) return;

        const lectureData = lectureSnap ? lectureSnap.val() || {} : {};
        setSession(sData);
        setLecture(lectureData);
        setReport(computeSessionReport({
          slides: lectureData.slides || {},
          slideViews: viewsSnap.val() || {},
          signals: signalsSnap.val() || {},
          participants: partsSnap.val() || {},
          session: sData,
        }));
      } catch (err) {
        if (!cancelled) setLoadError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadReport();
    return () => {
      cancelled = true;
    };
  }, [sessionId]);

  if (loading) {
    return (
      <main role="status" className="min-h-screen bg-forest-50 flex flex-col items-center justify-center p-4">
        <div className="w-10 h-10 border-4 border-forest-200 border-t-forest-900 rounded-full motion-safe:animate-spin mb-3" />
        <p className="text-sm font-bold text-forest-900">Building the report...</p>
      </main>
    );
  }

  if (!report || !session) {
    return (
      <main className="min-h-screen bg-forest-50 flex flex-col items-center justify-center p-6 text-center">
        <h1 className="text-lg font-bold text-forest-900 mb-2">
          {loadError ? 'Could not load this report' : 'Report not found'}
        </h1>
        <p className="text-sm text-forest-600 mb-6 max-w-sm">
          {loadError || 'There is no session with this link. It may have been opened from an old bookmark.'}
        </p>
        <button
          type="button"
          onClick={() => navigate('/lectures')}
          className="min-h-[44px] px-5 bg-forest-900 hover:bg-forest-700 text-white font-bold text-sm rounded-xl shadow transition-colors"
        >
          Back to my lectures
        </button>
      </main>
    );
  }

  const sessionTitle = lecture && lecture.title ? lecture.title : `Session ${session.join_code}`;
  const durationMin = Math.max(1, Math.round(report.durationSeconds / 60));
  const dateText = new Date(session.started_at || session.created_at).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });
  const hardest = report.topReTeachList[0];

  return (
    <div className="min-h-screen bg-forest-50 p-4 md:p-8">
      <header className="max-w-5xl mx-auto flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-forest-200">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <button
              type="button"
              onClick={() => navigate('/lectures')}
              className="min-h-[32px] text-sm font-bold text-forest-700 hover:text-forest-900 flex items-center gap-1 rounded"
            >
              <Icon name="back" />
              My lectures
            </button>
            <span className="text-forest-400" aria-hidden="true">/</span>
            <span className="text-xs font-mono font-bold text-forest-900 bg-forest-100 px-2 py-0.5 rounded">
              {session.join_code}
            </span>
          </div>
          <h1 className="text-2xl font-black text-forest-900 tracking-tight text-balance">
            {sessionTitle}
          </h1>
          <p className="text-sm text-forest-600 mt-0.5">
            Report · {dateText} · {durationMin} min · nudge limit {report.thresholdPct}%
          </p>
        </div>

        <ExportBar
          sessionReport={report}
          sessionTitle={sessionTitle}
          dateText={dateText}
        />
      </header>

      <main className="max-w-5xl mx-auto mt-6 space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatTile label="Students" value={report.totalStudents} note="Joined anonymously" />
          <StatTile label="Signals" value={report.totalSignals} note="Taps during the session" />
          <StatTile
            label="Resolved"
            value={pctOrDash(report.overallResolutionRate)}
            note={'"Got it" before the signal expired'}
            valueClass="text-forest-700"
          />
          <StatTile
            label="Hardest slide"
            value={hardest ? `Slide ${hardest.slideNo}` : 'None'}
            note={hardest ? `Peak ${hardest.peakLostPct}% lost` : 'Nobody was marked lost'}
            valueClass={hardest ? 'text-lost-dark' : 'text-forest-900'}
          />
        </div>

        <ReTeachCard
          topReTeachList={report.topReTeachList}
          thresholdPct={report.thresholdPct}
        />

        <ReportChart
          slideMetrics={report.slideMetrics}
          thresholdPct={report.thresholdPct}
        />

        <section aria-labelledby="table-title" className="bg-white rounded-2xl border border-forest-100 shadow-sm p-6">
          <h2 id="table-title" className="text-base font-bold text-forest-900 mb-4">
            All slides
          </h2>

          <div className="overflow-x-auto">
            <table aria-labelledby="table-title" className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-forest-100 text-forest-600 uppercase text-xs tracking-wider">
                  <th className="py-2.5 px-3 font-bold">Slide</th>
                  <th className="py-2.5 px-3 font-bold">Heading</th>
                  <th className="py-2.5 px-3 font-bold text-right">Peak lost</th>
                  <th className="py-2.5 px-3 font-bold text-right">Lost / Got it</th>
                  <th className="py-2.5 px-3 font-bold text-right">Resolved</th>
                  <th className="py-2.5 px-3 font-bold text-right">Time on slide</th>
                  <th className="py-2.5 px-3 font-bold text-center">Nudged</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-forest-100 tabular-nums">
                {report.slideMetrics.map((s) => {
                  const over = s.peakLostPct >= report.thresholdPct;
                  let peakClass = 'text-forest-700';
                  if (over) peakClass = 'text-lost-dark';
                  else if (s.peakLostPct >= 15) peakClass = 'text-amber-dark';

                  return (
                    <tr key={s.slideNo} className={over ? 'bg-lost-light/60' : ''}>
                      <td className="py-3 px-3 font-mono font-bold text-forest-900">
                        {s.slideNo}
                      </td>
                      <td className="py-3 px-3 text-forest-800 max-w-xs">
                        <span className="line-clamp-2">{s.heading}</span>
                        {s.carriedOver && (
                          <span className="mt-1 inline-block px-1.5 py-0.5 bg-amber-accent/30 text-[11px] font-bold rounded text-forest-900">
                            Carried over
                          </span>
                        )}
                      </td>
                      <td className={`py-3 px-3 text-right font-bold ${peakClass}`}>
                        {s.peakLostPct}%
                      </td>
                      <td className="py-3 px-3 text-right text-forest-800">
                        {s.lostTaps} / {s.gotItTaps}
                      </td>
                      <td className="py-3 px-3 text-right font-medium text-forest-800">
                        {pctOrDash(s.resolutionRate)}
                      </td>
                      <td className="py-3 px-3 text-right text-forest-600">
                        {formatTime(s.timeSpentSeconds)}
                      </td>
                      <td className="py-3 px-3 text-center">
                        {s.nudged ? (
                          <span className="inline-block px-2 py-0.5 rounded text-xs font-bold bg-lost-dark text-white">
                            Yes
                          </span>
                        ) : (
                          <span className="text-forest-600">No</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
