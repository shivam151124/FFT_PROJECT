import { describe, it, expect, vi } from 'vitest';

vi.mock('pdfjs-dist', () => ({
  GlobalWorkerOptions: {},
  getDocument: vi.fn(),
}));

import { extractSlideHeadings } from '../lib/pdf';

function text(str, size, y) {
  return { str, transform: [size, 0, 0, size, 40, y] };
}

function fakePdf(pages) {
  return {
    numPages: pages.length,
    getPage: (n) => Promise.resolve({
      getTextContent: () => Promise.resolve({ items: pages[n - 1] }),
    }),
  };
}

describe('slide headings', () => {
  it('stores each slide as an object with its number and biggest text', async () => {
    const pdf = fakePdf([
      [text('small footer', 10, 20), text('Normal Forms', 32, 500)],
      [text('Joins', 28, 500)],
    ]);

    const slides = await extractSlideHeadings(pdf);

    expect(slides[1]).toEqual({ slide_no: 1, heading: 'Normal Forms' });
    expect(slides[2]).toEqual({ slide_no: 2, heading: 'Joins' });
  });

  it('joins a title that the PDF split into pieces on one line', async () => {
    const pdf = fakePdf([
      [text('Second', 32, 500), text('Normal Form', 32, 500), text('Body text', 18, 400)],
    ]);

    const slides = await extractSlideHeadings(pdf);

    expect(slides[1].heading).toBe('Second Normal Form');
  });

  it('falls back to "Slide n" when a page has no usable text', async () => {
    const pdf = fakePdf([[text(' ', 20, 500)]]);

    const slides = await extractSlideHeadings(pdf);

    expect(slides[1]).toEqual({ slide_no: 1, heading: 'Slide 1' });
  });
});
