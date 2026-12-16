import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';
import type {
  JpgFileItem,
  JpgToPdfPageSize,
  PageNumberOptions,
  PdfFileItem,
  ProcessedPdfResult,
  RotationAngle,
  WatermarkOptions,
} from '../types/pdf';

const MAX_FILE_SIZE_BYTES = 150 * 1024 * 1024; // 150 MB safe browser limit
const MAX_IMAGE_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB per image limit

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

function hasPdfSignature(bytes: Uint8Array): boolean {
  const limit = Math.min(bytes.length, 1024);
  let header = '';
  for (let i = 0; i < limit; i++) {
    header += String.fromCharCode(bytes[i]);
  }
  return header.includes('%PDF-');
}

export async function validateAndLoadPdf(file: File): Promise<PdfFileItem> {
  if (!file) {
    throw new Error('No file was provided.');
  }

  const lowerName = file.name.toLowerCase();
  if (!lowerName.endsWith('.pdf') && file.type !== 'application/pdf') {
    throw new Error(`"${file.name}" is not a PDF file. Please select a valid .pdf document.`);
  }

  if (file.size === 0) {
    throw new Error(`"${file.name}" is empty (0 bytes) and cannot be processed.`);
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error(`"${file.name}" exceeds the 150 MB browser processing limit.`);
  }

  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  if (!hasPdfSignature(bytes)) {
    throw new Error(`"${file.name}" does not contain a valid PDF header.`);
  }

  try {
    const doc = await PDFDocument.load(bytes, { ignoreEncryption: false });
    const pageCount = doc.getPageCount();
    if (pageCount === 0) {
      throw new Error(`"${file.name}" has 0 pages.`);
    }

    return {
      id: `${file.name}-${file.size}-${crypto.randomUUID()}`,
      file,
      name: file.name,
      size: file.size,
      pageCount,
      bytes,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : '';
    if (message.toLowerCase().includes('encrypted') || message.toLowerCase().includes('password')) {
      throw new Error(
        `"${file.name}" is password-protected. Unlock the PDF before using this tool.`
      );
    }
    if (message.includes('0 pages')) {
      throw err;
    }
    throw new Error(
      `"${file.name}" appears to be corrupted or uses an unsupported PDF structure.`
    );
  }
}

export async function mergePdfFiles(items: PdfFileItem[]): Promise<ProcessedPdfResult> {
  if (items.length < 2) {
    throw new Error('Please add at least 2 PDF files to merge.');
  }

  const mergedPdf = await PDFDocument.create();

  for (const item of items) {
    const srcDoc = await PDFDocument.load(item.bytes);
    const copiedPages = await mergedPdf.copyPages(srcDoc, srcDoc.getPageIndices());
    for (const page of copiedPages) {
      mergedPdf.addPage(page);
    }
  }

  const savedBytes = await mergedPdf.save();
  const baseName = items[0].name.replace(/\.pdf$/i, '');

  return {
    bytes: savedBytes,
    fileName: `${baseName}_merged.pdf`,
    pageCount: mergedPdf.getPageCount(),
    size: savedBytes.byteLength,
  };
}

export function parsePageRanges(
  input: string,
  maxPages: number
): { pages: number[]; error?: string } {
  const trimmed = input.trim();
  if (!trimmed) {
    return { pages: [], error: 'Enter at least one page number or range (e.g. 1-3, 5).' };
  }

  const parts = trimmed.split(',').map((part) => part.trim()).filter(Boolean);
  if (parts.length === 0) {
    return { pages: [], error: 'Enter valid page numbers separated by commas.' };
  }

  const pageSet = new Set<number>();
  const orderedPages: number[] = [];

  for (const part of parts) {
    if (/^\d+$/.test(part)) {
      const pageNum = Number(part);
      if (pageNum < 1 || pageNum > maxPages) {
        return {
          pages: [],
          error: `Page ${pageNum} is out of bounds. This document has ${maxPages} page${maxPages === 1 ? '' : 's'}.`,
        };
      }
      if (!pageSet.has(pageNum)) {
        pageSet.add(pageNum);
        orderedPages.push(pageNum);
      }
    } else if (/^(\d+)\s*-\s*(\d+)$/.test(part)) {
      const match = part.match(/^(\d+)\s*-\s*(\d+)$/);
      if (!match) {
        return { pages: [], error: `Invalid range "${part}".` };
      }
      const start = Number(match[1]);
      const end = Number(match[2]);

      if (start < 1 || end < 1 || start > maxPages || end > maxPages) {
        return {
          pages: [],
          error: `Range "${part}" is out of bounds (1–${maxPages}).`,
        };
      }
      if (start > end) {
        return {
          pages: [],
          error: `Invalid range "${part}": start page cannot be greater than end page.`,
        };
      }

      for (let p = start; p <= end; p++) {
        if (!pageSet.has(p)) {
          pageSet.add(p);
          orderedPages.push(p);
        }
      }
    } else {
      return {
        pages: [],
        error: `Invalid token "${part}". Use numbers or ranges like "1-3, 5".`,
      };
    }
  }

  if (orderedPages.length === 0) {
    return { pages: [], error: 'No pages selected.' };
  }

  return { pages: orderedPages };
}

export function formatPagesToRangeString(pages: number[]): string {
  if (pages.length === 0) return '';
  const sorted = [...new Set(pages)].sort((a, b) => a - b);
  const ranges: string[] = [];
  let start = sorted[0];
  let end = sorted[0];

  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] === end + 1) {
      end = sorted[i];
    } else {
      ranges.push(start === end ? `${start}` : `${start}-${end}`);
      start = sorted[i];
      end = sorted[i];
    }
  }
  ranges.push(start === end ? `${start}` : `${start}-${end}`);
  return ranges.join(', ');
}

