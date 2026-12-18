import { describe, it, expect } from 'vitest';
import { computeSessionReport, computeMeter } from '../lib/analytics';

describe('post-lecture report', () => {
  it('computes peak % lost, signal counts and resolution rate per slide', () => {
    const slides = {
      1: { slide_no: 1, heading: 'Introduction to Normalization' },
      2: { slide_no: 2, heading: 'First Normal Form (1NF)' },
      3: { slide_no: 3, heading: 'Second Normal Form (2NF)' },
    };

    const participants = {
      p1: { participant_id: 'p1' },
      p2: { participant_id: 'p2' },
      p3: { participant_id: 'p3' },
      p4: { participant_id: 'p4' },
    };

    const slideViews = {
      v1: { slide_id: 1, shown_at: 1000, hidden_at: 31000, peak_lost_pct: 25, nudged: true },
      v2: { slide_id: 2, shown_at: 31000, hidden_at: 91000, peak_lost_pct: 75, nudged: true },
      v3: { slide_id: 3, shown_at: 91000, hidden_at: 121000, peak_lost_pct: 0, nudged: false },
    };

    const signals = {
      s1: { participant_id: 'p1', slide_id: 2, type: 'LOST', created_at: 35000 },
      s2: { participant_id: 'p2', slide_id: 2, type: 'LOST', created_at: 36000 },
      s3: { participant_id: 'p3', slide_id: 2, type: 'LOST', created_at: 37000 },
      s4: { participant_id: 'p1', slide_id: 2, type: 'GOT_IT', created_at: 50000 },
      s5: { participant_id: 'p2', slide_id: 2, type: 'EXPIRED', created_at: 85000 },
    };

    const session = { status: 'ENDED', threshold_pct: 25, started_at: 1000, ended_at: 121000 };

    const report = computeSessionReport({ slides, slideViews, signals, participants, session });

    expect(report.totalStudents).toBe(4);
    expect(report.slideMetrics).toHaveLength(3);

    const s2 = report.slideMetrics.find((s) => s.slideNo === 2);
    expect(s2.heading).toBe('First Normal Form (1NF)');
    expect(s2.peakLostPct).toBe(75);
    expect(s2.lostTaps).toBe(3);
    expect(s2.gotItTaps).toBe(1);
    expect(s2.expiredCount).toBe(1);
    expect(s2.resolutionRate).toBe(50);
    expect(s2.timeSpentSeconds).toBe(60);
    expect(s2.nudged).toBe(true);

    expect(report.topReTeachList[0].slideNo).toBe(2);
    expect(report.topReTeachList[0].peakLostPct).toBe(75);
    expect(report.durationSeconds).toBe(120);
  });

  it('detects confusion carried over from a slide that crossed the threshold', () => {
    const slides = {
      6: { slide_no: 6, heading: 'Complex Pointer Arithmetic' },
      7: { slide_no: 7, heading: 'Memory Layout' },
    };
    const participants = { p1: {}, p2: {} };
    const slideViews = {
      v6: { slide_id: 6, shown_at: 1000, hidden_at: 30000, peak_lost_pct: 50, nudged: true },
      v7: { slide_id: 7, shown_at: 30000, hidden_at: 60000, peak_lost_pct: 50, nudged: true },
    };

    const report = computeSessionReport({ slides, slideViews, signals: {}, participants, session: { threshold_pct: 25 } });

    expect(report.slideMetrics.find((s) => s.slideNo === 7).carriedOver).toBe(true);
  });

  it('reports zero students when nobody joined', () => {
    const report = computeSessionReport({ slides: { 1: { slide_no: 1, heading: 'Only slide' } } });

    expect(report.totalStudents).toBe(0);
    expect(report.slideMetrics[0].peakLostPct).toBe(0);
    expect(report.slideMetrics[0].resolutionRate).toBeNull();
    expect(report.overallResolutionRate).toBeNull();
  });

  it('gives no time to slides that were never shown', () => {
    const slides = {
      1: { slide_no: 1, heading: 'Shown' },
      2: { slide_no: 2, heading: 'Skipped' },
    };
    const slideViews = { v1: { slide_id: 1, shown_at: 0, hidden_at: 45000, peak_lost_pct: 0 } };

    const report = computeSessionReport({ slides, slideViews });

    expect(report.slideMetrics[0].timeSpentSeconds).toBe(45);
    expect(report.slideMetrics[1].timeSpentSeconds).toBe(0);
  });
});

describe('live meter', () => {
  const now = 1000000;

  it('counts only students who are still connected', () => {
    const meter = computeMeter({
      a: { state: 'LOST', state_since: now - 1000, online: true },
      b: { state: 'IDLE', online: true },
      c: { state: 'LOST', state_since: now - 1000, online: false },
    }, now, 25);

    expect(meter.totalPresent).toBe(2);
    expect(meter.lostCount).toBe(1);
    expect(meter.lostPct).toBe(50);
    expect(meter.isNudged).toBe(true);
  });

  it('ignores lost signals older than 90 seconds', () => {
    const meter = computeMeter({
      a: { state: 'LOST', state_since: now - 91000, online: true },
      b: { state: 'IDLE', online: true },
    }, now, 25);

    expect(meter.lostCount).toBe(0);
    expect(meter.isNudged).toBe(false);
  });

  it('shows 0% when the room is empty', () => {
    const meter = computeMeter({}, now, 25);

    expect(meter.totalPresent).toBe(0);
    expect(meter.lostPct).toBe(0);
    expect(meter.isNudged).toBe(false);
  });
});
