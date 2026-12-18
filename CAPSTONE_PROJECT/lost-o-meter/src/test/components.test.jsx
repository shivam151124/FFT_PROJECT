import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

vi.mock('../lib/pdf', () => ({
  renderPdfPage: vi.fn(() => Promise.resolve()),
}));

import SlideNavigator from '../components/teacher/SlideNavigator';
import QrModal from '../components/teacher/QrModal';
import NoteDrawer from '../components/student/NoteDrawer';

function renderNavigator(onPrev, onNext) {
  return render(
    <SlideNavigator
      currentSlide={2}
      totalSlides={5}
      slides={{ 2: { slide_no: 2, heading: 'Joins' } }}
      pdfDoc={null}
      onPrev={onPrev}
      onNext={onNext}
    />
  );
}

describe('slide navigator', () => {
  it('moves to the next slide with the right arrow key', () => {
    const onNext = vi.fn();
    renderNavigator(vi.fn(), onNext);

    fireEvent.keyDown(document.body, { key: 'ArrowRight' });

    expect(onNext).toHaveBeenCalledTimes(1);
  });

  it('lets Space press a focused button instead of changing the slide', () => {
    const onNext = vi.fn();
    renderNavigator(vi.fn(), onNext);
    const prevButton = screen.getByRole('button', { name: /previous/i });
    prevButton.focus();

    fireEvent.keyDown(prevButton, { key: ' ' });

    expect(onNext).not.toHaveBeenCalled();
  });

  it('shows the slide title', () => {
    renderNavigator(vi.fn(), vi.fn());

    expect(screen.getByRole('heading', { name: /Joins/ })).toBeInTheDocument();
  });
});

describe('QR code dialog', () => {
  it('is announced as a dialog', () => {
    render(<QrModal joinCode="ABC123" isOpen onClose={vi.fn()} />);

    expect(screen.getByRole('dialog', { name: /join/i })).toBeInTheDocument();
  });

  it('closes with the Escape key', () => {
    const onClose = vi.fn();
    render(<QrModal joinCode="ABC123" isOpen onClose={onClose} />);

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('note drawer', () => {
  it('has a labelled note box and sends the typed note', async () => {
    const onSendNote = vi.fn(() => Promise.resolve());
    render(<NoteDrawer onSendNote={onSendNote} lastNoteTime={0} />);

    fireEvent.click(screen.getByRole('button', { name: /note/i }));
    const box = screen.getByLabelText(/note/i);
    fireEvent.change(box, { target: { value: 'Step 2 went too fast' } });
    fireEvent.click(screen.getByRole('button', { name: /send/i }));

    expect(onSendNote).toHaveBeenCalledWith('Step 2 went too fast');
    expect(await screen.findByText(/note sent/i)).toBeInTheDocument();
  });
});