export async function splitPdfFile(
  item: PdfFileItem,
  selectedPages1Based: number[]
): Promise<ProcessedPdfResult> {
  if (selectedPages1Based.length === 0) {
    throw new Error('Select at least one page to extract.');
  }

  const srcDoc = await PDFDocument.load(item.bytes);
  const outDoc = await PDFDocument.create();
  const zeroBasedIndices = selectedPages1Based.map((p) => p - 1);
  const copiedPages = await outDoc.copyPages(srcDoc, zeroBasedIndices);

  for (const page of copiedPages) {
    outDoc.addPage(page);
  }

  const savedBytes = await outDoc.save();
  const baseName = item.name.replace(/\.pdf$/i, '');

  return {
    bytes: savedBytes,
    fileName: `${baseName}_extracted.pdf`,
    pageCount: outDoc.getPageCount(),
    size: savedBytes.byteLength,
  };
}

export async function rotatePdfFile(
  item: PdfFileItem,
  mode: 'all' | 'selected',
  selectedPages1Based: number[],
  angle: RotationAngle
): Promise<ProcessedPdfResult> {
  const targetPages =
    mode === 'all'
      ? Array.from({ length: item.pageCount }, (_, i) => i + 1)
      : selectedPages1Based;

  if (targetPages.length === 0) {
    throw new Error('Select at least one page to rotate.');
  }

  const doc = await PDFDocument.load(item.bytes);
  const targetSet = new Set(targetPages);
  const pages = doc.getPages();

  pages.forEach((page, index) => {
    const pageNumber = index + 1;
    if (targetSet.has(pageNumber)) {
      const currentAngle = page.getRotation().angle;
      const nextAngle = (currentAngle + angle) % 360;
      page.setRotation(degrees(nextAngle));
    }
  });

  const savedBytes = await doc.save();
  const baseName = item.name.replace(/\.pdf$/i, '');

  return {
    bytes: savedBytes,
    fileName: `${baseName}_rotated_${angle}.pdf`,
    pageCount: doc.getPageCount(),
    size: savedBytes.byteLength,
  };
}

export async function deletePagesFromPdf(
  item: PdfFileItem,
  pagesToDelete1Based: number[]
): Promise<ProcessedPdfResult> {
  if (pagesToDelete1Based.length === 0) {
    throw new Error('Select at least one page to delete.');
  }

  const deleteSet = new Set(pagesToDelete1Based);
  const remainingPages = Array.from({ length: item.pageCount }, (_, i) => i + 1).filter(
    (p) => !deleteSet.has(p)
  );

  if (remainingPages.length === 0) {
    throw new Error('You cannot delete all pages. At least one page must remain.');
  }

  const srcDoc = await PDFDocument.load(item.bytes);
  const outDoc = await PDFDocument.create();
  const copiedPages = await outDoc.copyPages(
    srcDoc,
    remainingPages.map((p) => p - 1)
  );

  for (const page of copiedPages) {
    outDoc.addPage(page);
  }

  const savedBytes = await outDoc.save();
  const baseName = item.name.replace(/\.pdf$/i, '');

  return {
    bytes: savedBytes,
    fileName: `${baseName}_deleted_pages.pdf`,
    pageCount: outDoc.getPageCount(),
    size: savedBytes.byteLength,
  };
}

