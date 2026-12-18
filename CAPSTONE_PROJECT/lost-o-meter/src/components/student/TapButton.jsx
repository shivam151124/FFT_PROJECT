import React, { useState, useEffect } from 'react';

export default function TapButton({ state, onLost, onGotIt }) {
  const isLost = state === 'LOST';
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const handleClick = () => {
    if (cooldown > 0) return;
    setCooldown(3);
    if (isLost) {
      onGotIt();
    } else {
      onLost();
    }
  };

  return (
    <div className="flex flex-col items-center justify-center py-8">
      <button
        type="button"
        onClick={handleClick}
        aria-disabled={cooldown > 0}
        className={`w-56 h-56 rounded-full flex flex-col items-center justify-center shadow-xl transition active:scale-95 focus:outline-none focus-visible:ring-4 focus-visible:ring-offset-4 focus-visible:ring-offset-forest-50 ${
          isLost
            ? 'bg-lost hover:bg-lost-hover text-white focus-visible:ring-lost-dark shadow-lost/40 motion-safe:animate-pulse-subtle'
            : 'bg-amber-accent hover:brightness-105 text-forest-900 focus-visible:ring-forest-700 shadow-amber-accent/30'
        } ${cooldown > 0 ? 'opacity-80 cursor-wait' : 'cursor-pointer'}`}
      >
        <span className="text-3xl font-extrabold tracking-tight">
          {isLost ? 'Got it' : "I'm lost"}
        </span>
        <span className={`text-sm font-semibold mt-2 px-3 py-0.5 rounded-full tabular-nums ${isLost ? 'bg-black/20' : 'bg-white/40'}`}>
          {cooldown > 0 ? `Wait ${cooldown}s` : (isLost ? 'Tap when it makes sense' : 'Tap once')}
        </span>
      </button>

      <p className="text-center text-sm font-medium text-forest-600 mt-6 max-w-xs text-pretty">
        {isLost
          ? 'Your teacher can see that someone is lost on this slide. Tap Got it once it makes sense.'
          : 'Your teacher only sees how many students are lost, never who.'}
      </p>
    </div>
  );
}
