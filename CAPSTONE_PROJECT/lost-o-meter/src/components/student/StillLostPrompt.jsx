import React, { useState, useEffect } from 'react';

export default function StillLostPrompt({ onConfirmStillLost, onGotIt }) {
  const [secondsLeft, setSecondsLeft] = useState(15);

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] animate-rise">
      <section
        role="alert"
        aria-labelledby="still-lost-title"
        className="max-w-md mx-auto bg-white border-2 border-amber-accent rounded-2xl shadow-2xl p-5 text-forest-900"
      >
        <div className="flex items-center justify-between gap-3 mb-2">
          <h2 id="still-lost-title" className="font-bold text-base">
            Still lost on this slide?
          </h2>
          <span className="text-xs font-semibold text-forest-600 bg-forest-50 px-2 py-0.5 rounded tabular-nums">
            Clears in {secondsLeft}s
          </span>
        </div>
        <p className="text-sm text-forest-600 mb-4">
          If you don't answer, your signal clears so your teacher's meter stays accurate.
        </p>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onConfirmStillLost}
            className="w-full min-h-[44px] px-3 bg-lost-dark hover:bg-lost-darker text-white text-sm font-bold rounded-xl shadow transition-colors"
          >
            Yes, still lost
          </button>
          <button
            type="button"
            onClick={onGotIt}
            className="w-full min-h-[44px] px-3 bg-forest-700 hover:bg-forest-900 text-white text-sm font-bold rounded-xl shadow transition-colors"
          >
            I'm good now
          </button>
        </div>
      </section>
    </div>
  );
}
