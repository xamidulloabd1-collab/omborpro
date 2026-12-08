'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { db } from '@/lib/storage/db';
import { newId } from '@/lib/id';
import { postStockReceipt } from '@/lib/inventory/posting';
import type { Product, Warehouse, StockReceipt, StockReceiptLine } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';

export default function StockInPage() {
  const params = useParams<{ locale: string }>();
  const locale = params?.locale || 'uz';
  const { activeWorkspaceId } = useWorkspaceStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [warehouseId, setWarehouseId] = useState('');
  const [lines, setLines] = useState<Array<{ productId: string; qty: string; unitCost: string }>>([]);
  const [receipts, setReceipts] = useState<StockReceipt[]>([]);

  async function refresh() {
    if (!activeWorkspaceId) return;
    setProducts(await db.products.where('workspaceId').equals(activeWorkspaceId).toArray());
    setWarehouses(await db.warehouses.where('workspaceId').equals(activeWorkspaceId).toArray());
    setReceipts(await db.receipts.where('workspaceId').equals(activeWorkspaceId).reverse().sortBy('createdAt'));
  }

  useEffect(() => { refresh(); }, [activeWorkspaceId]);

  function addLine() {
    if (!products[0]) return;
    setLines([...lines, { productId: products[0].id, qty: '1', unitCost: products[0].defaultPurchasePrice }]);
  }

  async function submit() {
    if (!activeWorkspaceId || !warehouseId) return toast.error('Ombor tanlang');
    if (lines.length === 0) return toast.error('Kamida 1 qator');

    const now = new Date().toISOString();
    const receiptId = newId('rc_');
    const receiptNumber = `KIR-${String(receipts.length + 1).padStart(6, '0')}`;

    const receiptLines: StockReceiptLine[] = lines.map((l) => {
      const p = products.find((x) => x.id === l.productId)!;
      return { id: newId('rl_'), productId: l.productId, qty: l.qty, unitId: p.baseUnitId, baseQty: l.qty, unitCost: l.unitCost, discount: '0', allocatedCost: '0' };
    });

    await db.receipts.add({ id: receiptId, workspaceId: activeWorkspaceId, receiptNumber, warehouseId, receiptDate: now, lines: receiptLines, status: 'DRAFT', createdAt: now });

    try {
      await postStockReceipt(receiptId);
      toast.success('Kirim yozildi');
      setLines([]);
      refresh();
    } catch (e: any) {
      toast.error(e.message ?? 'Xatolik');
    }
  }

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto animate-fade-in space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">Kirim qilish</h1>
      <Card className="glass">
        <CardHeader><CardTitle>Yangi kirim</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-sm font-medium mb-1 block">Ombor</label>
            <select className="w-full h-10 rounded-md border border-white/20 bg-transparent px-3" value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)}>
              <option value="">—</option>
              {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          </div>

          {lines.map((l, i) => (
            <div key={i} className="grid grid-cols-3 gap-2">
              <select className="h-10 rounded-md border border-white/20 bg-transparent px-3" value={l.productId} onChange={(e) => {
                const copy = [...lines]; copy[i].productId = e.target.value;
                const p = products.find((p) => p.id === e.target.value);
                if (p) copy[i].unitCost = p.defaultPurchasePrice;
                setLines(copy);
              }}>
                {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <Input type="number" placeholder="Miqdor" value={l.qty} onChange={(e) => { const copy = [...lines]; copy[i].qty = e.target.value; setLines(copy); }} className="bg-transparent border-white/20" />
              <Input type="number" placeholder="Narx" value={l.unitCost} onChange={(e) => { const copy = [...lines]; copy[i].unitCost = e.target.value; setLines(copy); }} className="bg-transparent border-white/20" />
            </div>
          ))}

          <div className="flex gap-2">
            <Button variant="outline" onClick={addLine}>+ Qator</Button>
            <Button onClick={submit}>Kirimni yozish</Button>
          </div>
        </CardContent>
      </Card>

      <Card className="glass">
        <CardHeader><CardTitle>Kirim tarixi</CardTitle></CardHeader>
        <CardContent className="p-0">
          {receipts.length === 0 ? (
            <p className="p-6 text-muted-foreground text-center">Kirim yo&apos;q</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-white/5 border-b border-white/10">
                <tr>
                  <th className="text-left p-4">Raqam</th>
                  <th className="text-left p-4">Sana</th>
                  <th className="text-left p-4">Holat</th>
                </tr>
              </thead>
              <tbody>
                {receipts.map((r) => (
                  <tr key={r.id} className="border-b border-white/5">
                    <td className="p-4 font-mono text-xs">{r.receiptNumber}</td>
                    <td className="p-4">{new Date(r.receiptDate).toLocaleDateString()}</td>
                    <td className="p-4">
                      {r.status === 'POSTED' ? <span className="text-success">Yozildi</span> : <span className="text-warning">{r.status}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
