'use client';

import { useEffect, useState } from 'react';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { db } from '@/lib/storage/db';
import { newId } from '@/lib/id';
import type { Product, Supplier, PurchaseOrder, PurchaseOrderLine } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { formatMoney } from '@/lib/inventory/quantity';

export default function PurchaseOrdersPage() {
  const { activeWorkspaceId } = useWorkspaceStore();
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [supplierId, setSupplierId] = useState('');
  const [lines, setLines] = useState<Array<{ productId: string; qty: string; price: string }>>([]);

  async function refresh() {
    if (!activeWorkspaceId) return;
    setSuppliers(await db.suppliers.where('workspaceId').equals(activeWorkspaceId).toArray());
    setProducts(await db.products.where('workspaceId').equals(activeWorkspaceId).toArray());
    setOrders(await db.purchaseOrders.where('workspaceId').equals(activeWorkspaceId).reverse().sortBy('createdAt'));
  }

  useEffect(() => { refresh(); }, [activeWorkspaceId]);

  async function createOrder() {
    if (!activeWorkspaceId || !supplierId) return toast.error('Yetkazib beruvchi tanlang');
    if (lines.length === 0) return toast.error('Kamida 1 qator');

    const now = new Date().toISOString();
    const id = newId('po_');
    const poNumber = `PO-${String(orders.length + 1).padStart(6, '0')}`;

    const poLines: PurchaseOrderLine[] = lines.map((l) => {
      const p = products.find((x) => x.id === l.productId)!;
      return { id: newId('pol_'), productId: l.productId, orderedQty: l.qty, unitId: p.baseUnitId, unitPrice: l.price, discount: '0', receivedQty: '0', cancelledQty: '0' };
    });

    await db.purchaseOrders.add({
      id, workspaceId: activeWorkspaceId, poNumber,
      supplierId, destWarehouseId: (await db.warehouses.where('workspaceId').equals(activeWorkspaceId).first())?.id ?? '',
      orderDate: now, currency: 'UZS', lines: poLines, taxAmount: '0', additionalCost: '0',
      status: 'DRAFT', createdAt: now, updatedAt: now,
    });

    toast.success('Buyurtma yaratildi');
    setLines([]);
    refresh();
  }

  async function confirm(id: string) {
    await db.purchaseOrders.update(id, { status: 'CONFIRMED', updatedAt: new Date().toISOString() });
    toast.success('Buyurtma tasdiqlandi');
    refresh();
  }

  function calcTotal(po: PurchaseOrder): string {
    const subtotal = po.lines.reduce((s, l) => s + Number(l.orderedQty) * Number(l.unitPrice), 0);
    return (subtotal + Number(po.taxAmount) + Number(po.additionalCost)).toFixed(2);
  }

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto animate-fade-in space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">Xarid buyurtmalari</h1>

      <Card className="glass">
        <CardHeader><CardTitle>Yangi buyurtma</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-sm font-medium mb-1 block">Yetkazib beruvchi</label>
            <select className="w-full h-10 rounded-md border border-white/20 bg-transparent px-3" value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
              <option value="">—</option>
              {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>

          {lines.map((l, i) => (
            <div key={i} className="grid grid-cols-3 gap-2">
              <select className="h-10 rounded-md border border-white/20 bg-transparent px-3" value={l.productId} onChange={(e) => { const copy = [...lines]; copy[i].productId = e.target.value; const p = products.find((p) => p.id === e.target.value); if (p) copy[i].price = p.defaultPurchasePrice; setLines(copy); }}>
                {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <Input type="number" placeholder="Miqdor" value={l.qty} onChange={(e) => { const copy = [...lines]; copy[i].qty = e.target.value; setLines(copy); }} className="bg-transparent border-white/20" />
              <Input type="number" placeholder="Narx" value={l.price} onChange={(e) => { const copy = [...lines]; copy[i].price = e.target.value; setLines(copy); }} className="bg-transparent border-white/20" />
            </div>
          ))}

          <div className="flex gap-2">
            <Button variant="outline" onClick={() => { if (!products[0]) return; setLines([...lines, { productId: products[0].id, qty: '1', price: products[0].defaultPurchasePrice }]); }}>+ Qator</Button>
            <Button onClick={createOrder}>Buyurtma yaratish</Button>
          </div>
        </CardContent>
      </Card>

      <Card className="glass">
        <CardHeader><CardTitle>Buyurtmalar</CardTitle></CardHeader>
        <CardContent className="p-0">
          {orders.length === 0 ? (
            <p className="p-6 text-muted-foreground text-center">Buyurtma yo&apos;q</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-white/5 border-b border-white/10">
                  <tr>
                    <th className="text-left p-4">Raqam</th>
                    <th className="text-left p-4">Yetkazib beruvchi</th>
                    <th className="text-right p-4">Jami</th>
                    <th className="text-left p-4">Holat</th>
                    <th className="text-right p-4">Amallar</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((po) => (
                    <tr key={po.id} className="border-b border-white/5">
                      <td className="p-4 font-mono text-xs">{po.poNumber}</td>
                      <td className="p-4">{suppliers.find((s) => s.id === po.supplierId)?.name ?? '—'}</td>
                      <td className="p-4 text-right font-medium">{formatMoney(calcTotal(po), po.currency)}</td>
                      <td className="p-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          po.status === 'CONFIRMED' ? 'bg-blue-500/10 text-blue-500' :
                          po.status === 'DRAFT' ? 'bg-gray-500/10 text-gray-500' :
                          'bg-green-500/10 text-green-500'
                        }`}>{po.status}</span>
                      </td>
                      <td className="p-4 text-right">
                        {po.status === 'DRAFT' && <Button size="sm" onClick={() => confirm(po.id)}>Tasdiqlash</Button>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
