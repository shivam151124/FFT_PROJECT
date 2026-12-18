import React from 'react';

export default function SlideHeader({ currentSlide, totalSlides, heading, courseTitle }) {
  return (
    <header className="w-full bg-forest-900 text-forest-50 pt-[max(1rem,env(safe-area-inset-top))] pb-4 px-6 shadow-sm">
      <div className="max-w-md mx-auto flex flex-col items-center text-center">
        {courseTitle && (
          <span className="text-xs uppercase tracking-wider text-forest-300 font-semibold mb-1">
            {courseTitle}
          </span>
        )}
        <span className="text-sm font-semibold bg-forest-700 px-2.5 py-0.5 rounded-full text-white tabular-nums">
          Slide {currentSlide}{totalSlides > 1 ? ` of ${totalSlides}` : ''}
        </span>
        <h1 className="text-lg font-bold text-white mt-1 line-clamp-2 text-balance">
          {heading || `Slide ${currentSlide}`}
        </h1>
      </div>
    </header>
  );
}
