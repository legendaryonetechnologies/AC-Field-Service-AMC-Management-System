import { BRAND } from '@/config/brand';
import { sanitizeCsvCell } from './format';

export interface ExportColumn<T> {
  header: string;
  key: keyof T | ((row: T) => string | number);
}

function getValue<T>(row: T, key: ExportColumn<T>['key']): string | number {
  if (typeof key === 'function') return key(row);
  const v = row[key];
  if (v === null || v === undefined) return '';
  if (typeof v === 'number') return v;
  return String(v);
}

export function exportToCsv<T>(filename: string, columns: ExportColumn<T>[], rows: T[]) {
  const headerLine = columns.map((c) => sanitizeCsvCell(c.header)).join(',');
  const dataLines = rows.map((row) =>
    columns.map((c) => sanitizeCsvCell(getValue(row, c.key))).join(',')
  );
  const content = [headerLine, ...dataLines].join('\r\n');
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, filename.endsWith('.csv') ? filename : `${filename}.csv`);
}

export async function exportToExcel<T>(
  filename: string,
  sheetName: string,
  columns: ExportColumn<T>[],
  rows: T[]
) {
  const ExcelJS = (await import('exceljs')).default;
  const workbook = new ExcelJS.Workbook();
  workbook.creator = `${BRAND.shortName} — ${BRAND.company}`;
  workbook.created = new Date();
  const sheet = workbook.addWorksheet(sheetName.slice(0, 31));

  sheet.addRow([`${BRAND.fullName} — ${sheetName}`]);
  sheet.addRow([`${BRAND.demoBanner}`]);
  sheet.addRow([`Generated: ${new Date().toLocaleString('en-IN')}`]);
  sheet.addRow([]);

  const headerRow = sheet.addRow(columns.map((c) => c.header));
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF142B40' } };

  for (const row of rows) {
    const values = columns.map((c) => {
      const val = getValue(row, c.key);
      if (typeof val === 'string' && /^[=+\-@\t\r]/.test(val)) {
        return `'${val}`;
      }
      return val;
    });
    sheet.addRow(values);
  }

  sheet.columns.forEach((col, i) => {
    col.width = Math.max(14, Math.min(36, (columns[i]?.header?.length || 12) + 6));
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  triggerDownload(blob, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`);
}

export async function exportToPdf<T>(
  filename: string,
  title: string,
  columns: ExportColumn<T>[],
  rows: T[],
  subtitle?: string
) {
  const { default: jsPDF } = await import('jspdf');
  const autoTable = (await import('jspdf-autotable')).default;
  const doc = new jsPDF({ orientation: columns.length > 6 ? 'landscape' : 'portrait', unit: 'pt', format: 'a4' });

  doc.setFillColor(20, 43, 64);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 64, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(15);
  doc.setFont('helvetica', 'bold');
  doc.text(BRAND.shortName, 40, 28);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`${BRAND.fullName} • Powered by ${BRAND.company}`, 40, 44);

  doc.setTextColor(29, 50, 69);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text(title, 40, 90);
  if (subtitle) {
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(83, 107, 125);
    doc.text(subtitle, 40, 106);
  }

  autoTable(doc, {
    startY: subtitle ? 120 : 106,
    head: [columns.map((c) => c.header)],
    body: rows.map((row) => columns.map((c) => String(getValue(row, c.key)))),
    styles: { fontSize: 7.5, cellPadding: 4, textColor: [29, 50, 69] },
    headStyles: { fillColor: [8, 127, 156], textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [242, 247, 250] },
    margin: { left: 40, right: 40, bottom: 40 },
  });

  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(7.5);
    doc.setTextColor(108, 132, 149);
    doc.text(
      `DEMONSTRATION DATA — ${BRAND.shortName} • Page ${i} of ${pageCount}`,
      40,
      doc.internal.pageSize.getHeight() - 20
    );
  }

  doc.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
