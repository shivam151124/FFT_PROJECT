import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { useParticipantStore } from '../stores/participantStore';
import { headingFor } from '../lib/analytics';
import SlideHeader from '../components/student/SlideHeader';
import TapButton from '../components/student/TapButton';
import StillLostPrompt from '../components/student/StillLostPrompt';
import NoteDrawer from '../components/student/NoteDrawer';
import Icon from '../components/Icon';

const CODE_KEY = 'lost-o-meter-code';

function readLastCode() {
  try {
    return sessionStorage.getItem(CODE_KEY);
  } catch {
    return null;
  }
}

function saveLastCode(code) {
  try {
    sessionStorage.setItem(CODE_KEY, code);
  } catch {
    return;
  }
}

function MessageScreen({ icon, iconClass, title, children, onBack }) {
  return (
    <main className="min-h-dvh bg-forest-50 flex flex-col items-center justify-center p-6 text-center">
      <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-4 ${iconClass}`}>
        <Icon name={icon} className="w-8 h-8" />
      </div>
      <h1 className="text-xl font-extrabold text-forest-900 mb-2">{title}</h1>
      <p className="text-sm text-forest-600 max-w-xs mb-6 text-pretty">{children}</p>
      <button
        type="button"
        onClick={onBack}
        className="min-h-[44px] px-6 bg-forest-900 hover:bg-forest-700 text-white font-bold text-sm rounded-xl shadow transition-colors"
      >
        Back to home
      </button>
    </main>
  );
}

export default function StudentView() {
  const { code } = useParams();
  const navigate = useNavigate();
  const authInitialized = useAuthStore((s) => s.authInitialized);
  const signInStudent = useAuthStore((s) => s.signInStudent);
  const {
    joinSession,
    state,
    promptStillLost,
    currentSlide,
    totalSlides,
    slides,
    sessionStatus,
    connected,
    lastNoteTime,
    tapLost,
    tapGotIt,
    confirmStillLost,
    sendNote,
    error,
    notice,
    leaveSession
  } = useParticipantStore();

  const [connecting, setConnecting] = useState(true);
  const [connectError, setConnectError] = useState('');
  const cleanCode = (code || '').toUpperCase();

  useEffect(() => {
    if (!authInitialized || !cleanCode) return;
    let isCancelled = false;

    async function init() {
      setConnecting(true);
      setConnectError('');
      try {
        let currentUser = useAuthStore.getState().user;
        if (!currentUser || (currentUser.isAnonymous && readLastCode() !== cleanCode)) {
          currentUser = await signInStudent(true);
        }
        saveLastCode(cleanCode);
        if (isCancelled) return;
        await joinSession(cleanCode, currentUser.uid);
      } catch (err) {
        if (!isCancelled && !useParticipantStore.getState().error) {
          setConnectError('Could not connect. Check your internet connection and try again.');
        }
      } finally {
        if (!isCancelled) setConnecting(false);
      }
    }

    init();

    return () => {
      isCancelled = true;
      leaveSession();
    };
  }, [authInitialized, cleanCode]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => useParticipantStore.setState({ notice: '' }), 5000);
    return () => clearTimeout(timer);
  }, [notice]);

  if (!authInitialized || connecting) {
    return (
      <main role="status" className="min-h-dvh bg-forest-50 flex flex-col items-center justify-center p-4">
        <div className="w-12 h-12 border-4 border-forest-200 border-t-forest-900 rounded-full motion-safe:animate-spin mb-4" />
        <p className="text-base font-bold text-forest-900">
          Joining session {cleanCode}...
        </p>
        <p className="text-sm text-forest-600 mt-1">
          Connecting anonymously
        </p>
      </main>
    );
  }

  if (connectError || error) {
    return (
      <MessageScreen icon="error" iconClass="bg-lost-light text-lost-dark" title="Could not join this session" onBack={() => navigate('/')}>
        {connectError || error}
      </MessageScreen>
    );
  }

  if (sessionStatus === 'ENDED') {
    return (
      <MessageScreen icon="check" iconClass="bg-forest-100 text-forest-700" title="This session has ended" onBack={() => navigate('/')}>
        Thanks for telling your teacher when you were lost. It helps them plan the next class.
      </MessageScreen>
    );
  }

  return (
    <div className="min-h-dvh bg-forest-50 flex flex-col select-none">
      <SlideHeader
        currentSlide={currentSlide}
        totalSlides={totalSlides}
        heading={headingFor(slides, currentSlide)}
        courseTitle={`Session ${cleanCode}`}
      />

      {!connected && (
        <p role="status" className="bg-amber-accent text-forest-900 text-sm font-semibold text-center py-2 px-4">
          Connection lost. Reconnecting...
        </p>
      )}

      <main className="flex-1 flex flex-col items-center justify-center px-4">
        {sessionStatus === 'DRAFT' ? (
          <div className="text-center p-8 bg-white rounded-2xl border border-forest-100 shadow-sm max-w-xs">
            <Icon name="clock" className="w-8 h-8 mx-auto text-forest-700 mb-3" />
            <h2 className="font-bold text-base text-forest-900">
              Waiting for your teacher
            </h2>
            <p className="text-sm text-forest-600 mt-1 text-pretty">
              The button turns on as soon as the session starts. Keep this page open.
            </p>
          </div>
        ) : (
          <TapButton
            state={state}
            onLost={tapLost}
            onGotIt={tapGotIt}
          />
        )}

        <p role="status" className="text-sm font-semibold text-lost-dark text-center min-h-[1.25rem] max-w-xs">
          {notice}
        </p>
      </main>

      {promptStillLost && (
        <StillLostPrompt
          onConfirmStillLost={confirmStillLost}
          onGotIt={tapGotIt}
        />
      )}

      {sessionStatus === 'LIVE' && (
        <NoteDrawer
          onSendNote={sendNote}
          lastNoteTime={lastNoteTime}
        />
      )}
    </div>
  );
}
