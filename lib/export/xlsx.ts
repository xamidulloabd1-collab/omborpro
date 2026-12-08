import ExcelJS from 'exceljs';

export interface SheetSpec {
  name: string;
  headers: string[];
  rows: (string | number | null)[][];
  columnWidths?: number[];
}

export async function exportXlsx(
  filename: string,
  sheets: SheetSpec[]
): Promise<void> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'OmborPro';
  wb.created = new Date();

  for (const spec of sheets) {
    const ws = wb.addWorksheet(spec.name);
    ws.addRow(spec.headers);
    ws.getRow(1).font = { bold: true };
    ws.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE0E7FF' },
    };

    for (const r of spec.rows) {
      ws.addRow(
        r.map((v) => {
          // Prevent formula injection: force strings that start with formula chars
          if (typeof v === 'string' && /^[=+\-@]/.test(v)) return `'${v}`;
          return v;
        })
      );
    }

    if (spec.columnWidths) {
      spec.columnWidths.forEach((w, i) => {
        ws.getColumn(i + 1).width = w;
      });
    }

    ws.views = [{ state: 'frozen', ySplit: 1 }];
    ws.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: 1, column: spec.headers.length },
    };
  }

  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
