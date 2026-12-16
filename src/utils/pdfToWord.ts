import { Document, HeadingLevel, Packer, PageBreak, Paragraph, TextRun } from 'docx';
import type { PdfFileItem } from '../types/pdf';
import { loadPdfJsDocument } from './pdfPreview';

interface PositionedTextSpan {
  text: string;
  x: number;
  y: number;
  fontSize: number;
  bold: boolean;
  italic: boolean;
}

interface ReconstructedLine {
  y: number;
  fontSize: number;
  text: string;
  bold: boolean;
  italic: boolean;
}

export interface PdfToWordResult {
  blob: Blob;
  fileName: string;
  pageCount: number;
  paragraphCount: number;
  extractedCharacters: number;
}

function median(values: number[]): number {
  if (values.length === 0) return 11;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export async function convertPdfToDocx(
  item: PdfFileItem,
  onProgress?: (current: number, total: number) => void
): Promise<PdfToWordResult> {
  const docProxy = await loadPdfJsDocument(item.bytes);
  const totalPages = docProxy.numPages;

  try {
    const pageLinesList: ReconstructedLine[][] = [];
    const allFontSizes: number[] = [];
    let totalCharacters = 0;

    for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
      onProgress?.(pageNum, totalPages);
      const page = await docProxy.getPage(pageNum);
      const textContent = await page.getTextContent();
      const styles = (textContent.styles ?? {}) as Record<
        string,
        { fontFamily?: string }
      >;

      const spans: PositionedTextSpan[] = [];
      for (const rawItem of textContent.items) {
        if (!('str' in rawItem)) continue;
        const str = rawItem.str;
        if (!str || !str.trim()) continue;

        const transform = rawItem.transform;
        const x = transform[4] ?? 0;
        const y = transform[5] ?? 0;
        const fontSize = Math.max(
          6,
          Math.round(Math.hypot(transform[0] ?? 0, transform[1] ?? 0) || Math.abs(transform[3] ?? 11))
        );
        const fontFamily = (styles[rawItem.fontName]?.fontFamily ?? '').toLowerCase();
        const fontNameLower = (rawItem.fontName ?? '').toLowerCase();

        spans.push({
          text: str,
          x,
          y,
          fontSize,
          bold: fontFamily.includes('bold') || fontNameLower.includes('bold'),
          italic:
            fontFamily.includes('italic') ||
            fontFamily.includes('oblique') ||
            fontNameLower.includes('italic'),
        });
        allFontSizes.push(fontSize);
        totalCharacters += str.trim().length;
      }

      // Group spans into visual lines by Y coordinate descending (top of page -> bottom)
      spans.sort((a, b) => {
        if (Math.abs(b.y - a.y) > 3.5) return b.y - a.y;
        return a.x - b.x;
      });

      const lines: ReconstructedLine[] = [];
      let currentGroup: PositionedTextSpan[] = [];

      for (const span of spans) {
        if (
          currentGroup.length === 0 ||
          Math.abs(currentGroup[0].y - span.y) <= Math.max(3.5, currentGroup[0].fontSize * 0.35)
        ) {
          currentGroup.push(span);
        } else {
          currentGroup.sort((a, b) => a.x - b.x);
          lines.push({
            y: currentGroup[0].y,
            fontSize: median(currentGroup.map((s) => s.fontSize)),
            text: currentGroup.map((s) => s.text).join(' ').replace(/\s+/g, ' ').trim(),
            bold: currentGroup.every((s) => s.bold),
            italic: currentGroup.every((s) => s.italic),
          });
          currentGroup = [span];
        }
      }

      if (currentGroup.length > 0) {
        currentGroup.sort((a, b) => a.x - b.x);
        lines.push({
          y: currentGroup[0].y,
          fontSize: median(currentGroup.map((s) => s.fontSize)),
          text: currentGroup.map((s) => s.text).join(' ').replace(/\s+/g, ' ').trim(),
          bold: currentGroup.every((s) => s.bold),
          italic: currentGroup.every((s) => s.italic),
        });
      }

      pageLinesList.push(lines);
    }

    if (totalCharacters < 3) {
      throw new Error(
        'No selectable text was found in this PDF. It appears to be a scanned or image-only document—run OCR PDF first to extract text.'
      );
    }

    const bodyFontSize = median(allFontSizes);
    const paragraphs: Paragraph[] = [];

    pageLinesList.forEach((lines, pageIndex) => {
      let bufferText = '';
      let bufferFontSize = bodyFontSize;
      let bufferBold = false;
      let bufferItalic = false;
      let prevLineY: number | null = null;

      const flushBuffer = () => {
        const clean = bufferText.trim();
        if (!clean) return;

        const isH1 = bufferFontSize >= bodyFontSize * 1.45 && clean.length < 140;
        const isH2 = !isH1 && bufferFontSize >= bodyFontSize * 1.2 && clean.length < 160;
        const sizeHalfPoints = Math.max(18, Math.min(56, Math.round(bufferFontSize * 2)));

        paragraphs.push(
          new Paragraph({
            heading: isH1
              ? HeadingLevel.HEADING_1
              : isH2
              ? HeadingLevel.HEADING_2
              : undefined,
            spacing: { after: 160 },
            children: [
              new TextRun({
                text: clean,
                bold: bufferBold || isH1 || isH2,
                italics: bufferItalic,
                size: isH1 || isH2 ? undefined : sizeHalfPoints,
              }),
            ],
          })
        );
        bufferText = '';
      };

      for (const line of lines) {
        const isHeadingLine = line.fontSize >= bodyFontSize * 1.2 && line.text.length < 160;
        const largeVerticalGap =
          prevLineY !== null && prevLineY - line.y > line.fontSize * 1.65;

        if (isHeadingLine || largeVerticalGap || (bufferText && bufferBold !== line.bold)) {
          flushBuffer();
        }

        if (!bufferText) {
          bufferText = line.text;
          bufferFontSize = line.fontSize;
          bufferBold = line.bold;
          bufferItalic = line.italic;
        } else {
          bufferText += ` ${line.text}`;
        }

        if (isHeadingLine) {
          flushBuffer();
        }

        prevLineY = line.y;
      }

      flushBuffer();

      if (pageIndex < pageLinesList.length - 1) {
        paragraphs.push(new Paragraph({ children: [new PageBreak()] }));
      }
    });

    const wordDoc = new Document({
      sections: [
        {
          properties: {},
          children: paragraphs,
        },
      ],
    });

    const blob = await Packer.toBlob(wordDoc);
    const baseName = item.name.replace(/\.pdf$/i, '');

    return {
      blob,
      fileName: `${baseName}.docx`,
      pageCount: totalPages,
      paragraphCount: paragraphs.length,
      extractedCharacters: totalCharacters,
    };
  } finally {
    void docProxy.loadingTask.destroy();
  }
}
