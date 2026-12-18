import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import {
  rtdb,
  dbPaths,
  ref,
  set,
  push,
  update,
  onValue,
  query,
  orderByChild,
  equalTo,
  serverTimestamp
} from '../lib/firebase';
import { computeFileHash, savePdfToIndexedDb } from '../lib/db';
import { loadPdfDocument, extractSlideHeadings } from '../lib/pdf';
import LogoMark from '../components/LogoMark';
import StatusChip from '../components/StatusChip';
import Icon from '../components/Icon';

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateJoinCode() {
  let result = '';
  for (let i = 0; i < 6; i++) {
    result += CODE_CHARS.charAt(Math.floor(Math.random() * CODE_CHARS.length));
  }
  return result;
}

function formatDate(time) {
  if (!time) return '';
  return new Date(time).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export default function LecturesView() {
  const { user, signOut } = useAuthStore();
  const navigate = useNavigate();

  const [lectures, setLectures] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState('');
  const [courseCode, setCourseCode] = useState('MCA301');
  const [threshold, setThreshold] = useState(25);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;

    const onLoadError = (err) => {
      setError('Could not load your lectures. ' + err.message);
      setLoading(false);
    };

    const lecturesQuery = query(ref(rtdb, 'lectures'), orderByChild('teacher_id'), equalTo(user.uid));
    const unsubLectures = onValue(lecturesQuery, (snap) => {
      const data = snap.val() || {};
      const list = Object.entries(data)
        .map(([id, val]) => ({ ...val, lecture_id: id }))
        .sort((a, b) => (b.created_at || 0) - (a.created_at || 0));
      setLectures(list);
      setLoading(false);
    }, onLoadError);

    const sessionsQuery = query(ref(rtdb, 'sessions'), orderByChild('teacher_id'), equalTo(user.uid));
    const unsubSessions = onValue(sessionsQuery, (snap) => {
      const data = snap.val() || {};
      const list = Object.entries(data)
        .map(([id, val]) => ({ ...val, session_id: id }))
        .sort((a, b) => (b.created_at || 0) - (a.created_at || 0));
      setSessions(list);
    }, onLoadError);

    return () => {
      unsubLectures();
      unsubSessions();
    };
  }, [user]);

  const lectureTitles = {};
  lectures.forEach((l) => {
    lectureTitles[l.lecture_id] = l.title;
  });

  const checkThreshold = () => {
    const pct = Math.round(Number(threshold));
    if (!pct || pct < 10 || pct > 90) {
      setError('Set the nudge limit to a number between 10 and 90.');
      return null;
    }
    return pct;
  };

  const startNewSession = async (lectureId) => {
    const pct = checkThreshold();
    if (!pct) return;

    setBusy(true);
    setError('');
    setProgress('Creating the session...');

    try {
      const sessionRef = push(ref(rtdb, 'sessions'));
      let joinCode = generateJoinCode();

      await set(sessionRef, {
        session_id: sessionRef.key,
        lecture_id: lectureId,
        teacher_id: user.uid,
        join_code: joinCode,
        status: 'DRAFT',
        current_slide: 1,
        threshold_pct: pct,
        created_at: serverTimestamp(),
      });

      let claimed = false;
      for (let attempt = 0; attempt < 5 && !claimed; attempt++) {
        try {
          await set(ref(rtdb, dbPaths.joinCode(joinCode)), sessionRef.key);
          claimed = true;
        } catch {
          joinCode = generateJoinCode();
          await update(sessionRef, { join_code: joinCode });
        }
      }
      if (!claimed) {
        throw new Error('No free join code was found. Try again.');
      }

      navigate(`/present/${sessionRef.key}`);
    } catch (err) {
      setError('Could not create the session. ' + err.message);
      setBusy(false);
      setProgress('');
    }
  };

  const handlePdfPick = async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;

    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setError('That file is not a PDF. Export your slides as a PDF first.');
      return;
    }
    if (!checkThreshold()) return;

    setBusy(true);
    setError('');

    try {
      setProgress('Reading the PDF...');
      const arrayBuffer = await file.arrayBuffer();
      const fileHash = await computeFileHash(arrayBuffer);

      setProgress('Saving a copy on this laptop...');
      await savePdfToIndexedDb(fileHash, arrayBuffer, file.name);

      const existing = lectures.find((l) => l.file_hash === fileHash);
      if (existing) {
        await startNewSession(existing.lecture_id);
        return;
      }

      setProgress('Finding the slide titles...');
      const pdfDoc = await loadPdfDocument(arrayBuffer);
      const slides = await extractSlideHeadings(pdfDoc);
      const pageCount = pdfDoc.numPages;
      pdfDoc.destroy();

      setProgress('Saving the lecture...');
      const lectureRef = push(ref(rtdb, 'lectures'));
      await set(lectureRef, {
        lecture_id: lectureRef.key,
        teacher_id: user.uid,
        title: file.name.replace(/\.[^/.]+$/, ''),
        course_code: courseCode.trim() || 'MCA',
        page_count: pageCount,
        file_hash: fileHash,
        slides,
        created_at: serverTimestamp(),
      });

      await startNewSession(lectureRef.key);
    } catch (err) {
      setError('Could not open that PDF. ' + err.message);
      setBusy(false);
      setProgress('');
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-forest-50 p-4 md:p-8">
      <header className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-forest-200">
        <div className="flex items-center gap-3">
          <LogoMark />
          <div>
            <h1 className="text-xl font-extrabold text-forest-900 tracking-tight">
              My lectures
            </h1>
            <p className="text-xs text-forest-600">
              Frontend Frameworks & Technologies · Alliance University
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold text-forest-700 hidden sm:inline">
            {user?.email}
          </span>
          <button
            type="button"
            onClick={handleSignOut}
            className="min-h-[40px] px-4 text-sm font-bold rounded-xl border border-forest-200 bg-white text-forest-900 hover:bg-forest-100 transition-colors"
          >
            Sign out
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto mt-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section aria-labelledby="new-lecture-title" className="bg-white p-6 rounded-2xl border border-forest-100 shadow-sm h-fit">
          <h2 id="new-lecture-title" className="text-base font-extrabold text-forest-900 mb-1">
            Start a new lecture
          </h2>
          <p className="text-sm text-forest-600 mb-6 text-pretty">
            Pick your slides as a PDF. The file stays on this laptop and is never uploaded.
          </p>

          {error && (
            <p role="alert" className="mb-4 p-3 bg-lost-light border border-lost/30 text-lost-dark text-sm rounded-xl font-medium">
              {error}
            </p>
          )}

          <div className="space-y-4">
            <div>
              <label htmlFor="course-code" className="block text-sm font-bold text-forest-900 mb-1">
                Course code
              </label>
              <input
                id="course-code"
                type="text"
                value={courseCode}
                onChange={(e) => setCourseCode(e.target.value)}
                placeholder="e.g. MCA301"
                className="w-full text-sm px-3 py-2.5 border border-forest-200 rounded-xl placeholder:text-forest-400 focus:outline-none focus:ring-2 focus:ring-forest-700"
              />
            </div>

            <div>
              <label htmlFor="nudge-limit" className="block text-sm font-bold text-forest-900 mb-1">
                Nudge limit (%)
              </label>
              <input
                id="nudge-limit"
                type="number"
                inputMode="numeric"
                min={10}
                max={90}
                value={threshold}
                onChange={(e) => setThreshold(e.target.value)}
                aria-describedby="nudge-limit-help"
                className="w-full text-sm px-3 py-2.5 border border-forest-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-forest-700"
              />
              <p id="nudge-limit-help" className="text-xs text-forest-600 mt-1">
                You get a nudge when this share of the class is lost. 25% works for most classes.
              </p>
            </div>

            <label className={`w-full flex flex-col items-center justify-center p-6 border-2 border-dashed rounded-2xl transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-forest-700 has-[:focus-visible]:ring-offset-2 ${
              busy ? 'border-forest-200 bg-forest-50 cursor-wait' : 'border-forest-300 hover:border-forest-700 bg-forest-50 hover:bg-white cursor-pointer'
            }`}>
              <Icon name="upload" className="w-7 h-7 text-forest-700 mb-2" />
              <span className="text-sm font-bold text-forest-900">
                Choose a PDF
              </span>
              <span className="text-xs text-forest-600 mt-1 text-center">
                Slide titles are read from the file automatically
              </span>
              <input
                type="file"
                accept="application/pdf,.pdf"
                onChange={handlePdfPick}
                disabled={busy}
                className="sr-only"
              />
            </label>

            {busy && (
              <div role="status" className="p-3 bg-forest-50 rounded-xl flex items-center justify-center gap-3">
                <div className="w-5 h-5 border-2 border-forest-700 border-t-transparent rounded-full motion-safe:animate-spin" />
                <p className="text-sm font-bold text-forest-900">{progress}</p>
              </div>
            )}
          </div>
        </section>

        <div className="lg:col-span-2 space-y-6">
          <section aria-labelledby="sessions-title" className="bg-white p-6 rounded-2xl border border-forest-100 shadow-sm">
            <h2 id="sessions-title" className="text-base font-extrabold text-forest-900 mb-1">
              Sessions
            </h2>
            <p className="text-sm text-forest-600 mb-4">
              Open a live session or read the report of a finished one.
            </p>

            {loading ? (
              <p className="py-8 text-center text-sm text-forest-600">Loading sessions...</p>
            ) : sessions.length === 0 ? (
              <p className="py-8 px-4 text-center text-sm text-forest-600 border border-dashed border-forest-200 rounded-2xl">
                No sessions yet. Choose a PDF to run your first one.
              </p>
            ) : (
              <ul className="divide-y divide-forest-100">
                {sessions.map((s) => (
                  <li key={s.session_id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-sm text-forest-900 truncate max-w-[16rem]">
                          {lectureTitles[s.lecture_id] || 'Lecture'}
                        </span>
                        <StatusChip status={s.status} />
                      </div>
                      <p className="text-xs text-forest-600 mt-0.5">
                        <span className="font-mono font-bold text-forest-900">{s.join_code}</span>
                        {' · '}{formatDate(s.started_at || s.created_at)}
                        {' · '}limit {s.threshold_pct}%
                      </p>
                    </div>

                    {s.status === 'ENDED' ? (
                      <button
                        type="button"
                        onClick={() => navigate(`/report/${s.session_id}`)}
                        className="min-h-[40px] px-4 bg-white hover:bg-forest-50 text-forest-900 font-bold text-sm rounded-xl border border-forest-200 transition-colors"
                      >
                        View report
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => navigate(`/present/${s.session_id}`)}
                        className="min-h-[40px] px-4 bg-forest-900 hover:bg-forest-700 text-white font-bold text-sm rounded-xl shadow-sm transition-colors"
                      >
                        Open console
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="library-title" className="bg-white p-6 rounded-2xl border border-forest-100 shadow-sm">
            <h2 id="library-title" className="text-base font-extrabold text-forest-900 mb-1">
              Lecture library
            </h2>
            <p className="text-sm text-forest-600 mb-4">
              Lectures you have opened before. Start a fresh session with one click.
            </p>

            {lectures.length === 0 ? (
              <p className="py-6 text-center text-sm text-forest-600">
                No lectures saved yet.
              </p>
            ) : (
              <ul className="divide-y divide-forest-100">
                {lectures.map((lec) => (
                  <li key={lec.lecture_id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-forest-600 uppercase tracking-wider">
                        {lec.course_code}
                      </span>
                      <h3 className="text-sm font-bold text-forest-900 truncate max-w-[20rem]">
                        {lec.title}
                      </h3>
                      <p className="text-xs text-forest-600">
                        {lec.page_count} slides
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => startNewSession(lec.lecture_id)}
                      disabled={busy}
                      className="min-h-[40px] px-4 bg-forest-700 hover:bg-forest-900 disabled:opacity-50 text-white text-sm font-bold rounded-xl shadow-sm transition-colors"
                    >
                      New session
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
