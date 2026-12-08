'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { db } from '@/lib/storage/db';
import { newId } from '@/lib/id';
import { dispatchTransfer, receiveTransfer } from '@/lib/inventory/transfer-engine';
import type { Product, Warehouse, WarehouseTransfer, TransferLine } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';

export default function TransfersPage() {
  const params = useParams<{ locale: string }>();
  const locale = params?.locale || 'uz';
  const { activeWorkspaceId } = useWorkspaceStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [transfers, setTransfers] = useState<WarehouseTransfer[]>([]);
  const [sourceId, setSourceId] = useState('');
  const [destId, setDestId] = useState('');
  const [lines, setLines] = useState<Array<{ productId: string; qty: string }>>([]);

  async function refresh() {
    if (!activeWorkspaceId) return;
    setProducts(await db.products.where('workspaceId').equals(activeWorkspaceId).toArray());
    setWarehouses(await db.warehouses.where('workspaceId').equals(activeWorkspaceId).toArray());
    setTransfers(await db.transfers.where('workspaceId').equals(activeWorkspaceId).reverse().sortBy('createdAt'));
  }

  useEffect(() => { refresh(); }, [activeWorkspaceId]);

  async function createTransfer() {
    if (!activeWorkspaceId || !sourceId || !destId) return toast.error('Ikkala omborni tanlang');
    if (sourceId === destId) return toast.error("Bir xil omborlar o'rtasida transfer qilib bo'lmaydi");
    if (lines.length === 0) return toast.error('Kamida 1 qator');

    const now = new Date().toISOString();
    const transferId = newId('tr_');
    const transferNumber = `TR-${String(transfers.length + 1).padStart(6, '0')}`;

    const transferLines: TransferLine[] = lines.map((l) => {
      const p = products.find((x) => x.id === l.productId)!;
      return { id: newId('tl_'), productId: l.productId, qty: l.qty, unitId: p.baseUnitId, baseQty: l.qty, receivedQty: '0' };
    });

    await db.transfers.add({
      id: transferId, workspaceId: activeWorkspaceId, transferNumber,
      sourceWarehouseId: sourceId, destWarehouseId: destId,
      transferDate: now, lines: transferLines, status: 'DRAFT', createdAt: now,
    });

    toast.success('Transfer yaratildi (Draft)');
    setLines([]);
    refresh();
  }

  async function dispatch(id: string) {
    try { await dispatchTransfer(id); toast.success('Transfer yuborildi'); refresh(); }
    catch (e: any) { toast.error(e.message); }
  }

  async function receive(id: string) {
    try { await receiveTransfer(id); toast.success('Transfer qabul qilindi'); refresh(); }
    catch (e: any) { toast.error(e.message); }
  }

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto animate-fade-in space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">Transferlar</h1>

      <Card className="glass">
        <CardHeader><CardTitle>Yangi transfer</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium mb-1 block">Manba ombor</label>
              <select className="w-full h-10 rounded-md border border-white/20 bg-transparent px-3" value={sourceId} onChange={(e) => setSourceId(e.target.value)}>
                <option value="">—</option>
                {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Qabul qiluvchi ombor</label>
              <select className="w-full h-10 rounded-md border border-white/20 bg-transparent px-3" value={destId} onChange={(e) => setDestId(e.target.value)}>
                <option value="">—</option>
                {warehouses.filter((w) => w.id !== sourceId).map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </div>
          </div>

          {lines.map((l, i) => (
            <div key={i} className="grid grid-cols-2 gap-2">
              <select className="h-10 rounded-md border border-white/20 bg-transparent px-3" value={l.productId} onChange={(e) => { const copy = [...lines]; copy[i].productId = e.target.value; setLines(copy); }}>
                {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <Input type="number" placeholder="Miqdor" value={l.qty} onChange={(e) => { const copy = [...lines]; copy[i].qty = e.target.value; setLines(copy); }} className="bg-transparent border-white/20" />
            </div>
          ))}

          <div className="flex gap-2">
            <Button variant="outline" onClick={() => { if (!products[0]) return; setLines([...lines, { productId: products[0].id, qty: '1' }]); }}>+ Qator</Button>
            <Button onClick={createTransfer}>Transfer yaratish</Button>
          </div>
        </CardContent>
      </Card>

      <Card className="glass">
        <CardHeader><CardTitle>Transfer tarixi</CardTitle></CardHeader>
        <CardContent className="p-0">
          {transfers.length === 0 ? (
            <p className="p-6 text-muted-foreground text-center">Transfer yo&apos;q</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-white/5 border-b border-white/10">
                  <tr>
                    <th className="text-left p-4">Raqam</th>
                    <th className="text-left p-4">Manba → Qabul</th>
                    <th className="text-left p-4">Sana</th>
                    <th className="text-left p-4">Holat</th>
                    <th className="text-right p-4">Amallar</th>
                  </tr>
                </thead>
                <tbody>
                  {transfers.map((t) => {
                    const src = warehouses.find((w) => w.id === t.sourceWarehouseId);
                    const dst = warehouses.find((w) => w.id === t.destWarehouseId);
                    return (
                      <tr key={t.id} className="border-b border-white/5">
                        <td className="p-4 font-mono text-xs">{t.transferNumber}</td>
                        <td className="p-4">{src?.name} → {dst?.name}</td>
                        <td className="p-4">{new Date(t.transferDate).toLocaleDateString()}</td>
                        <td className="p-4">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            t.status === 'RECEIVED' ? 'bg-green-500/10 text-green-500' :
                            t.status === 'IN_TRANSIT' ? 'bg-blue-500/10 text-blue-500' :
                            'bg-gray-500/10 text-gray-500'
                          }`}>{t.status}</span>
                        </td>
                        <td className="p-4 text-right space-x-2">
                          {t.status === 'DRAFT' && <Button size="sm" onClick={() => dispatch(t.id)}>Yuborish</Button>}
                          {t.status === 'IN_TRANSIT' && <Button size="sm" variant="outline" onClick={() => receive(t.id)}>Qabul qilish</Button>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
