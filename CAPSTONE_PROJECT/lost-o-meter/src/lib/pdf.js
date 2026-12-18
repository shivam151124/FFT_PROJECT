import * as pdfjsLib from 'pdfjs-dist';
import { getPdfFromIndexedDb } from './db';

if (typeof window !== 'undefined') {
  pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url
  ).toString();
}

export async function loadPdfDocument(arrayBuffer) {
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  return await loadingTask.promise;
}

export async function loadSavedPdf(fileHash) {
  const buffer = fileHash ? await getPdfFromIndexedDb(fileHash) : null;
  return buffer ? loadPdfDocument(buffer) : null;
}

function fontSize(item) {
  return Math.abs(item.transform[0]) || 12;
}

export async function extractSlideHeadings(pdfDoc) {
  const slides = {};

  for (let i = 1; i <= pdfDoc.numPages; i++) {
    let heading = '';

    try {
      const page = await pdfDoc.getPage(i);
      const textContent = await page.getTextContent();
      const items = textContent.items.filter((item) => item.str && item.str.trim());

      let biggest = 0;
      let first = null;
      items.forEach((item) => {
        if (item.str.trim().length > 2 && fontSize(item) > biggest) {
          biggest = fontSize(item);
          first = item;
        }
      });

      if (first) {
        heading = items
          .filter((item) => fontSize(item) === biggest && Math.abs(item.transform[5] - first.transform[5]) < 2)
          .map((item) => item.str.trim())
          .join(' ')
          .replace(/\s+/g, ' ')
          .slice(0, 80);
      }
    } catch {
      heading = '';
    }

    slides[i] = { slide_no: i, heading: heading || `Slide ${i}` };
  }

  return slides;
}

export function renderPdfPage(page, canvas, scale) {
  const ratio = window.devicePixelRatio || 1;
  const viewport = page.getViewport({ scale: Math.min(scale * ratio, 2) });

  canvas.width = viewport.width;
  canvas.height = viewport.height;

  return page.render({
    canvasContext: canvas.getContext('2d'),
    viewport: viewport,
  });
}
