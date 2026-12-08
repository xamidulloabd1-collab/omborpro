'use client';

import { useEffect, useState } from 'react';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { db } from '@/lib/storage/db';
import { newId } from '@/lib/id';
import { computeBalance } from '@/lib/inventory/stock-engine';
import type { Product, Warehouse, InventoryCount, InventoryCountLine, StockMovement, StockReservation } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';

export default function InventoryCountsPage() {
  const { activeWorkspaceId } = useWorkspaceStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [counts, setCounts] = useState<InventoryCount[]>([]);
  const [warehouseId, setWarehouseId] = useState('');
  const [counted, setCounted] = useState<Record<string, string>>({});
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [reservations, setReservations] = useState<StockReservation[]>([]);

  async function refresh() {
    if (!activeWorkspaceId) return;
    setProducts(await db.products.where('workspaceId').equals(activeWorkspaceId).toArray());
    setWarehouses(await db.warehouses.where('workspaceId').equals(activeWorkspaceId).toArray());
    setCounts(await db.counts.where('workspaceId').equals(activeWorkspaceId).reverse().sortBy('createdAt'));
    setMovements(await db.movements.where('workspaceId').equals(activeWorkspaceId).toArray());
    setReservations(await db.reservations.where('workspaceId').equals(activeWorkspaceId).toArray());
  }

  useEffect(() => { refresh(); }, [activeWorkspaceId]);

  async function startCount() {
    if (!activeWorkspaceId || !warehouseId) return toast.error('Ombor tanlang');
    if (Object.keys(counted).length === 0) return toast.error('Kamida 1 mahsulot sanang');

    const now = new Date().toISOString();
    const id = newId('ic_');
    const countNumber = `CNT-${String(counts.length + 1).padStart(6, '0')}`;

    const lines: InventoryCountLine[] = Object.entries(counted).map(([productId, countedQty]) => {
      const balance = computeBalance(movements, reservations, { productId, warehouseId });
      const expected = balance.onHand.toString();
      return {
        id: newId('icl_'), productId,
        expectedQty: expected,
        countedQty: countedQty,
        difference: (Number(countedQty) - Number(expected)).toString(),
      };
    });

    await db.counts.add({
      id, workspaceId: activeWorkspaceId, countNumber, warehouseId,
      countDate: now, snapshotDate: now, lines, status: 'COMPLETED', createdAt: now,
    });

    toast.success(`Inventarizatsiya yakunlandi (${lines.length} ta farq)`);
    setCounted({});
    refresh();
  }

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto animate-fade-in space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">Inventarizatsiya</h1>

      <Card className="glass">
        <CardHeader><CardTitle>Yangi sanov</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-sm font-medium mb-1 block">Ombor</label>
            <select className="w-full h-10 rounded-md border border-white/20 bg-transparent px-3" value={warehouseId} onChange={(e) => { setWarehouseId(e.target.value); setCounted({}); }}>
              <option value="">—</option>
              {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          </div>

          {warehouseId && (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {products.map((p) => {
                const balance = computeBalance(movements, reservations, { productId: p.id, warehouseId });
                return (
                  <div key={p.id} className="grid grid-cols-3 gap-2 items-center">
                    <span className="text-sm">{p.name}</span>
                    <span className="text-sm text-muted-foreground text-right">Kutilgan: {balance.onHand.toString()}</span>
                    <Input type="number" placeholder="Sanalgan" value={counted[p.id] ?? ''} onChange={(e) => setCounted({ ...counted, [p.id]: e.target.value })} className="bg-transparent border-white/20" />
                  </div>
                );
              })}
            </div>
          )}

          <Button onClick={startCount}>Sanovni yakunlash</Button>
        </CardContent>
      </Card>

      <Card className="glass">
        <CardHeader><CardTitle>Tarix</CardTitle></CardHeader>
        <CardContent className="p-0">
          {counts.length === 0 ? (
            <p className="p-6 text-muted-foreground text-center">Inventarizatsiya yo&apos;q</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-white/5 border-b border-white/10">
                <tr>
                  <th className="text-left p-4">Raqam</th>
                  <th className="text-left p-4">Sana</th>
                  <th className="text-left p-4">Farqlar</th>
                  <th className="text-left p-4">Holat</th>
                </tr>
              </thead>
              <tbody>
                {counts.map((c) => (
                  <tr key={c.id} className="border-b border-white/5">
                    <td className="p-4 font-mono text-xs">{c.countNumber}</td>
                    <td className="p-4">{new Date(c.countDate).toLocaleDateString()}</td>
                    <td className="p-4">{c.lines.filter((l) => l.difference !== '0').length} ta farq</td>
                    <td className="p-4"><span className="text-success">{c.status}</span></td>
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
