# PDFWork AI

**Smart Documents. Smarter Work.**

PDFWork AI is a browser-native PDF tools platform built with React, TypeScript, Tailwind CSS, `pdf-lib`, and `pdfjs-dist` (PDF.js). All document operations run locally in your browser with zero server uploads and no account required.

## Available PDF Tools

1. **Merge PDF** — Combine multiple PDFs in custom drag-and-drop order.
2. **Split PDF** — Inspect page counts, select ranges or thumbnails, and split into a new PDF.
3. **Rotate PDF** — Rotate all or selected pages by `90°`, `180°`, or `270°` with live previews.
4. **Delete PDF Pages** — Select multiple page thumbnails or ranges to remove from a document.
5. **Extract PDF Pages** — Select specific thumbnails or enter page ranges to export.
6. **Organize PDF Pages** — Drag and drop page thumbnails (or use mobile move arrows) to reorder pages.
7. **PDF to JPG** — Render every page as a JPG with quality/resolution options and individual or ZIP download.
8. **JPG to PDF** — Upload multiple `.jpg`/`.jpeg` images, reorder them, pick a page size, and create one PDF.
9. **Add Text Watermark** — Customize watermark text, font size, opacity, rotation, color, and position with live preview.
10. **Add Page Numbers** — Choose position, starting number, font size, and numbering format with live preview.
11. **Compress PDF** — Low, medium, and high JPEG XObject optimization plus optional page rasterization with honest size comparison.
12. **Sign PDF** — Draw signatures via mouse/touch or upload PNG/JPG images, drag/resize over page previews, and export visually signed PDFs.
13. **OCR PDF** — Browser-side Tesseract.js text recognition for English (with searchable PDF export), Urdu, and Arabic.
14. **Protect PDF** — Real client-side RC4 128-bit password encryption and permission flags via `@pdfsmaller/pdf-encrypt-lite`.
15. **PDF to Word** — Convert selectable-text PDFs into editable `.docx` documents preserving headings, emphasis, paragraphs, and page breaks.

## Upcoming Modules (Coming Soon)

- **Word to PDF** (Coming Soon — requires dedicated DOCX layout engine)
- **AI Document Assistant** (Coming Soon)
- **WorkMate** (Coming Soon)
- **Document Creator** (Coming Soon)

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite
- **Styling:** Tailwind CSS v4
- **PDF Manipulation & Encryption:** `pdf-lib`, `@pdfsmaller/pdf-encrypt-lite`
- **PDF Preview & Rasterization:** `pdfjs-dist` (PDF.js)
- **Browser OCR:** `tesseract.js`
- **DOCX Export:** `docx`
- **ZIP Packaging:** `jszip`
- **Icons:** `lucide-react`

## Running Locally

### Prerequisites

- Node.js 20+ and npm

### Install Dependencies

```bash
npm install
```

### Start the Development Server

```bash
npm run dev
```

The application runs on `http://localhost:3000`.

### Type-Check and Production Build

```bash
npm run lint
npm run build
```

## Privacy & Security Architecture

- PDF files are validated locally (`.pdf` extension/MIME, `%PDF-` signature check, encryption detection, and corruption checks).
- All processing happens client-side in browser memory—files are never uploaded to a server.
- Includes dedicated **About** and **Privacy Policy** pages accessible from the navigation and footer.