export async function organizePdfPages(
  item: PdfFileItem,
  orderedPages1Based: number[]
): Promise<ProcessedPdfResult> {
  if (orderedPages1Based.length === 0) {
    throw new Error('At least one page is required to create the organized PDF.');
  }

  for (const p of orderedPages1Based) {
    if (p < 1 || p > item.pageCount) {
      throw new Error(`Invalid page number ${p} for document with ${item.pageCount} pages.`);
    }
  }

  const srcDoc = await PDFDocument.load(item.bytes);
  const outDoc = await PDFDocument.create();
  const copiedPages = await outDoc.copyPages(
    srcDoc,
    orderedPages1Based.map((p) => p - 1)
  );

  for (const page of copiedPages) {
    outDoc.addPage(page);
  }

  const savedBytes = await outDoc.save();
  const baseName = item.name.replace(/\.pdf$/i, '');

  return {
    bytes: savedBytes,
    fileName: `${baseName}_organized.pdf`,
    pageCount: outDoc.getPageCount(),
    size: savedBytes.byteLength,
  };
}

function hasJpegSignature(bytes: Uint8Array): boolean {
  return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}

export async function validateAndLoadJpg(file: File): Promise<JpgFileItem> {
  if (!file) {
    throw new Error('No image file was provided.');
  }

  const lowerName = file.name.toLowerCase();
  const isJpgExt = lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg');
  if (!isJpgExt && file.type !== 'image/jpeg') {
    throw new Error(`"${file.name}" is not a JPG/JPEG image. Please select .jpg or .jpeg files.`);
  }

  if (file.size === 0) {
    throw new Error(`"${file.name}" is empty (0 bytes) and cannot be processed.`);
  }

  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    throw new Error(`"${file.name}" exceeds the 50 MB image limit.`);
  }

  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  if (!hasJpegSignature(bytes)) {
    throw new Error(`"${file.name}" does not appear to be a valid JPEG image.`);
  }

  try {
    const testDoc = await PDFDocument.create();
    const embedded = await testDoc.embedJpg(bytes);
    const previewUrl =
      typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function'
        ? URL.createObjectURL(new Blob([bytes], { type: 'image/jpeg' }))
        : '';

    return {
      id: `${file.name}-${file.size}-${crypto.randomUUID()}`,
      file,
      name: file.name,
      size: file.size,
      width: embedded.width,
      height: embedded.height,
      bytes,
      previewUrl,
    };
  } catch {
    throw new Error(`"${file.name}" is corrupted or uses an unsupported JPEG encoding.`);
  }
}

export async function jpgsToPdf(
  items: JpgFileItem[],
  pageSize: JpgToPdfPageSize = 'fit'
): Promise<ProcessedPdfResult> {
  if (items.length === 0) {
    throw new Error('Upload at least one JPG image to create a PDF.');
  }

  const doc = await PDFDocument.create();

  for (const item of items) {
    const jpg = await doc.embedJpg(item.bytes);

    if (pageSize === 'fit') {
      const page = doc.addPage([jpg.width, jpg.height]);
      page.drawImage(jpg, {
        x: 0,
        y: 0,
        width: jpg.width,
        height: jpg.height,
      });
    } else {
      const baseShort = pageSize === 'a4' ? 595.28 : 612;
      const baseLong = pageSize === 'a4' ? 841.89 : 792;
      const isLandscape = jpg.width > jpg.height;
      const pageWidth = isLandscape ? baseLong : baseShort;
      const pageHeight = isLandscape ? baseShort : baseLong;

      const margin = 28;
      const availWidth = pageWidth - margin * 2;
      const availHeight = pageHeight - margin * 2;
      const scale = Math.min(availWidth / jpg.width, availHeight / jpg.height);
      const drawWidth = jpg.width * scale;
      const drawHeight = jpg.height * scale;

      const page = doc.addPage([pageWidth, pageHeight]);
      page.drawImage(jpg, {
        x: (pageWidth - drawWidth) / 2,
        y: (pageHeight - drawHeight) / 2,
        width: drawWidth,
        height: drawHeight,
      });
    }
  }

  const savedBytes = await doc.save();
  const baseName = items[0].name.replace(/\.(jpe?g)$/i, '');

  return {
    bytes: savedBytes,
    fileName: `${baseName}_images.pdf`,
    pageCount: doc.getPageCount(),
    size: savedBytes.byteLength,
  };
}

function getWatermarkRgb(color: WatermarkOptions['color']) {
  switch (color) {
    case 'blue':
      return rgb(0.145, 0.388, 0.922);
    case 'red':
      return rgb(0.863, 0.149, 0.149);
    default:
      return rgb(0.278, 0.333, 0.412);
  }
}

