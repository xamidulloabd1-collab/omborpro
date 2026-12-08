import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

export function exportPdf(
  filename: string,
  title: string,
  headers: string[],
  rows: (string | number)[][],
  opts: { subtitle?: string } = {}
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  doc.setFontSize(16);
  doc.text(title, 14, 20);
  doc.setFontSize(10);
  if (opts.subtitle) doc.text(opts.subtitle, 14, 27);
  doc.text(`Sana: ${new Date().toLocaleString()}`, 14, opts.subtitle ? 33 : 27);

  autoTable(doc, {
    startY: opts.subtitle ? 38 : 32,
    head: [headers],
    body: rows,
    styles: { fontSize: 8 },
    headStyles: { fillColor: [79, 70, 229] },
    didDrawPage: (data) => {
      const pageSize = doc.internal.pageSize;
      const pageHeight = pageSize.getHeight();
      const pageWidth = pageSize.getWidth();
      const str = `Sahifa ${data.pageNumber}`;
      doc.setFontSize(8);
      doc.text(str, pageWidth - 20, pageHeight - 10);
    },
  });

  doc.save(filename);
}
