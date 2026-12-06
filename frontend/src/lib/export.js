import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { PDFDocument } from 'pdf-lib';

async function renderCanvas(element) {
  return html2canvas(element, { scale: 2, useCORS: true, backgroundColor: '#ffffff' });
}

function pdfFromCanvas(canvas) {
  const img = canvas.toDataURL('image/jpeg', 0.95);
  const pdf = new jsPDF('p', 'mm', 'a4');
  pdf.addImage(img, 'JPEG', 0, 0, 210, 297);
  return pdf;
}

export async function downloadCoverPDF(element, filename) {
  const canvas = await renderCanvas(element);
  pdfFromCanvas(canvas).save(filename);
}

export async function downloadCoverJPG(element, filename) {
  const canvas = await renderCanvas(element);
  const a = document.createElement('a');
  a.href = canvas.toDataURL('image/jpeg', 0.95);
  a.download = filename;
  a.click();
}

// Cover page + the student's own assignment PDF, merged into one file.
export async function downloadMergedPDF(element, filename, assignmentFile) {
  if (!assignmentFile) throw new Error('Please choose your assignment PDF first');
  if (assignmentFile.size > 20 * 1024 * 1024) throw new Error('Assignment PDF must be 20 MB or smaller');

  const canvas = await renderCanvas(element);
  const coverPdf = pdfFromCanvas(canvas);
  const coverBytes = coverPdf.output('arraybuffer');

  const merged = await PDFDocument.create();
  const coverDoc = await PDFDocument.load(coverBytes, { ignoreEncryption: true });
  const [coverPage] = await merged.copyPages(coverDoc, [0]);
  merged.addPage(coverPage);

  const assignmentBytes = await assignmentFile.arrayBuffer();
  let assignmentDoc;
  try {
    // ignoreEncryption matters: PDFs exported by scanner apps (CamScanner
    // and friends) are often flagged as encrypted even with no password,
    // and pdf-lib refuses to open those by default — the merge then just
    // "does not work" for exactly the files students attach most.
    assignmentDoc = await PDFDocument.load(assignmentBytes, { ignoreEncryption: true });
  } catch {
    throw new Error(
      'Could not read this assignment PDF — the file may be damaged or protected. ' +
        'Please open it, print/export it as a new PDF, and attach that copy instead.'
    );
  }
  if (assignmentDoc.getPageCount() === 0) throw new Error('This assignment PDF has no pages');
  const pages = await merged.copyPages(assignmentDoc, assignmentDoc.getPageIndices());
  pages.forEach((p) => merged.addPage(p));

  const out = await merged.save();
  const blob = new Blob([out], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Revoking the URL immediately can silently cancel the download in Safari,
  // so release it a few seconds later instead.
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