export async function addWatermarkToPdf(
  item: PdfFileItem,
  options: WatermarkOptions
): Promise<ProcessedPdfResult> {
  const text = options.text.trim();
  if (!text) {
    throw new Error('Enter watermark text before generating the PDF.');
  }

  const doc = await PDFDocument.load(item.bytes);
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  const fontSize = Math.max(12, Math.min(120, options.fontSize));
  const opacity = Math.max(0.05, Math.min(1, options.opacity));
  const angleDeg = Math.max(-90, Math.min(90, options.rotation));
  const rad = (angleDeg * Math.PI) / 180;
  const color = getWatermarkRgb(options.color);

  let textWidth: number;
  try {
    textWidth = font.widthOfTextAtSize(text, fontSize);
  } catch {
    throw new Error(
      'Watermark text contains unsupported special characters or emojis. Use standard text characters.'
    );
  }
  const textHeight = font.heightAtSize(fontSize);

  const drawCenteredAt = (
    page: ReturnType<PDFDocument['getPages']>[number],
    cx: number,
    cy: number
  ) => {
    const dx = (textWidth / 2) * Math.cos(rad) - (textHeight / 2) * Math.sin(rad);
    const dy = (textWidth / 2) * Math.sin(rad) + (textHeight / 2) * Math.cos(rad);
    page.drawText(text, {
      x: cx - dx,
      y: cy - dy,
      size: fontSize,
      font,
      color,
      opacity,
      rotate: degrees(angleDeg),
    });
  };

  for (const page of doc.getPages()) {
    const { width, height } = page.getSize();
    const margin = Math.max(32, fontSize * 0.8);

    if (options.position === 'center') {
      drawCenteredAt(page, width / 2, height / 2);
    } else if (options.position === 'tiled') {
      const cols = [0.22, 0.5, 0.78];
      const rows = [0.2, 0.5, 0.8];
      for (const rx of cols) {
        for (const ry of rows) {
          drawCenteredAt(page, width * rx, height * ry);
        }
      }
    } else if (options.position === 'top-left') {
      drawCenteredAt(page, margin + textWidth / 2, height - margin - textHeight / 2);
    } else if (options.position === 'top-right') {
      drawCenteredAt(page, width - margin - textWidth / 2, height - margin - textHeight / 2);
    } else if (options.position === 'bottom-left') {
      drawCenteredAt(page, margin + textWidth / 2, margin + textHeight / 2);
    } else if (options.position === 'bottom-right') {
      drawCenteredAt(page, width - margin - textWidth / 2, margin + textHeight / 2);
    }
  }

  const savedBytes = await doc.save();
  const baseName = item.name.replace(/\.pdf$/i, '');

  return {
    bytes: savedBytes,
    fileName: `${baseName}_watermarked.pdf`,
    pageCount: doc.getPageCount(),
    size: savedBytes.byteLength,
  };
}

export function formatPageNumberLabel(
  pageNumber: number,
  totalDisplay: number,
  format: PageNumberOptions['format']
): string {
  switch (format) {
    case 'page-n':
      return `Page ${pageNumber}`;
    case 'n-of-total':
      return `${pageNumber} / ${totalDisplay}`;
    case 'page-n-of-total':
      return `Page ${pageNumber} of ${totalDisplay}`;
    default:
      return `${pageNumber}`;
  }
}

export async function addPageNumbersToPdf(
  item: PdfFileItem,
  options: PageNumberOptions
): Promise<ProcessedPdfResult> {
  const startNumber = Math.max(1, Math.floor(options.startNumber || 1));
  const fontSize = Math.max(8, Math.min(32, options.fontSize || 12));

  const doc = await PDFDocument.load(item.bytes);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pages = doc.getPages();
  const totalDisplay = startNumber + pages.length - 1;
  const margin = 28;

  pages.forEach((page, index) => {
    const displayNum = startNumber + index;
    const label = formatPageNumberLabel(displayNum, totalDisplay, options.format);
    const labelWidth = font.widthOfTextAtSize(label, fontSize);
    const { width, height } = page.getSize();

    let x = (width - labelWidth) / 2;
    if (options.position.endsWith('left')) {
      x = margin;
    } else if (options.position.endsWith('right')) {
      x = Math.max(margin, width - margin - labelWidth);
    }

    const y = options.position.startsWith('top')
      ? Math.max(margin, height - margin - fontSize)
      : margin;

    page.drawText(label, {
      x,
      y,
      size: fontSize,
      font,
      color: rgb(0.15, 0.2, 0.28),
    });
  });

  const savedBytes = await doc.save();
  const baseName = item.name.replace(/\.pdf$/i, '');

  return {
    bytes: savedBytes,
    fileName: `${baseName}_numbered.pdf`,
    pageCount: doc.getPageCount(),
    size: savedBytes.byteLength,
  };
}

export function triggerBlobDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.rel = 'noopener';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export function triggerPdfDownload(bytes: Uint8Array, fileName: string): void {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy.buffer], { type: 'application/pdf' });
  triggerBlobDownload(blob, fileName);
}
