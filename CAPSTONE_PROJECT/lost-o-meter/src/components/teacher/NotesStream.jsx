import React from 'react';

function NoteItem({ note, onToggleHideNote }) {
  const time = note.created_at
    ? new Date(note.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : '';

  return (
    <li className={`p-3 rounded-xl border text-sm ${
      note.hidden ? 'bg-gray-50 border-gray-200' : 'bg-forest-50 border-forest-100'
    }`}>
      <div className="flex items-center justify-between gap-2 mb-1">
        <span className="text-xs font-bold text-forest-800">Slide {note.slide_id}</span>
        <div className="flex items-center gap-1">
          <span className="text-xs text-forest-600 tabular-nums">{time}</span>
          <button
            type="button"
            onClick={() => onToggleHideNote(note.note_id, note.hidden)}
            className="text-xs font-semibold text-forest-700 hover:text-forest-900 underline min-h-[32px] px-2 rounded"
          >
            {note.hidden ? 'Show' : 'Hide'}
          </button>
        </div>
      </div>
      <p className={`break-words ${note.hidden ? 'text-forest-600 italic' : 'text-forest-900'}`}>
        {note.hidden ? 'Hidden note' : note.text}
      </p>
    </li>
  );
}

export default function NotesStream({ notes = [], onToggleHideNote, currentSlide }) {
  const slideNotes = notes.filter((n) => Number(n.slide_id) === currentSlide);
  const otherNotes = notes.filter((n) => Number(n.slide_id) !== currentSlide);

  return (
    <section aria-labelledby="notes-title" className="bg-white p-6 rounded-2xl border border-forest-100 shadow-sm flex flex-col h-full">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          <h2 id="notes-title" className="text-xs font-bold text-forest-600 uppercase tracking-wider">
            Student notes
          </h2>
          <p className="text-xs text-forest-600 mt-0.5">Only you can see these</p>
        </div>
        <span className="text-xs bg-forest-50 text-forest-900 font-semibold px-2 py-0.5 rounded tabular-nums flex-shrink-0">
          {slideNotes.length} on slide {currentSlide}
        </span>
      </div>

      <div className="flex-1 overflow-y-auto max-h-72 pr-1">
        {notes.length === 0 ? (
          <p className="text-sm text-forest-600 py-6 text-center">
            No notes yet. Students can send a short note from their phone.
          </p>
        ) : (
          <>
            {slideNotes.length > 0 && (
              <ul className="space-y-2">
                {slideNotes.map((note) => (
                  <NoteItem key={note.note_id} note={note} onToggleHideNote={onToggleHideNote} />
                ))}
              </ul>
            )}

            {otherNotes.length > 0 && (
              <div className={slideNotes.length > 0 ? 'pt-3 mt-3 border-t border-forest-100' : ''}>
                <h3 className="text-xs font-semibold text-forest-600 mb-2">
                  Earlier slides ({otherNotes.length})
                </h3>
                <ul className="space-y-2">
                  {otherNotes.map((note) => (
                    <NoteItem key={note.note_id} note={note} onToggleHideNote={onToggleHideNote} />
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
