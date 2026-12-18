import React, { useEffect, useState, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { rtdb, dbPaths, ref, get, onValue, serverNow } from '../lib/firebase';
import { loadSavedPdf } from '../lib/pdf';
import { usePdfPage } from '../lib/usePdfPage';
import { computeMeter } from '../lib/analytics';
import Icon from '../components/Icon';

export default function ProjectorView() {
  const { sessionId } = useParams();
  const [currentSlide, setCurrentSlide] = useState(1);
  const [sessionData, setSessionData] = useState(null);
  const [pdfDoc, setPdfDoc] = useState(null);
  const [pdfMissing, setPdfMissing] = useState(false);
  const [pdfRetry, setPdfRetry] = useState(0);
  const [participants, setParticipants] = useState({});
  const [now, setNow] = useState(serverNow());
  const [showCornerMeter, setShowCornerMeter] = useState(false);
  const [showCornerQr, setShowCornerQr] = useState(true);

  const canvasRef = useRef(null);
  usePdfPage(canvasRef, pdfDoc, currentSlide, 1.8);

  useEffect(() => {
    const bc = new BroadcastChannel(`lost-o-meter-projector-${sessionId}`);
    bc.onmessage = (event) => {
      const msg = event.data || {};
      if (msg.type === 'SLIDE_CHANGE' && msg.slideNo) {
        setCurrentSlide(msg.slideNo);
      }
      if (msg.type === 'PDF_READY') {
        setPdfRetry((n) => n + 1);
      }
    };
    return () => bc.close();
  }, [sessionId]);

  useEffect(() => {
    if (!sessionId) return;

    const unsubSession = onValue(ref(rtdb, dbPaths.session(sessionId)), (snap) => {
      const data = snap.val();
      if (!data) return;
      setSessionData(data);
      setCurrentSlide(data.current_slide || 1);
    });

    return () => unsubSession();
  }, [sessionId]);

  useEffect(() => {
    if (!sessionId || !showCornerMeter) return;

    const unsubPart = onValue(ref(rtdb, dbPaths.participants(sessionId)), (snap) => {
      setParticipants(snap.val() || {});
      setNow(serverNow());
    });
    const tick = setInterval(() => setNow(serverNow()), 5000);

    return () => {
      unsubPart();
      clearInterval(tick);
    };
  }, [sessionId, showCornerMeter]);

  const lectureId = sessionData ? sessionData.lecture_id : null;

  useEffect(() => {
    if (!lectureId || pdfDoc) return;
    let cancelled = false;

    async function loadPdf() {
      try {
        const lSnap = await get(ref(rtdb, dbPaths.lecture(lectureId)));
        const lecture = lSnap.val() || {};
        const doc = await loadSavedPdf(lecture.file_hash);
        if (cancelled) return;
        if (doc) setPdfDoc(doc);
        setPdfMissing(!doc);
      } catch {
        if (!cancelled) setPdfMissing(true);
      }
    }

    loadPdf();
    return () => {
      cancelled = true;
    };
  }, [lectureId, pdfDoc, pdfRetry]);

  const joinCode = sessionData ? sessionData.join_code : '';
  const joinUrl = joinCode ? `${window.location.origin}/join/${joinCode}` : '';
  const meter = computeMeter(participants, now, (sessionData && sessionData.threshold_pct) || 25);

  return (
    <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center relative overflow-hidden select-none">
      <div className="w-full h-screen flex items-center justify-center p-2">
        {pdfDoc ? (
          <canvas
            ref={canvasRef}
            role="img"
            aria-label={`Slide ${currentSlide}`}
            className="block w-auto h-auto max-w-full max-h-full shadow-2xl"
          />
        ) : (
          <div className="text-center p-12">
            <Icon name="slides" className="w-16 h-16 mx-auto text-forest-300 mb-4" />
            <h1 className="text-4xl font-extrabold tracking-tight">
              Slide {currentSlide}
            </h1>
            <p className="text-forest-300 mt-2 text-lg">
              {pdfMissing
                ? 'Open the lecture PDF in the console on this laptop to show the slides here.'
                : (sessionData ? `Session ${joinCode}` : 'Connecting...')}
            </p>
          </div>
        )}
      </div>

      {showCornerQr && joinCode && (
        <div className="absolute top-4 right-4 bg-white text-forest-900 rounded-2xl p-3 shadow-2xl flex items-center gap-3 animate-fadeIn">
          <QRCodeSVG value={joinUrl} size={72} fgColor="#17332B" bgColor="#FFFFFF" title={`QR code for ${joinUrl}`} />
          <div>
            <span className="text-xs font-bold text-forest-600 uppercase tracking-widest block">
              Scan or enter code
            </span>
            <span className="text-2xl font-mono font-black text-forest-900 tracking-wider">
              {joinCode}
            </span>
          </div>
        </div>
      )}

      {showCornerMeter && (
        <div className="absolute bottom-4 right-4 bg-forest-900/90 text-white rounded-full px-4 py-2 shadow-2xl flex items-center gap-2 border border-forest-700 animate-fadeIn">
          <span className={`w-3 h-3 rounded-full ${meter.isNudged ? 'bg-lost motion-safe:animate-ping' : 'bg-forest-300'}`} />
          <span className="text-sm font-mono font-bold tracking-wider tabular-nums">
            {meter.lostPct}% lost
          </span>
        </div>
      )}

      {sessionData && sessionData.status === 'ENDED' && (
        <div className="absolute top-4 left-4 bg-forest-900/90 text-white text-sm font-bold rounded-full px-4 py-2">
          Session ended
        </div>
      )}

      <div className="absolute bottom-2 left-4 opacity-20 hover:opacity-100 focus-within:opacity-100 transition-opacity flex items-center gap-2 text-sm">
        <button
          type="button"
          aria-pressed={showCornerMeter}
          onClick={() => setShowCornerMeter(!showCornerMeter)}
          className="min-h-[36px] bg-black/70 text-white px-3 rounded-lg border border-white/30"
        >
          {showCornerMeter ? 'Hide meter' : 'Show meter'}
        </button>
        <button
          type="button"
          aria-pressed={showCornerQr}
          onClick={() => setShowCornerQr(!showCornerQr)}
          className="min-h-[36px] bg-black/70 text-white px-3 rounded-lg border border-white/30"
        >
          {showCornerQr ? 'Hide QR code' : 'Show QR code'}
        </button>
      </div>
    </div>
  );
}
