import React, { useEffect, useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';

export default function QrModal({ joinCode, isOpen, onClose }) {
  const closeRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;

    const previous = document.activeElement;
    if (closeRef.current) closeRef.current.focus();

    const handleKey = (e) => {
      if (e.key === 'Escape') {
        onCloseRef.current();
      } else if (e.key === 'Tab') {
        e.preventDefault();
        if (closeRef.current) closeRef.current.focus();
      }
    };

    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('keydown', handleKey);
      if (previous && previous.focus) previous.focus();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const joinUrl = `${window.location.origin}/join/${joinCode}`;

  return (
    <div
      className="fixed inset-0 z-50 bg-forest-900/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="qr-title"
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl max-w-sm w-full p-8 text-center shadow-2xl animate-fadeIn"
      >
        <h2 id="qr-title" className="text-xl font-extrabold text-forest-900 mb-1">
          Join this session
        </h2>
        <p className="text-sm text-forest-600 mb-6">
          Scan with a phone camera, or open the link and type the code.
        </p>

        <div className="bg-white p-3 rounded-xl inline-block border border-forest-100 mb-6">
          <QRCodeSVG
            value={joinUrl}
            size={200}
            bgColor="#FFFFFF"
            fgColor="#17332B"
            level="M"
            title={`QR code for ${joinUrl}`}
          />
        </div>

        <p className="text-xs font-bold text-forest-600 uppercase tracking-widest mb-1">
          Session code
        </p>
        <p className="text-4xl font-mono font-black text-forest-900 tracking-widest mb-2">
          {joinCode}
        </p>
        <p className="text-sm text-forest-600 mb-6 break-all">
          {window.location.host}/join/{joinCode}
        </p>

        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          className="w-full min-h-[44px] bg-forest-900 hover:bg-forest-700 text-white font-bold text-sm rounded-xl transition-colors"
        >
          Close
        </button>
      </div>
    </div>
  );
}
