import type { PageRoute, ToolId } from '../types/pdf';

export const SITE = 'https://pdfwork-ai.vercel.app';

export interface Route {
  path: string;
  page: PageRoute | 'notfound';
  tool: ToolId | null;
  name: string;
  title: string;
  description: string;
  h1: string;
  intro: string;
  steps: string[];
  faqs: [string, string][];
  related: ToolId[];
  noindex?: boolean;
}

const tool = (
  id: ToolId, slug: string, name: string, description: string, intro: string,
  steps: string, faqs: [string, string][], related: ToolId[], title = `${name} Online Free`,
): Route => ({
  path: `/tools/${slug}`, page: 'home', tool: id, name, title: `${title} | PDFWork AI`,
  description, h1: name, intro, steps: steps.split('|'), faqs, related,
});

export const TOOLS: Route[] = [
  tool('merge', 'merge-pdf', 'Merge PDF',
    'Combine several PDF files into one document. Arrange the file order, merge in your browser and download the result.',
    'Join reports, invoices or scanned pages into a single PDF, in exactly the order you choose.',
    'Add two or more PDF files.|Drag the rows or use the arrow buttons to set the order.|Merge the files and download the combined PDF.',
    [['Can I change the order before merging?', 'Yes. Drag a file row or use its arrow buttons. The final PDF follows the order of the list.'], ['Are my files uploaded?', 'No. Merging happens in your browser, so the documents stay on your device.']],
    ['split', 'organize-pages', 'compress']),
  tool('split', 'split-pdf', 'Split PDF',
    'Split a PDF by selecting pages or page ranges and save them as a new file, directly in your browser.',
    'Break a long document into the part you need, such as one chapter or a few pages of a statement.',
    'Add the PDF you want to split.|Click page previews or enter page ranges.|Create the new PDF and download it.',
    [['Does splitting change my original file?', 'No. A new file is created and the original stays as it was.'], ['What if my PDF is very long?', 'Previews show the first 48 pages. Pages beyond that can still be selected by number.']],
    ['extract-pages', 'delete-pages', 'merge']),
  tool('rotate', 'rotate-pdf', 'Rotate PDF',
    'Rotate sideways or upside-down PDF pages clockwise by 90, 180 or 270 degrees and download the corrected file.',
    'Fix scans and phone captures that open sideways or upside down.',
    'Add your PDF.|Pick the pages and a clockwise rotation angle.|Apply the rotation and download the PDF.',
    [['Which angles are available?', '90, 180 and 270 degrees clockwise.'], ['Is the rotation saved in the file?', 'Yes. The downloaded PDF keeps the new page orientation.']],
    ['organize-pages', 'merge', 'delete-pages']),
  tool('delete-pages', 'delete-pdf-pages', 'Delete PDF Pages',
    'Remove unwanted pages from a PDF. Mark pages visually or by range, then download the cleaned document.',
    'Drop blank scans, cover sheets or pages you do not want to share.',
    'Add your PDF.|Click pages to mark them, or type page ranges.|Delete the marked pages and download the new PDF.',
    [['Can I unmark a page?', 'Yes. Click it again before creating the new file.'], ['Is the original modified?', 'No. You download a new copy without the marked pages.']],
    ['extract-pages', 'organize-pages', 'split']),
  tool('extract-pages', 'extract-pdf-pages', 'Extract PDF Pages',
    'Pull selected pages out of a PDF into a new document by clicking previews or entering page ranges.',
    'Keep only the pages that matter and save them as their own PDF.',
    'Add your PDF.|Click the pages to include, or enter ranges.|Extract and download the new PDF.',
    [['How is this different from deleting pages?', 'Here you choose what to keep. Delete PDF Pages has you choose what to remove.'], ['Are files sent to a server?', 'No. Extraction runs in your browser.']],
    ['split', 'delete-pages', 'merge']),
  tool('organize-pages', 'organize-pdf', 'Organize PDF',
    'Reorder PDF pages by dragging their previews, then download the rearranged document.',
    'Put scanned or merged pages into the right sequence by looking at them.',
    'Add your PDF.|Drag page cards into order, or use the arrow buttons on a phone.|Save and download the rearranged PDF.',
    [['Does it work on mobile?', 'Yes. Arrow buttons move pages where dragging is awkward.'], ['Can I combine files here?', 'Use Merge PDF first, then reorder the pages of the merged file.']],
    ['merge', 'rotate', 'delete-pages']),
  tool('pdf-to-jpg', 'pdf-to-jpg', 'PDF to JPG',
    'Convert PDF pages to JPG images with a choice of quality and resolution, processed in your browser.',
    'Turn pages into images for slides, websites or chat apps.',
    'Add your PDF.|Choose the JPG quality and resolution.|Convert, then download the images.',
    [['Which settings give the sharpest image?', 'Maximum quality with the High-Res (2x) scale. Files will be larger.'], ['Is each page a separate image?', 'Yes. Every converted page becomes its own JPG.']],
    ['jpg-to-pdf', 'pdf-to-word', 'extract-pages']),
  tool('jpg-to-pdf', 'jpg-to-pdf', 'JPG to PDF',
    'Turn one or more JPG images into a single PDF. Set the image order and choose A4, US Letter or fit-to-image pages.',
    'Collect photos of receipts, notes or documents into one tidy PDF.',
    'Add your JPG or JPEG images.|Arrange their order and choose a page size.|Create and download the PDF.',
    [['Can I use PNG images?', 'This tool accepts JPG and JPEG files only.'], ['Which page sizes are there?', 'Fit to Image, A4 and US Letter.']],
    ['pdf-to-jpg', 'merge', 'compress']),
  tool('watermark', 'watermark-pdf', 'Watermark PDF',
    'Add a text watermark to a PDF. Set position, colour, opacity and rotation, including a tiled pattern.',
    'Label drafts and confidential copies before you send them.',
    'Add your PDF.|Type the watermark text and adjust its appearance.|Apply it and download the watermarked PDF.',
    [['Can the watermark repeat across the page?', 'Yes. Choose the Tiled Grid position.'], ['Can I add an image watermark?', 'No. The tool currently adds text watermarks.']],
    ['page-numbers', 'protect', 'sign']),
  tool('page-numbers', 'add-page-numbers-to-pdf', 'Add Page Numbers to PDF',
    'Number the pages of a PDF. Choose position, format, font size and starting number, then download.',
    'Make long documents easy to cite and print in order.',
    'Add your PDF.|Choose the position, number format and starting number.|Apply the numbering and download the PDF.',
    [['Can numbering start at a number other than 1?', 'Yes. Set any starting number.'], ['Where can the numbers go?', 'Top or bottom of the page: left, centre or right.']],
    ['watermark', 'organize-pages', 'merge'], 'Add Page Numbers to PDF'),
  tool('compress', 'compress-pdf', 'Compress PDF',
    'Reduce PDF file size by optimising embedded images, with an optional stronger mode for scanned documents.',
    'Shrink large files so they are easier to email or upload.',
    'Add your PDF.|Choose a compression level.|Compress, check the new size and download.',
    [['Will every PDF get smaller?', 'No. Files that are already optimised or mostly text may not shrink, and the tool tells you.'], ['Can I keep text selectable?', 'Yes. Leave the full-page rasterise option unchecked.']],
    ['merge', 'split', 'pdf-to-jpg']),
  tool('sign', 'sign-pdf', 'Sign PDF',
    'Place a drawn or uploaded signature image on a PDF page, position it and download the signed copy.',
    'Add your handwritten-style signature to a form or agreement without printing it.',
    'Add your PDF.|Draw your signature or upload a PNG or JPG.|Drag it into place and download the PDF.',
    [['Is this a certificate-based digital signature?', 'No. It adds a visual signature image, not a cryptographic X.509 signature.'], ['Can I sign on a phone?', 'Yes. You can draw with your finger.']],
    ['protect', 'watermark', 'merge']),
  tool('ocr', 'ocr-pdf', 'OCR PDF',
    'Recognise text in scanned PDFs in your browser. Extract English, Urdu or Arabic text.',
    'Turn a scanned page into text you can copy. English scans can also become a searchable PDF.',
    'Add a scanned PDF.|Choose English, Urdu or Arabic.|Run OCR and download the text or searchable PDF.',
    [['Which outputs does each language support?', 'English gives text and a searchable PDF. Urdu and Arabic give a right-to-left preview and TXT download.'], ['Why is the first run slower?', 'The language data is downloaded the first time you use it.']],
    ['pdf-to-word', 'compress', 'rotate']),
  tool('protect', 'protect-pdf', 'Protect PDF',
    'Add a password and printing, copying and editing permissions to a PDF, encrypted in your browser.',
    'Require a password before a document can be opened.',
    'Add your PDF.|Enter a password and choose permissions.|Encrypt and download the protected PDF.',
    [['What encryption is used?', 'RC4 128-bit, a widely compatible but dated standard. Use a stronger tool for highly sensitive files.'], ['Can a forgotten password be recovered?', 'No. The password is not stored, so keep a safe copy of it.']],
    ['sign', 'watermark', 'compress']),
  tool('pdf-to-word', 'pdf-to-word', 'PDF to Word',
    'Convert a text-based PDF into an editable DOCX file in your browser, keeping headings and paragraphs.',
    'Get editable text from reports, essays and contracts that contain selectable text.',
    'Add your PDF.|Start the conversion.|Download the DOCX and review it in your word processor.',
    [['Will the layout be identical?', 'Not always. Complex tables and designs can shift, so check the result.'], ['Does it work with scans?', 'Scans have no selectable text. Run OCR PDF for those.']],
    ['ocr', 'word-to-pdf', 'pdf-to-jpg']),
  { ...tool('word-to-pdf', 'word-to-pdf', 'Word to PDF',
    'Word to PDF conversion is coming soon to PDFWork AI.',
    'This tool is not available yet. It is listed here so you know its status.',
    '', [], ['pdf-to-word', 'jpg-to-pdf', 'merge'], 'Word to PDF (Coming Soon)'), steps: [], noindex: true },
];

