export const EXPIRY_MS = 90000;
export const NOTE_GAP = 60000;

export function pctOrDash(value) {
  return value === null || value === undefined ? '-' : `${value}%`;
}

export function headingFor(slides, slideNo) {
  const slide = slides && slides[slideNo];
  return slide && slide.heading ? slide.heading : `Slide ${slideNo}`;
}

function isLostSignal(signal) {
  return signal.type === 'LOST' || signal.type === 'STILL_LOST';
}

export function computeMeter(participants, now, thresholdPct) {
  const present = Object.values(participants || {}).filter((p) => p.online !== false);
  const lost = present.filter((p) => p.state === 'LOST' && now - (p.state_since || 0) <= EXPIRY_MS);
  const lostPct = present.length > 0 ? Math.round((lost.length / present.length) * 100) : 0;

  return {
    totalPresent: present.length,
    lostCount: lost.length,
    lostPct,
    isNudged: present.length > 0 && lostPct >= thresholdPct,
  };
}

export function computeSessionReport({
  slides = {},
  slideViews = {},
  signals = {},
  participants = {},
  session = {}
}) {
  const signalList = Object.values(signals || {});
  const viewList = Object.values(slideViews || {});
  const totalStudents = Object.keys(participants || {}).length;
  const thresholdPct = session.threshold_pct || 25;

  const slideNumbers = new Set();
  Object.keys(slides || {}).forEach((k) => slideNumbers.add(Number(k)));
  viewList.forEach((v) => { if (v.slide_id) slideNumbers.add(Number(v.slide_id)); });
  signalList.forEach((s) => { if (s.slide_id) slideNumbers.add(Number(s.slide_id)); });

  const sortedSlideNos = Array.from(slideNumbers).filter((n) => n > 0).sort((a, b) => a - b);
  if (sortedSlideNos.length === 0) {
    sortedSlideNos.push(1);
  }

  let totalGotItAll = 0;
  let totalExpiredAll = 0;

  const slideMetrics = sortedSlideNos.map((slideNo, index) => {
    const heading = headingFor(slides, slideNo);

    const slideSignals = signalList.filter((s) => Number(s.slide_id) === slideNo);
    const lostTaps = slideSignals.filter(isLostSignal).length;
    const gotItTaps = slideSignals.filter((s) => s.type === 'GOT_IT').length;
    const expiredCount = slideSignals.filter((s) => s.type === 'EXPIRED').length;

    totalGotItAll += gotItTaps;
    totalExpiredAll += expiredCount;

    const viewsForSlide = viewList.filter((v) => Number(v.slide_id) === slideNo);
    let timeSpentSeconds = 0;
    let recordedPeak = 0;
    let nudged = false;

    viewsForSlide.forEach((v) => {
      const start = v.shown_at || 0;
      const end = v.hidden_at || 0;
      if (end > start) {
        timeSpentSeconds += Math.round((end - start) / 1000);
      }
      if (v.peak_lost_pct && v.peak_lost_pct > recordedPeak) {
        recordedPeak = v.peak_lost_pct;
      }
      if (v.nudged) nudged = true;
    });

    let peakLostPct = recordedPeak;
    if (peakLostPct === 0 && lostTaps > 0) {
      const uniqueLostParticipants = new Set(slideSignals.filter(isLostSignal).map((s) => s.participant_id));
      peakLostPct = Math.min(100, Math.round((uniqueLostParticipants.size / Math.max(totalStudents, 1)) * 100));
    }

    const resolvedTotal = gotItTaps + expiredCount;
    const resolutionRate = resolvedTotal > 0 ? Math.round((gotItTaps / resolvedTotal) * 100) : null;

    let carriedOver = false;
    if (index > 0) {
      const prevSlide = sortedSlideNos[index - 1];
      const prevPeak = viewList
        .filter((v) => Number(v.slide_id) === prevSlide)
        .reduce((max, v) => Math.max(max, v.peak_lost_pct || 0), 0);
      if (prevPeak >= thresholdPct && peakLostPct >= 15) {
        carriedOver = true;
      }
    }

    return {
      slideNo,
      heading,
      peakLostPct,
      totalSignals: slideSignals.length,
      lostTaps,
      gotItTaps,
      expiredCount,
      timeSpentSeconds,
      resolutionRate,
      carriedOver,
      nudged: nudged || peakLostPct >= thresholdPct,
    };
  });

  const topReTeachList = [...slideMetrics]
    .filter((s) => s.peakLostPct > 0)
    .sort((a, b) => b.peakLostPct - a.peakLostPct)
    .slice(0, 3);

  const totalResolved = totalGotItAll + totalExpiredAll;
  const overallResolutionRate = totalResolved > 0 ? Math.round((totalGotItAll / totalResolved) * 100) : null;

  const durationSeconds = session.started_at && session.ended_at
    ? Math.round((session.ended_at - session.started_at) / 1000)
    : slideMetrics.reduce((sum, s) => sum + s.timeSpentSeconds, 0);

  return {
    slideMetrics,
    topReTeachList,
    totalStudents,
    totalSignals: signalList.length,
    overallResolutionRate,
    durationSeconds,
    thresholdPct,
  };
}
