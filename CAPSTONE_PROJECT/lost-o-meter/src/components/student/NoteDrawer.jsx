import React, { useState, useEffect } from 'react';
import Icon from '../Icon';
import { NOTE_GAP } from '../../lib/analytics';

export default function NoteDrawer({ onSendNote, lastNoteTime }) {
  const [isOpen, setIsOpen] = useState(false);
  const [text, setText] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [statusMsg, setStatusMsg] = useState('');
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const checkCooldown = () => {
      const diff = Math.ceil((NOTE_GAP - (Date.now() - (lastNoteTime || 0))) / 1000);
      setCooldown(diff > 0 ? diff : 0);
    };

    checkCooldown();
    const interval = setInterval(checkCooldown, 1000);
    return () => clearInterval(interval);
  }, [lastNoteTime]);

  useEffect(() => {
    if (!sent) return;
    const timer = setTimeout(() => {
      setSent(false);
      setStatusMsg('');
      setIsOpen(false);
    }, 2000);
    return () => clearTimeout(timer);
  }, [sent]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!text.trim() || cooldown > 0 || sending) return;
    setSending(true);
    try {
      await onSendNote(text);
      setText('');
      setStatusMsg('Note sent. Only your teacher can read it.');
      setSent(true);
    } catch (err) {
      setStatusMsg(err.message);
    } finally {
      setSending(false);
    }
  };

  if (!isOpen) {
    return (
      <div className="w-full max-w-md mx-auto px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="w-full min-h-[48px] px-4 rounded-xl border border-forest-200 bg-white/80 hover:bg-white text-forest-800 text-sm font-semibold flex items-center justify-center gap-2 shadow-sm transition-colors"
        >
          <Icon name="pencil" />
          Add an anonymous note
        </button>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md mx-auto px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-forest-200 shadow-md p-4 text-forest-900 animate-fadeIn"
      >
        <div className="flex items-center justify-between mb-2">
          <label htmlFor="note-text" className="text-sm font-bold text-forest-900">
            Note for your teacher
          </label>
          <button
            type="button"
            onClick={() => {
              setIsOpen(false);
              setStatusMsg('');
            }}
            className="min-h-[40px] px-3 -mr-2 text-forest-600 hover:text-forest-900 text-sm font-semibold rounded-lg"
          >
            Cancel
          </button>
        </div>

        <div className="relative">
          <input
            id="note-text"
            type="text"
            maxLength={80}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="e.g. Can you go over step 2 again?"
            aria-describedby="note-help"
            className="w-full text-base px-3 py-2.5 border border-forest-200 rounded-lg placeholder:text-forest-400 focus:outline-none focus:ring-2 focus:ring-forest-700 pr-14"
          />
          <span
            aria-hidden="true"
            className={`absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-bold tabular-nums ${
              text.length >= 75 ? 'text-lost-dark' : 'text-forest-400'
            }`}
          >
            {text.length}/80
          </span>
        </div>

        <p role="status" className="text-sm font-medium text-forest-700 min-h-[1.25rem] mt-2">
          {statusMsg}
        </p>

        <div className="flex items-center justify-between gap-3 pt-1">
          <span id="note-help" className="text-xs text-forest-600 tabular-nums">
            {cooldown > 0 ? `You can send another note in ${cooldown}s` : 'Up to 80 characters. Your name is not attached.'}
          </span>
          <button
            type="submit"
            disabled={!text.trim() || cooldown > 0 || sending}
            className="min-h-[44px] px-5 bg-forest-700 hover:bg-forest-900 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-bold rounded-lg transition-colors"
          >
            {sending ? 'Sending...' : 'Send'}
          </button>
        </div>
      </form>
    </div>
  );
}
