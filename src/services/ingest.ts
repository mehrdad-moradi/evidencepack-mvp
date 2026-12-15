/**
 * Browser-local document ingestion for PDF and DOCX files.
 *
 * Parsing happens entirely in the browser (pdf.js worker / mammoth):
 * file contents never leave the page in demo mode. Both libraries are
 * loaded lazily via dynamic import so the initial bundle stays small and
 * demo mode keeps working offline.
 */

export interface IngestedText {
  text: string;
  /** Number of pages, for PDFs. Undefined for other formats. */
  pageCount?: number;
}

/** Extract plain text from a PDF file, page by page. */
export async function extractPdfText(file: File): Promise<IngestedText> {
  const pdfjs = await import('pdfjs-dist');
  // Vite serves the worker as a separate asset; ?url gives its final URL.
  const workerUrl = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

  const data = new Uint8Array(await file.arrayBuffer());
  const pdf = await pdfjs.getDocument({ data }).promise;
  const pages: string[] = [];

  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();
    let pageText = '';
    for (const item of content.items) {
      if ('str' in item) {
        pageText += item.str;
        pageText += item.hasEOL ? '\n' : ' ';
      }
    }
    pages.push(`--- Page ${pageNumber} ---\n${pageText.trim()}`);
    page.cleanup();
  }

  const pageCount = pdf.numPages;
  await pdf.destroy();
  const text = pages.join('\n\n').trim();
  if (!text.replace(/--- Page \d+ ---/g, '').trim()) {
    throw new Error(
      'No extractable text found. This PDF may be scanned images only; OCR is not supported yet.',
    );
  }
  return { text, pageCount };
}

/** Extract plain text from a DOCX file. */
export async function extractDocxText(file: File): Promise<IngestedText> {
  const mammoth = await import('mammoth');
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer });
  const text = result.value.trim();
  if (!text) {
    throw new Error('No extractable text found in this DOCX file.');
  }
  return { text };
}

export function isPdf(file: File): boolean {
  return file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
}

export function isDocx(file: File): boolean {
  return (
    file.type ===
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    /\.docx$/i.test(file.name)
  );
}
