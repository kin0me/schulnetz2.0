const MAX_PAGES = 4;
const PAGE_WIDTH = 1400;

/**
 * Convertit un PDF en une seule image JPEG (pages empilées verticalement),
 * car le modèle d'analyse n'accepte que des images.
 * pdf.js est chargé à la demande pour ne pas alourdir le bundle principal.
 * @param {File|Blob} file - Fichier PDF
 * @returns {Promise<string>} Base64 du JPEG
 */
export const pdfToJpegBase64 = async (file) => {
  const [pdfjs, { default: workerUrl }] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url')
  ]);
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

  const loadingTask = pdfjs.getDocument({ data: await file.arrayBuffer() });
  try {
    const pdf = await loadingTask.promise;
    if (pdf.numPages > MAX_PAGES) {
      throw new Error(`PDF trop long (${pdf.numPages} pages). Maximum: ${MAX_PAGES} pages.`);
    }

    const pages = [];
    for (let n = 1; n <= pdf.numPages; n += 1) {
      const page = await pdf.getPage(n);
      const scale = PAGE_WIDTH / page.getViewport({ scale: 1 }).width;
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = PAGE_WIDTH;
      canvas.height = Math.ceil(viewport.height);
      await page.render({ canvas, viewport }).promise;
      pages.push(canvas);
    }

    const output = document.createElement('canvas');
    output.width = PAGE_WIDTH;
    output.height = pages.reduce((sum, canvas) => sum + canvas.height, 0);
    const ctx = output.getContext('2d', { alpha: false });
    let y = 0;
    for (const canvas of pages) {
      ctx.drawImage(canvas, 0, y);
      y += canvas.height;
    }
    return output.toDataURL('image/jpeg', 0.8).split(',')[1];
  } finally {
    await loadingTask.destroy();
  }
};
