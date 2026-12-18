import { useEffect } from 'react';
import { renderPdfPage } from './pdf';

export function usePdfPage(canvasRef, pdfDoc, pageNo, scale) {
  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;

    let task = null;
    let stopped = false;

    pdfDoc.getPage(pageNo).then((page) => {
      if (stopped || !canvasRef.current) return;
      task = renderPdfPage(page, canvasRef.current, scale);
      task.promise.catch(() => {});
    }).catch(() => {});

    return () => {
      stopped = true;
      if (task) task.cancel();
    };
  }, [canvasRef, pdfDoc, pageNo, scale]);
}
