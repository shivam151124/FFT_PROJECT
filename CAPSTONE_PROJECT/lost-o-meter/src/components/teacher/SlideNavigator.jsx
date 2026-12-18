import React, { useEffect, useRef } from 'react';
import { usePdfPage } from '../../lib/usePdfPage';
import { headingFor } from '../../lib/analytics';
import Icon from '../Icon';

export default function SlideNavigator({
  currentSlide,
  totalSlides,
  slides = {},
  pdfDoc,
  pdfMissing,
  pdfError,
  lectureTitle,
  onPickPdf,
  onPrev,
  onNext
}) {
  const canvasRef = useRef(null);
  usePdfPage(canvasRef, pdfDoc, currentSlide, 1.2);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (document.querySelector('[aria-modal="true"]')) return;
      const tag = e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target.isContentEditable) return;
      if (e.key === ' ' && (tag === 'BUTTON' || tag === 'A')) return;

      if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') {
        e.preventDefault();
        onNext();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        onPrev();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onPrev, onNext]);

  const slideHeading = headingFor(slides, currentSlide);

  return (
    <section aria-labelledby="slide-title" className="bg-white p-6 rounded-2xl border border-forest-100 shadow-sm flex flex-col h-full">
      <div className="mb-4">
        <p className="text-xs font-bold text-forest-600 uppercase tracking-wider tabular-nums">
          Slide {currentSlide} of {totalSlides}
        </p>
        <h2 id="slide-title" className="text-base font-bold text-forest-900 mt-0.5 line-clamp-2">
          {slideHeading}
        </h2>
      </div>

      <div className="flex-1 min-h-[260px] bg-forest-50 rounded-xl border border-forest-100 flex items-center justify-center p-4 overflow-hidden">
        {pdfDoc ? (
          <canvas
            ref={canvasRef}
            role="img"
            aria-label={`Slide ${currentSlide}: ${slideHeading}`}
            className="block w-auto h-auto max-w-full max-h-[340px] rounded shadow-sm"
          />
        ) : (
          <div className="text-center p-6 max-w-sm">
            <Icon name="slides" className="w-10 h-10 mx-auto text-forest-400 mb-3" />
            {pdfMissing ? (
              <>
                <p className="text-sm font-bold text-forest-900">
                  The slides are not saved on this laptop
                </p>
                <p className="text-sm text-forest-600 mt-1">
                  Open {lectureTitle ? `"${lectureTitle}.pdf"` : 'the lecture PDF'} again to show it here and on the projector.
                </p>
                <label className="mt-4 inline-flex items-center gap-2 min-h-[44px] px-4 bg-forest-900 hover:bg-forest-700 text-white text-sm font-bold rounded-xl cursor-pointer transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-forest-700 has-[:focus-visible]:ring-offset-2">
                  <Icon name="upload" />
                  Open PDF
                  <input type="file" accept="application/pdf,.pdf" onChange={onPickPdf} className="sr-only" />
                </label>
                {pdfError && (
                  <p role="alert" className="text-sm font-semibold text-lost-dark mt-3">{pdfError}</p>
                )}
              </>
            ) : (
              <p className="text-sm text-forest-600">Loading slides...</p>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-3 mt-4">
        <button
          type="button"
          onClick={onPrev}
          disabled={currentSlide <= 1}
          className="min-h-[44px] px-4 bg-white hover:bg-forest-50 disabled:opacity-40 disabled:cursor-not-allowed text-forest-900 font-bold text-sm rounded-xl border border-forest-200 flex items-center gap-1.5 transition-colors"
        >
          <Icon name="left" />
          Previous
        </button>
        <span className="text-xs text-forest-600 hidden sm:block">
          Use the arrow keys or a clicker
        </span>
        <button
          type="button"
          onClick={onNext}
          disabled={currentSlide >= totalSlides}
          className="min-h-[44px] px-4 bg-forest-900 hover:bg-forest-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold text-sm rounded-xl shadow-sm flex items-center gap-1.5 transition-colors"
        >
          Next
          <Icon name="right" />
        </button>
      </div>
    </section>
  );
}
