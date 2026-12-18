import { create } from 'zustand';
import {
  rtdb,
  dbPaths,
  ref,
  set,
  push,
  update,
  onValue,
  serverTimestamp,
  serverNow
} from '../lib/firebase';
import { computeMeter } from '../lib/analytics';

export const useSessionStore = create((setStore, getStore) => ({
  session: null,
  sessionId: null,
  joinCode: null,
  lecture: null,
  slides: {},
  currentSlide: 1,
  totalSlides: 1,
  thresholdPct: 25,
  status: 'DRAFT',

  participants: {},
  totalPresent: 0,
  lostCount: 0,
  lostPct: 0,
  isNudged: false,

  timeline: [],
  notes: [],

  currentSlideShownAt: Date.now(),
  currentSlidePeakLost: 0,
  currentSlideNudged: false,

  _broadcastChannel: null,
  _listeners: [],
  _timelineInterval: null,

  initSession: (sId) => {
    getStore().cleanup();

    const bc = new BroadcastChannel(`lost-o-meter-projector-${sId}`);
    setStore({ sessionId: sId, _broadcastChannel: bc });

    const unsubSession = onValue(ref(rtdb, dbPaths.session(sId)), (snap) => {
      const data = snap.val();
      if (!data) return;

      setStore({
        session: data,
        joinCode: data.join_code,
        currentSlide: data.current_slide || 1,
        thresholdPct: data.threshold_pct || 25,
        status: data.status || 'DRAFT',
      });

      if (data.lecture_id && !getStore().lecture) {
        getStore().loadLecture(data.lecture_id);
      }
    });

    const unsubPart = onValue(ref(rtdb, dbPaths.participants(sId)), (snap) => {
      setStore({ participants: snap.val() || {} });
      getStore().refreshMeter();
    });

    const unsubNotes = onValue(ref(rtdb, dbPaths.notes(sId)), (snap) => {
      const nObj = snap.val() || {};
      const nList = Object.entries(nObj)
        .map(([key, val]) => ({ ...val, note_id: key }))
        .sort((a, b) => (b.created_at || 0) - (a.created_at || 0));
      setStore({ notes: nList });
    });

    const tInterval = setInterval(() => {
      getStore().refreshMeter();
      const { lostPct, currentSlide, timeline } = getStore();
      const now = Date.now();
      const tenMinutesAgo = now - 10 * 60 * 1000;
      const points = [...timeline, { time: now, lostPct, slide: currentSlide }].filter((p) => p.time >= tenMinutesAgo);
      setStore({ timeline: points });
    }, 5000);

    setStore({
      _listeners: [unsubSession, unsubPart, unsubNotes],
      _timelineInterval: tInterval,
      currentSlideShownAt: serverNow(),
      currentSlidePeakLost: 0,
      currentSlideNudged: false,
    });
  },

  refreshMeter: () => {
    const { participants, thresholdPct, currentSlidePeakLost, currentSlideNudged } = getStore();
    const meter = computeMeter(participants, serverNow(), thresholdPct);
    setStore({
      ...meter,
      currentSlidePeakLost: Math.max(currentSlidePeakLost, meter.lostPct),
      currentSlideNudged: currentSlideNudged || meter.isNudged,
    });
  },

  loadLecture: (lectureId) => {
    onValue(ref(rtdb, dbPaths.lecture(lectureId)), (snap) => {
      const lData = snap.val() || {};
      setStore({
        lecture: { ...lData, lecture_id: lectureId },
        slides: lData.slides || {},
        totalSlides: lData.page_count || 1,
      });
    }, () => {
      setStore({ lecture: { lecture_id: lectureId } });
    }, { onlyOnce: true });
  },

  notifyProjector: (message) => {
    const { _broadcastChannel } = getStore();
    if (_broadcastChannel) _broadcastChannel.postMessage(message);
  },

  startSession: async () => {
    const { sessionId } = getStore();
    setStore({ status: 'LIVE', currentSlideShownAt: serverNow(), currentSlidePeakLost: 0, currentSlideNudged: false });
    await update(ref(rtdb, dbPaths.session(sessionId)), {
      status: 'LIVE',
      started_at: serverTimestamp(),
    });
    getStore().notifyProjector({ type: 'STATUS', status: 'LIVE' });
  },

  recordSlideView: (hiddenAt) => {
    const { sessionId, currentSlide, currentSlideShownAt, currentSlidePeakLost, currentSlideNudged } = getStore();
    const viewRef = push(ref(rtdb, dbPaths.views(sessionId)));
    return set(viewRef, {
      view_id: viewRef.key,
      session_id: sessionId,
      slide_id: currentSlide,
      shown_at: currentSlideShownAt,
      hidden_at: hiddenAt,
      peak_lost_pct: currentSlidePeakLost,
      nudged: currentSlideNudged,
    });
  },

  setSlide: async (newSlideNo) => {
    const { sessionId, currentSlide, totalSlides, status, lostPct, isNudged } = getStore();
    if (newSlideNo < 1 || newSlideNo > totalSlides || newSlideNo === currentSlide) return;

    const now = serverNow();
    const saveView = status === 'LIVE' ? getStore().recordSlideView(now) : Promise.resolve();

    setStore({
      currentSlide: newSlideNo,
      currentSlideShownAt: now,
      currentSlidePeakLost: lostPct,
      currentSlideNudged: isNudged,
    });
    getStore().notifyProjector({ type: 'SLIDE_CHANGE', slideNo: newSlideNo });

    await Promise.all([
      saveView,
      update(ref(rtdb, dbPaths.session(sessionId)), { current_slide: newSlideNo }),
    ]);
  },

  nextSlide: () => {
    const { currentSlide, totalSlides } = getStore();
    if (currentSlide < totalSlides) {
      getStore().setSlide(currentSlide + 1);
    }
  },

  prevSlide: () => {
    const { currentSlide } = getStore();
    if (currentSlide > 1) {
      getStore().setSlide(currentSlide - 1);
    }
  },

  toggleHideNote: async (noteId, currentHidden) => {
    const { sessionId } = getStore();
    await update(ref(rtdb, `${dbPaths.notes(sessionId)}/${noteId}`), { hidden: !currentHidden });
  },

  endSession: async () => {
    const { sessionId, status } = getStore();

    await Promise.all([
      status === 'LIVE' ? getStore().recordSlideView(serverNow()) : Promise.resolve(),
      update(ref(rtdb, dbPaths.session(sessionId)), {
        status: 'ENDED',
        ended_at: serverTimestamp(),
      }),
    ]);

    getStore().notifyProjector({ type: 'STATUS', status: 'ENDED' });
    setStore({ status: 'ENDED' });
  },

  cleanup: () => {
    const { _listeners, _timelineInterval, _broadcastChannel } = getStore();
    _listeners.forEach((unsub) => unsub && unsub());
    if (_timelineInterval) clearInterval(_timelineInterval);
    if (_broadcastChannel) _broadcastChannel.close();

    setStore({
      session: null,
      sessionId: null,
      joinCode: null,
      lecture: null,
      slides: {},
      participants: {},
      totalPresent: 0,
      lostCount: 0,
      lostPct: 0,
      isNudged: false,
      notes: [],
      timeline: [],
      _listeners: [],
      _timelineInterval: null,
      _broadcastChannel: null,
    });
  },
}));
