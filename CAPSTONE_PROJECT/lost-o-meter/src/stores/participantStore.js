import { create } from 'zustand';
import {
  rtdb,
  dbPaths,
  ref,
  set,
  get,
  push,
  update,
  onValue,
  serverTimestamp,
  onDisconnect
} from '../lib/firebase';
import { EXPIRY_MS, NOTE_GAP } from '../lib/analytics';

const STILL_LOST_AFTER = 75000;
const TAP_GAP = 3000;

function vibrate(pattern) {
  try {
    if (navigator.vibrate) navigator.vibrate(pattern);
  } catch {
    return;
  }
}

export const useParticipantStore = create((setStore, getStore) => ({
  sessionId: null,
  joinCode: null,
  uid: null,
  state: 'IDLE',
  promptStillLost: false,
  lostSince: null,
  currentSlide: 1,
  totalSlides: 0,
  slides: {},
  sessionStatus: 'LIVE',
  connected: true,
  lastStateChangeTime: 0,
  lastNoteTime: 0,
  error: null,
  notice: '',

  _timer75: null,
  _timer90: null,
  _unsubs: [],
  _disconnect: null,
  _joinId: 0,

  joinSession: async (code, participantUid) => {
    const joinCode = code.toUpperCase();
    const joinId = getStore()._joinId + 1;
    const stale = () => getStore()._joinId !== joinId;
    setStore({ _joinId: joinId, error: null, notice: '' });

    try {
      const codeSnap = await get(ref(rtdb, dbPaths.joinCode(joinCode)));
      const sId = codeSnap.val();
      const sessionSnap = sId ? await get(ref(rtdb, dbPaths.session(sId))) : null;
      const session = sessionSnap ? sessionSnap.val() : null;
      if (stale()) return null;

      if (!sId || !session) {
        throw new Error(`No session uses the code ${joinCode}. Check the code on the projector and try again.`);
      }

      setStore({
        sessionId: sId,
        joinCode,
        uid: participantUid,
        sessionStatus: session.status || 'LIVE',
        currentSlide: session.current_slide || 1,
      });

      if (session.status === 'ENDED') return sId;

      if (session.lecture_id) {
        getStore().loadSlides(session.lecture_id);
      }

      await set(ref(rtdb, dbPaths.participant(sId, participantUid)), {
        participant_id: participantUid,
        session_id: sId,
        state: 'IDLE',
        online: true,
        state_since: serverTimestamp(),
        joined_at: serverTimestamp(),
        last_seen: serverTimestamp(),
      });
      await getStore().armDisconnect();
      if (stale()) return null;

      const unsubSession = onValue(ref(rtdb, dbPaths.session(sId)), (snap) => {
        const data = snap.val();
        if (!data) return;
        setStore({
          sessionStatus: data.status || 'LIVE',
          currentSlide: data.current_slide || 1,
        });
      });

      setStore({ _unsubs: [unsubSession] });
      getStore().watchConnection();
      return sId;
    } catch (err) {
      if (stale()) return null;
      let message = err.message || 'Could not join this session.';
      if (message.includes('PERMISSION_DENIED') || message.includes('permission_denied')) {
        message = 'This session is not taking new students right now.';
      }
      setStore({ error: message });
      throw err;
    }
  },

  loadSlides: async (lectureId) => {
    try {
      const snap = await get(ref(rtdb, dbPaths.lecture(lectureId)));
      const lecture = snap.val();
      if (!lecture) return;
      setStore({
        slides: lecture.slides || {},
        totalSlides: lecture.page_count || 0,
      });
    } catch {
      setStore({ totalSlides: 0 });
    }
  },

  watchConnection: () => {
    let dropped = false;
    const unsub = onValue(ref(rtdb, '.info/connected'), (snap) => {
      if (snap.val() === true) {
        setStore({ connected: true });
        if (dropped) getStore().markOnline();
        dropped = false;
        return;
      }
      dropped = true;
      getStore().clearTimers();
      setStore({ connected: false, state: 'IDLE', promptStillLost: false, lostSince: null });
    });
    setStore({ _unsubs: [...getStore()._unsubs, unsub] });
  },

  armDisconnect: async () => {
    const { sessionId, uid } = getStore();
    const disconnect = onDisconnect(ref(rtdb, dbPaths.participant(sessionId, uid)));
    await disconnect.update({ state: 'IDLE', online: false, last_seen: serverTimestamp() });
    setStore({ _disconnect: disconnect });
  },

  markOnline: async () => {
    const { sessionId, uid, sessionStatus } = getStore();
    if (!sessionId || !uid || sessionStatus === 'ENDED') return;

    try {
      await getStore().armDisconnect();
      await update(ref(rtdb, dbPaths.participant(sessionId, uid)), { online: true, last_seen: serverTimestamp() });
    } catch {
      const snap = await get(ref(rtdb, dbPaths.session(sessionId))).catch(() => null);
      const session = snap ? snap.val() : null;
      if (session && session.status === 'ENDED') {
        setStore({ sessionStatus: 'ENDED' });
        return;
      }
      setStore({ notice: 'Reconnected, but could not update your status. Reload the page if taps stop working.' });
    }
  },

  writeState: async (newState, signalType) => {
    const { sessionId, uid, currentSlide } = getStore();

    await update(ref(rtdb, dbPaths.participant(sessionId, uid)), {
      state: newState,
      state_since: serverTimestamp(),
      last_seen: serverTimestamp(),
    });

    const signalRef = push(ref(rtdb, dbPaths.signals(sessionId)));
    await set(signalRef, {
      signal_id: signalRef.key,
      participant_id: uid,
      slide_id: currentSlide,
      type: signalType,
      created_at: serverTimestamp(),
    });
  },

  startTimers: () => {
    const t75 = setTimeout(() => getStore().triggerStillLostPrompt(), STILL_LOST_AFTER);
    const t90 = setTimeout(() => getStore().handleExpired(), EXPIRY_MS);
    setStore({ _timer75: t75, _timer90: t90 });
  },

  tapLost: async () => {
    const { state, lastStateChangeTime } = getStore();
    if (state === 'LOST') return;

    const now = Date.now();
    if (now - lastStateChangeTime < TAP_GAP) {
      setStore({ notice: 'Wait a few seconds before tapping again.' });
      return;
    }

    vibrate([60, 40, 60]);
    getStore().clearTimers();
    setStore({ state: 'LOST', lostSince: now, promptStillLost: false, lastStateChangeTime: now, notice: '' });
    getStore().startTimers();

    try {
      await getStore().writeState('LOST', 'LOST');
    } catch {
      getStore().clearTimers();
      setStore({
        state: 'IDLE',
        lostSince: null,
        lastStateChangeTime: 0,
        notice: 'Could not reach your teacher. Check your connection and tap again.',
      });
    }
  },

  tapGotIt: async () => {
    const { state, lastStateChangeTime } = getStore();
    if (state === 'IDLE') return;

    const now = Date.now();
    if (now - lastStateChangeTime < TAP_GAP) {
      setStore({ notice: 'Wait a few seconds before tapping again.' });
      return;
    }

    vibrate(40);
    getStore().clearTimers();
    setStore({ state: 'IDLE', lostSince: null, promptStillLost: false, lastStateChangeTime: now, notice: '' });

    try {
      await getStore().writeState('IDLE', 'GOT_IT');
    } catch {
      setStore({ notice: 'Could not reach your teacher. Your last tap may not have been sent.' });
    }
  },

  triggerStillLostPrompt: () => {
    if (getStore().state === 'LOST') {
      setStore({ promptStillLost: true });
    }
  },

  confirmStillLost: async () => {
    getStore().clearTimers();
    setStore({ promptStillLost: false, lostSince: Date.now(), notice: '' });
    getStore().startTimers();

    try {
      await getStore().writeState('LOST', 'STILL_LOST');
    } catch {
      setStore({ notice: 'Could not reach your teacher. Check your connection.' });
    }
  },

  handleExpired: async () => {
    getStore().clearTimers();
    setStore({ state: 'IDLE', lostSince: null, promptStillLost: false });

    try {
      await getStore().writeState('IDLE', 'EXPIRED');
    } catch {
      return;
    }
  },

  sendNote: async (text) => {
    const { sessionId, uid, currentSlide, lastNoteTime } = getStore();
    const trimmed = (text || '').trim();

    if (!trimmed) return;
    if (trimmed.length > 80) {
      throw new Error('Keep your note to 80 characters or fewer.');
    }

    const now = Date.now();
    if (now - lastNoteTime < NOTE_GAP) {
      throw new Error('You can send one note per minute.');
    }

    const noteRef = push(ref(rtdb, dbPaths.notes(sessionId)));
    await set(noteRef, {
      note_id: noteRef.key,
      participant_id: uid,
      slide_id: currentSlide,
      text: trimmed,
      created_at: serverTimestamp(),
      hidden: false,
    });

    setStore({ lastNoteTime: now });
  },

  clearTimers: () => {
    const { _timer75, _timer90 } = getStore();
    if (_timer75) clearTimeout(_timer75);
    if (_timer90) clearTimeout(_timer90);
    setStore({ _timer75: null, _timer90: null });
  },

  leaveSession: () => {
    const { sessionId, uid, sessionStatus, _unsubs, _disconnect } = getStore();
    getStore().clearTimers();
    _unsubs.forEach((unsub) => unsub());

    if (sessionId && uid && sessionStatus !== 'ENDED') {
      update(ref(rtdb, dbPaths.participant(sessionId, uid)), {
        state: 'IDLE',
        online: false,
        last_seen: serverTimestamp(),
      }).catch(() => {});
    }
    if (_disconnect) {
      _disconnect.cancel().catch(() => {});
    }

    setStore({
      _joinId: getStore()._joinId + 1,
      sessionId: null,
      joinCode: null,
      state: 'IDLE',
      promptStillLost: false,
      lostSince: null,
      currentSlide: 1,
      totalSlides: 0,
      slides: {},
      connected: true,
      error: null,
      notice: '',
      _unsubs: [],
      _disconnect: null,
    });
  },
}));
