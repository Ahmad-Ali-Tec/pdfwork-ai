
export type ToolId =
  | 'merge'
  | 'split'
  | 'rotate'
  | 'delete-pages'
  | 'extract-pages'
  | 'organize-pages'
  | 'pdf-to-jpg'
  | 'jpg-to-pdf'
  | 'watermark'
  | 'page-numbers'
  | 'compress'
  | 'sign'
  | 'ocr'
  | 'protect'
  | 'pdf-to-word'
  | 'word-to-pdf';

export type PageRoute = 'home' | 'about' | 'privacy' | 'contact';

export interface PdfFileItem {
  id: string;
  file: File;
  name: string;
  size: number;
  pageCount: number;
  bytes: Uint8Array;
}

export interface JpgFileItem {
  id: string;
  file: File;
  name: string;
  size: number;
  width: number;
  height: number;
  bytes: Uint8Array;
  previewUrl: string;
}

export interface RenderedJpgPage {
  pageNumber: number;
  fileName: string;
  width: number;
  height: number;
  size: number;
  blob: Blob;
  previewUrl: string;
}

export interface ProcessedPdfResult {
  bytes: Uint8Array;
  fileName: string;
  pageCount: number;
  size: number;
}

export type RotationAngle = 90 | 180 | 270;

export type WatermarkPosition =
  | 'center'
  | 'top-left'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-right'
  | 'tiled';

export type WatermarkColor = 'slate' | 'blue' | 'red';

export interface WatermarkOptions {
  text: string;
  fontSize: number;
  opacity: number;
  rotation: number;
  position: WatermarkPosition;
  color: WatermarkColor;
}

export type PageNumberPosition =
  | 'bottom-center'
  | 'bottom-left'
  | 'bottom-right'
  | 'top-center'
  | 'top-left'
  | 'top-right';

export type PageNumberFormat =
  | 'number'
  | 'page-n'
  | 'n-of-total'
  | 'page-n-of-total';

export interface PageNumberOptions {
  position: PageNumberPosition;
  startNumber: number;
  format: PageNumberFormat;
  fontSize: number;
}

export type JpgToPdfPageSize = 'fit' | 'a4' | 'letter';

export type CompressionLevel = 'low' | 'medium' | 'high';

export interface CompressionResult {
  bytes: Uint8Array;
  fileName: string;
  pageCount: number;
  originalSize: number;
  processedSize: number;
  reductionPercent: number;
  optimizedImagesCount: number;
  didReduce: boolean;
  usedRasterize: boolean;
}

export interface SignaturePlacement {
  pageNumber: number;
  /** Normalized horizontal offset from left edge (0 to 1) */
  xRatio: number;
  /** Normalized vertical offset from top edge (0 to 1) */
  yRatio: number;
  /** Normalized width relative to page width (0.08 to 0.7) */
  widthRatio: number;
}

export type OcrLanguage = 'eng' | 'urd' | 'ara';

export interface OcrPageWordBox {
  text: string;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface OcrPageResult {
  pageNumber: number;
  text: string;
  canvasWidth: number;
  canvasHeight: number;
  words: OcrPageWordBox[];
}

export interface ProtectPdfPermissions {
  allowPrinting: boolean;
  allowCopying: boolean;
  allowModifying: boolean;
}
