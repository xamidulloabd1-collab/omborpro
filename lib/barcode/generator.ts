import JsBarcode from 'jsbarcode';

export type BarcodeFormat =
  | 'CODE128' | 'CODE39' | 'EAN13' | 'EAN8' | 'UPC' | 'ITF14';

export function validateBarcode(value: string, format: BarcodeFormat): boolean {
  if (!value) return false;
  switch (format) {
    case 'EAN13':
      return /^\d{13}$/.test(value) && checkEan(value, 13);
    case 'EAN8':
      return /^\d{8}$/.test(value) && checkEan(value, 8);
    case 'UPC':
      return /^\d{12}$/.test(value) && checkEan(value, 12);
    case 'ITF14':
      return /^\d{14}$/.test(value) && checkEan(value, 14);
    case 'CODE39':
      return /^[0-9A-Z\-. $/+%]+$/.test(value);
    case 'CODE128':
      return value.length > 0;
    default:
      return false;
  }
}

function checkEan(value: string, len: number): boolean {
  const digits = value.slice(0, len - 1).split('').map(Number);
  const check = Number(value[len - 1]);
  const sum = digits
    .slice()
    .reverse()
    .reduce((s, d, i) => s + d * (i % 2 === 0 ? 3 : 1), 0);
  const calc = (10 - (sum % 10)) % 10;
  return calc === check;
}

/** Render a barcode into an SVG element */
export function renderBarcodeSvg(
  svg: SVGSVGElement,
  value: string,
  format: BarcodeFormat = 'CODE128',
  options: { width?: number; height?: number; displayValue?: boolean } = {}
): boolean {
  if (!validateBarcode(value, format)) return false;
  try {
    JsBarcode(svg, value, {
      format,
      width: options.width ?? 2,
      height: options.height ?? 60,
      displayValue: options.displayValue ?? true,
      background: '#FFFFFF',
      lineColor: '#000000',
      margin: 8,
    });
    return true;
  } catch {
    return false;
  }
}

/** Render barcode to a PNG data URL */
export function renderBarcodePng(
  value: string,
  format: BarcodeFormat = 'CODE128'
): string | null {
  if (typeof document === 'undefined') return null;
  if (!validateBarcode(value, format)) return null;

  const canvas = document.createElement('canvas');
  try {
    JsBarcode(canvas, value, { format, width: 2, height: 80, margin: 8 });
    return canvas.toDataURL('image/png');
  } catch {
    return null;
  }
}

/** Generate an internal EAN-13-like barcode with a valid check digit.
 *  NOTE: This is NOT a GS1-registered identifier. It is for internal use only.
 */
export function generateInternalEan13(seed: number): string {
  const base = String(seed).padStart(12, '0').slice(0, 12);
  const digits = base.split('').map(Number);
  const sum = digits
    .slice()
    .reverse()
    .reduce((s, d, i) => s + d * (i % 2 === 0 ? 3 : 1), 0);
  const check = (10 - (sum % 10)) % 10;
  return `${base}${check}`;
}
