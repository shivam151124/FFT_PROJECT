import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSessionStore } from '../stores/sessionStore';
import { computeFileHash, savePdfToIndexedDb } from '../lib/db';
import { loadPdfDocument, loadSavedPdf } from '../lib/pdf';
import LiveMeter from '../components/teacher/LiveMeter';
import SilentNudge from '../components/teacher/SilentNudge';
import TimelineChart from '../components/teacher/TimelineChart';
import SlideNavigator from '../components/teacher/SlideNavigator';
import NotesStream from '../components/teacher/NotesStream';
import QrModal from '../components/teacher/QrModal';
import LogoMark from '../components/LogoMark';
import StatusChip from '../components/StatusChip';
import Icon from '../components/Icon';

export default function ConsoleView() {
  const { sessionId } = useParams();
  const navigate = useNavigate();

  const {
    joinCode,
    lecture,
    slides,
    currentSlide,
    totalSlides,
    thresholdPct,
    status,
    totalPresent,
    lostCount,
    lostPct,
    isNudged,
    timeline,
    notes,
    initSession,
    startSession,
    nextSlide,
    prevSlide,
    endSession,
    toggleHideNote,
    notifyProjector,
    cleanup,
  } = useSessionStore();

  const [pdfDoc, setPdfDoc] = useState(null);
  const [pdfMissing, setPdfMissing] = useState(false);
  const [pdfError, setPdfError] = useState('');
  const [showQrModal, setShowQrModal] = useState(false);
  const [ending, setEnding] = useState(false);

  useEffect(() => {
    if (sessionId) {
      initSession(sessionId);
    }
    return () => cleanup();
  }, [sessionId]);

  useEffect(() => {
    if (!lecture || pdfDoc) return;
    let cancelled = false;

    loadSavedPdf(lecture.file_hash)
      .then((doc) => {
        if (cancelled) return;
        if (doc) setPdfDoc(doc);
        setPdfMissing(!doc);
      })
      .catch(() => {
        if (!cancelled) setPdfMissing(true);
      });

    return () => {
      cancelled = true;
    };
  }, [lecture, pdfDoc]);

  const handlePickPdf = async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file || !lecture) return;

    setPdfError('');
    try {
      const buffer = await file.arrayBuffer();
      const hash = await computeFileHash(buffer);
      if (lecture.file_hash && hash !== lecture.file_hash) {
        setPdfError('That is a different file. Pick the same PDF you used to create this lecture.');
        return;
      }
      await savePdfToIndexedDb(hash, buffer, file.name);
      const doc = await loadPdfDocument(buffer);
      setPdfDoc(doc);
      setPdfMissing(false);
      notifyProjector({ type: 'PDF_READY' });
    } catch (err) {
      setPdfError('Could not open that PDF. ' + err.message);
    }
  };

  const handleOpenProjector = () => {
    window.open(`/present/${sessionId}/screen`, `lost-o-meter-screen-${sessionId}`, 'width=1280,height=720');
  };

  const handleEndSession = async () => {
    const confirmed = window.confirm(
      'End this session? Students will not be able to send signals after this, and the report opens straight away.'
    );
    if (!confirmed) return;

    setEnding(true);
    try {
      await endSession();
      navigate(`/report/${sessionId}`);
    } catch {
      setEnding(false);
      window.alert('Could not end the session. Check your connection and try again.');
    }
  };

  return (
    <div className="min-h-screen bg-forest-50 p-4 md:p-6 flex flex-col">
      <header className="bg-white rounded-2xl border border-forest-100 shadow-sm p-4 mb-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <LogoMark />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-extrabold text-base text-forest-900 truncate max-w-[22rem]">
                {lecture?.title || 'Lecture session'}
              </h1>
              <StatusChip status={status} />
            </div>
            <p className="text-sm text-forest-600">
              Join code <strong className="font-mono text-forest-900 tracking-wider text-base">{joinCode || '......'}</strong>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowQrModal(true)}
            className="min-h-[40px] px-3.5 bg-white hover:bg-forest-50 text-forest-900 font-bold text-sm rounded-xl border border-forest-200 flex items-center gap-2 transition-colors"
          >
            <Icon name="qr" />
            Show QR code
          </button>

          <button
            type="button"
            onClick={handleOpenProjector}
            className="min-h-[40px] px-3.5 bg-white hover:bg-forest-50 text-forest-900 font-bold text-sm rounded-xl border border-forest-200 flex items-center gap-2 transition-colors"
          >
            <Icon name="screen" />
            Projector view
          </button>

          {status === 'DRAFT' && (
            <button
              type="button"
              onClick={startSession}
              className="min-h-[40px] px-5 bg-forest-900 hover:bg-forest-700 text-white font-extrabold text-sm rounded-xl shadow-sm transition-colors"
            >
              Start session
            </button>
          )}
          {status === 'LIVE' && (
            <button
              type="button"
              onClick={handleEndSession}
              disabled={ending}
              className="min-h-[40px] px-4 bg-lost-dark hover:bg-lost-darker disabled:opacity-60 text-white font-bold text-sm rounded-xl shadow-sm transition-colors"
            >
              {ending ? 'Ending...' : 'End session'}
            </button>
          )}
          {status === 'ENDED' && (
            <button
              type="button"
              onClick={() => navigate(`/report/${sessionId}`)}
              className="min-h-[40px] px-4 bg-forest-900 hover:bg-forest-700 text-white font-bold text-sm rounded-xl shadow-sm transition-colors"
            >
              View report
            </button>
          )}
        </div>
      </header>

      <SilentNudge
        isNudged={isNudged}
        currentSlide={currentSlide}
        lostPct={lostPct}
        thresholdPct={thresholdPct}
      />

      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 flex flex-col">
          <SlideNavigator
            currentSlide={currentSlide}
            totalSlides={totalSlides}
            slides={slides}
            pdfDoc={pdfDoc}
            pdfMissing={pdfMissing}
            pdfError={pdfError}
            lectureTitle={lecture?.title}
            onPickPdf={handlePickPdf}
            onPrev={prevSlide}
            onNext={nextSlide}
          />
        </div>

        <div className="lg:col-span-5 flex flex-col gap-4">
          <LiveMeter
            lostPct={lostPct}
            lostCount={lostCount}
            totalPresent={totalPresent}
            thresholdPct={thresholdPct}
            isNudged={isNudged}
          />

          <TimelineChart
            timeline={timeline}
            thresholdPct={thresholdPct}
          />

          <div className="flex-1">
            <NotesStream
              notes={notes}
              onToggleHideNote={toggleHideNote}
              currentSlide={currentSlide}
            />
          </div>
        </div>
      </main>

      <QrModal
        joinCode={joinCode}
        isOpen={showQrModal}
        onClose={() => setShowQrModal(false)}
      />
    </div>
  );
}
