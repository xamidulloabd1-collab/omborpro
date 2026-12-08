'use client';

import { useEffect, useRef, useState } from 'react';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { db } from '@/lib/storage/db';
import type { Product } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';

export default function ScannerPage() {
  const { activeWorkspaceId } = useWorkspaceStore();
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [scanning, setScanning] = useState(false);
  const [manual, setManual] = useState('');
  const [lastScan, setLastScan] = useState<string | null>(null);
  const [matched, setMatched] = useState<Product | null>(null);
  const [error, setError] = useState<string | null>(null);
  const detectorRef = useRef<any>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      stop();
    };
  }, []);

  async function start() {
    setError(null);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError("Brauzer kamera qo'llab-quvvatlamaydi");
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setScanning(true);

      // Use BarcodeDetector if available
      const BD = (window as any).BarcodeDetector;
      if (BD) {
        detectorRef.current = new BD();
        tick();
      } else {
        // Fallback: user must enter manually or use @zxing (heavy). We just show a message.
        setError(
          "Brauzer BarcodeDetector API'ni qo'llab-quvvatlamaydi. Iltimos qo'lda kiriting yoki Chrome/Edge'da sinab ko'ring."
        );
      }
    } catch (e: any) {
      setError(e.message ?? 'Kamera ochilmadi');
    }
  }

  async function tick() {
    if (!scanning || !detectorRef.current || !videoRef.current) return;
    try {
      const codes = await detectorRef.current.detect(videoRef.current);
      if (codes.length > 0) {
        const code = codes[0].rawValue;
        if (code && code !== lastScan) {
          setLastScan(code);
          await lookup(code);
        }
      }
    } catch {}
    rafRef.current = requestAnimationFrame(() => setTimeout(tick, 300));
  }

  function stop() {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setScanning(false);
  }

  async function lookup(barcode: string) {
    if (!activeWorkspaceId) return;
    const p = await db.products
      .where({ workspaceId: activeWorkspaceId })
      .filter(
        (x) =>
          x.barcode === barcode || (x.additionalBarcodes ?? []).includes(barcode)
      )
      .first();
    setMatched(p ?? null);
    if (!p) toast.warning(`Barcode ${barcode} mahsulotga bog'lanmagan`);
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-2xl font-semibold mb-6">Skaner</h1>

      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle>Kamera</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <video
              ref={videoRef}
              className="w-full aspect-video bg-black rounded"
              muted
              playsInline
            />
            {error && <p className="text-xs text-danger">{error}</p>}
            <div className="flex gap-2">
              {!scanning ? (
                <Button onClick={start}>Kamerani yoqish</Button>
              ) : (
                <Button variant="destructive" onClick={stop}>To'xtatish</Button>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Kamera faqat HTTPS yoki localhost da ishlaydi. Ruxsat so'ralganda "Allow" bosing.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Qo'lda kiritish</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <Input
              placeholder="Barcode"
              value={manual}
              onChange={(e) => setManual(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && manual && lookup(manual)}
            />
            <Button onClick={() => manual && lookup(manual)}>Qidirish</Button>

            {lastScan && (
              <div className="border border-border rounded p-3 text-sm">
                <div className="text-muted-foreground">Oxirgi scan:</div>
                <div className="font-mono">{lastScan}</div>
              </div>
            )}

            {matched && (
              <div className="border border-success rounded p-3 text-sm">
                <div className="font-semibold">{matched.name}</div>
                <div className="font-mono text-xs">{matched.sku}</div>
                <div className="mt-2 flex gap-2">
                  <Button size="sm" onClick={() => toast.info('Stock-in sahifasiga o\'tish')}>
                    Kirim
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => toast.info('Stock-out sahifasiga o\'tish')}>
                    Chiqim
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
