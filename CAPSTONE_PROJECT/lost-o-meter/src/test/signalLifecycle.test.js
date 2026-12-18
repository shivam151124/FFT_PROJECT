import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('../lib/firebase', () => ({
  rtdb: {},
  dbPaths: {
    joinCode: (code) => `codes/${code}`,
    session: (sessionId) => `sessions/${sessionId}`,
    lecture: (lectureId) => `lectures/${lectureId}`,
    participant: (sessionId, uid) => `participants/${sessionId}/${uid}`,
    signals: (sessionId) => `signals/${sessionId}`,
    notes: (sessionId) => `notes/${sessionId}`,
  },
  ref: vi.fn((db, path) => ({ path })),
  push: vi.fn((parent) => ({ path: `${parent.path}/k1`, key: 'k1' })),
  set: vi.fn(() => Promise.resolve()),
  update: vi.fn(() => Promise.resolve()),
  get: vi.fn(() => Promise.resolve({ exists: () => false, val: () => null })),
  onValue: vi.fn(() => () => {}),
  onDisconnect: vi.fn(() => ({
    update: vi.fn(() => Promise.resolve()),
    cancel: vi.fn(() => Promise.resolve()),
  })),
  serverTimestamp: vi.fn(() => 'SERVER_TIME'),
}));

import { useParticipantStore } from '../stores/participantStore';
import { headingFor } from '../lib/analytics';
import { set, update, get, onValue } from '../lib/firebase';

function snap(value) {
  return { exists: () => value !== null && value !== undefined, val: () => value };
}

function signalTypes() {
  let types = [];
  for (let i = 0; i < set.mock.calls.length; i++) {
    let data = set.mock.calls[i][1];
    if (data && data.type) types.push(data.type);
  }
  return types;
}

describe('student signal lifecycle', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useParticipantStore.getState().leaveSession();
    vi.clearAllMocks();
    useParticipantStore.setState({
      sessionId: 'S1',
      uid: 'u1',
      currentSlide: 2,
      state: 'IDLE',
      promptStillLost: false,
      lastStateChangeTime: 0,
      lastNoteTime: 0,
      error: null,
      notice: '',
    });
  });

  afterEach(() => {
    useParticipantStore.getState().clearTimers();
    vi.useRealTimers();
  });

  it('marks the student lost and logs a LOST signal for the current slide', async () => {
    await useParticipantStore.getState().tapLost();

    expect(useParticipantStore.getState().state).toBe('LOST');
    expect(update).toHaveBeenCalledWith({ path: 'participants/S1/u1' }, expect.objectContaining({ state: 'LOST' }));
    expect(set).toHaveBeenCalledWith(
      expect.objectContaining({ path: 'signals/S1/k1' }),
      expect.objectContaining({ type: 'LOST', slide_id: 2, participant_id: 'u1' })
    );
  });

  it('asks "still lost?" after 75 seconds', async () => {
    await useParticipantStore.getState().tapLost();

    vi.advanceTimersByTime(74000);
    expect(useParticipantStore.getState().promptStillLost).toBe(false);

    vi.advanceTimersByTime(1000);
    expect(useParticipantStore.getState().promptStillLost).toBe(true);
  });

  it('expires the signal after 90 seconds with no reply', async () => {
    await useParticipantStore.getState().tapLost();
    await vi.advanceTimersByTimeAsync(90000);

    expect(useParticipantStore.getState().state).toBe('IDLE');
    expect(useParticipantStore.getState().promptStillLost).toBe(false);
    expect(signalTypes()).toEqual(['LOST', 'EXPIRED']);
  });

  it('restarts both timers when the student says they are still lost', async () => {
    await useParticipantStore.getState().tapLost();
    await vi.advanceTimersByTimeAsync(75000);
    await useParticipantStore.getState().confirmStillLost();

    await vi.advanceTimersByTimeAsync(80000);
    expect(useParticipantStore.getState().state).toBe('LOST');

    await vi.advanceTimersByTimeAsync(10000);
    expect(useParticipantStore.getState().state).toBe('IDLE');
    expect(signalTypes()).toEqual(['LOST', 'STILL_LOST', 'EXPIRED']);
  });

  it('goes back to idle on "Got it" and cancels the expiry', async () => {
    await useParticipantStore.getState().tapLost();
    vi.advanceTimersByTime(3000);
    await useParticipantStore.getState().tapGotIt();

    expect(useParticipantStore.getState().state).toBe('IDLE');

    await vi.advanceTimersByTimeAsync(90000);
    expect(signalTypes()).toEqual(['LOST', 'GOT_IT']);
  });

  it('shows a short notice instead of the join error when tapping too fast', async () => {
    useParticipantStore.setState({ lastStateChangeTime: Date.now() });

    await useParticipantStore.getState().tapLost();

    let s = useParticipantStore.getState();
    expect(s.state).toBe('IDLE');
    expect(s.error).toBeNull();
    expect(s.notice).toMatch(/wait/i);
    expect(set).not.toHaveBeenCalled();
  });

  it('puts the student back to idle when the tap could not be saved', async () => {
    update.mockRejectedValueOnce(new Error('offline'));

    await useParticipantStore.getState().tapLost();

    expect(useParticipantStore.getState().state).toBe('IDLE');
    expect(useParticipantStore.getState().notice).toMatch(/could not/i);
  });

  it('resets to idle when the connection drops', async () => {
    let connectedCallback = null;
    onValue.mockImplementation((r, cb) => {
      if (r.path === '.info/connected') connectedCallback = cb;
      return () => {};
    });
    useParticipantStore.getState().watchConnection();
    await useParticipantStore.getState().tapLost();

    connectedCallback(snap(false));

    expect(useParticipantStore.getState().state).toBe('IDLE');
    await vi.advanceTimersByTimeAsync(90000);
    expect(signalTypes()).toEqual(['LOST']);
  });

  it('rejects notes longer than 80 characters', async () => {
    await expect(useParticipantStore.getState().sendNote('A'.repeat(81))).rejects.toThrow('80 characters');
  });

  it('allows only one note per minute', async () => {
    useParticipantStore.setState({ lastNoteTime: Date.now() });

    await expect(useParticipantStore.getState().sendNote('Quick question on slide')).rejects.toThrow('one note per minute');
  });
});