const page = (path: string, p: Route['page'], name: string, title: string, description: string, noindex = false): Route => ({
  path, page: p, tool: null, name, title, description, h1: name, intro: description, steps: [], faqs: [], related: [], noindex,
});

export const HOME = page('/', 'home', 'Free Online PDF Tools', 'Free Online PDF Tools | PDFWork AI',
  'Use free online PDF tools with PDFWork AI. Compress, merge, split, rotate, sign, protect, convert and edit PDF files securely in your browser.');
export const NOT_FOUND = page('/404', 'notfound', 'Page not found', 'Page Not Found | PDFWork AI', 'This page does not exist.', true);
export const PAGES: Route[] = [
  HOME,
  page('/about', 'about', 'About PDFWork AI', 'About PDFWork AI', 'What PDFWork AI is, which PDF tasks it handles and how it works.'),
  page('/privacy', 'privacy', 'Privacy Policy', 'Privacy Policy | PDFWork AI', 'How PDFWork AI handles your documents, account details and browser storage.'),
  page('/contact', 'contact', 'Contact Us', 'Contact Us | PDFWork AI', 'Get in touch with PDFWork AI for questions, feedback or problems with a tool.'),
];
export const ALL = [...PAGES, ...TOOLS];

export const toolRoute = (id: ToolId) => TOOLS.find((t) => t.tool === id)!;
export const pagePath = (p: PageRoute) => PAGES.find((r) => r.page === p)!.path;
export const matchRoute = (pathname: string) =>
  ALL.find((r) => r.path === (pathname.replace(/\/+$/, '') || '/')) ?? NOT_FOUND;
