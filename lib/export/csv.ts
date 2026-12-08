/** Safe CSV cell: prevent formula injection */
function safeCell(v: unknown): string {
  if (v === null || v === undefined) return '';
  let s = String(v);
  if (/^[=+\-@]/.test(s)) s = `'${s}`;
  if (s.includes('"') || s.includes(',') || s.includes('\n')) {
    s = `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function exportCsv(
  filename: string,
  headers: string[],
  rows: unknown[][],
  withBom = true
): void {
  const body = [
    headers.map(safeCell).join(','),
    ...rows.map((r) => r.map(safeCell).join(',')),
  ].join('\n');

  const blob = new Blob([withBom ? '\uFEFF' + body : body], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
