'use client';

import { useEffect, useRef, useState } from 'react';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { db } from '@/lib/storage/db';
import type { Product } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  renderBarcodeSvg,
  renderBarcodePng,
  validateBarcode,
  type BarcodeFormat,
} from '@/lib/barcode/generator';
import { toast } from 'sonner';

const FORMATS: BarcodeFormat[] = ['CODE128', 'CODE39', 'EAN13', 'EAN8', 'UPC', 'ITF14'];

export default function BarcodeStudioPage() {
  const { activeWorkspaceId } = useWorkspaceStore();
  const svgRef = useRef<SVGSVGElement>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [value, setValue] = useState('');
  const [format, setFormat] = useState<BarcodeFormat>('CODE128');
  const [valid, setValid] = useState(false);

  useEffect(() => {
    if (!activeWorkspaceId) return;
    db.products.where('workspaceId').equals(activeWorkspaceId).toArray().then(setProducts);
  }, [activeWorkspaceId]);

  useEffect(() => {
    setValid(validateBarcode(value, format));
    if (svgRef.current && value) {
      renderBarcodeSvg(svgRef.current, value, format);
    }
  }, [value, format]);

  function downloadPng() {
    const dataUrl = renderBarcodePng(value, format);
    if (!dataUrl) return toast.error("Barcode yaroqsiz");
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `barcode-${value}.png`;
    a.click();
  }

  function downloadSvg() {
    if (!svgRef.current) return;
    const xml = new XMLSerializer().serializeToString(svgRef.current);
    const blob = new Blob([xml], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `barcode-${value}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <h1 className="text-2xl font-semibold mb-6">Barcode Studio</h1>

      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle>Yaratish</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div>
              <label className="text-sm">Mahsulotdan tanlash</label>
              <select
                className="w-full h-10 rounded-md border border-border bg-transparent px-3"
                onChange={(e) => {
                  const p = products.find((x) => x.id === e.target.value);
                  if (p) setValue(p.barcode ?? p.sku);
                }}
              >
                <option value="">—</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-sm">Qiymat</label>
              <Input value={value} onChange={(e) => setValue(e.target.value)} />
              {value && !valid && (
                <p className="text-xs text-danger mt-1">Bu format uchun yaroqsiz</p>
              )}
            </div>
            <div>
              <label className="text-sm">Format</label>
              <select
                className="w-full h-10 rounded-md border border-border bg-transparent px-3"
                value={format}
                onChange={(e) => setFormat(e.target.value as BarcodeFormat)}
              >
                {FORMATS.map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>
            <div className="flex gap-2">
              <Button onClick={downloadPng} disabled={!valid}>PNG yuklab olish</Button>
              <Button onClick={downloadSvg} variant="outline" disabled={!valid}>SVG yuklab olish</Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Ko'rinish</CardTitle></CardHeader>
          <CardContent className="flex items-center justify-center min-h-[200px] bg-white rounded">
            <svg ref={svgRef} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