describe('joining a session', () => {
  beforeEach(() => {
    useParticipantStore.getState().leaveSession();
    vi.clearAllMocks();
    onValue.mockImplementation(() => () => {});
    useParticipantStore.setState({ error: null, notice: '' });
  });

  it('rejects with a readable message when the code does not exist', async () => {
    get.mockResolvedValueOnce(snap(null));

    await expect(useParticipantStore.getState().joinSession('abc123', 'u1')).rejects.toThrow(/ABC123/);
    expect(useParticipantStore.getState().error).toMatch(/ABC123/);
  }, 2000);

  it('rejects when the database refuses the participant write', async () => {
    get.mockImplementation((r) => {
      if (r.path === 'codes/ABC123') return Promise.resolve(snap('S1'));
      if (r.path === 'sessions/S1') return Promise.resolve(snap({ status: 'LIVE', current_slide: 1 }));
      return Promise.resolve(snap(null));
    });
    set.mockRejectedValueOnce(new Error('PERMISSION_DENIED'));

    await expect(useParticipantStore.getState().joinSession('ABC123', 'u1')).rejects.toThrow();
    expect(useParticipantStore.getState().error).toMatch(/not taking new students/);
  }, 2000);

  it('shows the ended screen instead of joining a finished session', async () => {
    get.mockImplementation((r) => {
      if (r.path === 'codes/ABC123') return Promise.resolve(snap('S1'));
      if (r.path === 'sessions/S1') return Promise.resolve(snap({ status: 'ENDED', current_slide: 4 }));
      return Promise.resolve(snap(null));
    });

    await useParticipantStore.getState().joinSession('ABC123', 'u1');

    expect(useParticipantStore.getState().sessionStatus).toBe('ENDED');
    expect(set).not.toHaveBeenCalled();
  }, 2000);

  it('registers the student as online and shows the real slide title', async () => {
    get.mockImplementation((r) => {
      if (r.path === 'codes/ABC123') return Promise.resolve(snap('S1'));
      if (r.path === 'sessions/S1') return Promise.resolve(snap({ lecture_id: 'L1', status: 'LIVE', current_slide: 2 }));
      if (r.path === 'lectures/L1') {
        return Promise.resolve(snap({
          page_count: 3,
          slides: { 1: { slide_no: 1, heading: 'Intro' }, 2: { slide_no: 2, heading: 'Joins' }, 3: { slide_no: 3, heading: 'Indexes' } },
        }));
      }
      return Promise.resolve(snap(null));
    });
    onValue.mockImplementation((r, cb) => {
      if (r.path === 'sessions/S1') cb(snap({ lecture_id: 'L1', status: 'LIVE', current_slide: 2 }));
      return () => {};
    });

    await useParticipantStore.getState().joinSession('ABC123', 'u1');

    expect(set).toHaveBeenCalledWith(
      { path: 'participants/S1/u1' },
      expect.objectContaining({ participant_id: 'u1', session_id: 'S1', state: 'IDLE', online: true })
    );
    await vi.waitFor(() => {
      const s = useParticipantStore.getState();
      expect(headingFor(s.slides, s.currentSlide)).toBe('Joins');
    });
    expect(useParticipantStore.getState().totalSlides).toBe(3);
  }, 2000);

  it('marks the student offline when they leave the page', async () => {
    get.mockImplementation((r) => {
      if (r.path === 'codes/ABC123') return Promise.resolve(snap('S1'));
      if (r.path === 'sessions/S1') return Promise.resolve(snap({ status: 'LIVE', current_slide: 1 }));
      return Promise.resolve(snap(null));
    });
    await useParticipantStore.getState().joinSession('ABC123', 'u1');
    vi.clearAllMocks();

    useParticipantStore.getState().leaveSession();

    expect(update).toHaveBeenCalledWith(
      { path: 'participants/S1/u1' },
      expect.objectContaining({ online: false, state: 'IDLE' })
    );
  }, 2000);
});
