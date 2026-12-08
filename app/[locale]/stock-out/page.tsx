'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { db } from '@/lib/storage/db';
import { newId } from '@/lib/id';
import { postStockIssue } from '@/lib/inventory/posting';
import type { Product, Warehouse, StockIssue, StockIssueLine, IssueReason } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';

const REASONS: { v: IssueReason; l: string }[] = [
  { v: 'SALE', l: 'Sotuv' },
  { v: 'INTERNAL', l: 'Ichki sarf' },
  { v: 'PRODUCTION', l: 'Ishlab chiqarish' },
  { v: 'SAMPLE', l: 'Namuna' },
  { v: 'DONATION', l: 'Xayriya' },
  { v: 'OTHER', l: 'Boshqa' },
];

export default function StockOutPage() {
  const params = useParams<{ locale: string }>();
  const locale = params?.locale || 'uz';
  const { activeWorkspaceId } = useWorkspaceStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [warehouseId, setWarehouseId] = useState('');
  const [reason, setReason] = useState<IssueReason>('SALE');
  const [lines, setLines] = useState<Array<{ productId: string; qty: string }>>([]);
  const [issues, setIssues] = useState<StockIssue[]>([]);

  async function refresh() {
    if (!activeWorkspaceId) return;
    setProducts(await db.products.where('workspaceId').equals(activeWorkspaceId).toArray());
    setWarehouses(await db.warehouses.where('workspaceId').equals(activeWorkspaceId).toArray());
    setIssues(await db.issues.where('workspaceId').equals(activeWorkspaceId).reverse().sortBy('createdAt'));
  }

  useEffect(() => { refresh(); }, [activeWorkspaceId]);

  async function submit() {
    if (!activeWorkspaceId || !warehouseId) return toast.error('Ombor tanlang');
    if (lines.length === 0) return toast.error('Kamida 1 qator');

    const now = new Date().toISOString();
    const issueId = newId('is_');
    const issueNumber = `CHIQ-${String(issues.length + 1).padStart(6, '0')}`;

    const issueLines: StockIssueLine[] = lines.map((l) => {
      const p = products.find((x) => x.id === l.productId)!;
      return { id: newId('il_'), productId: l.productId, qty: l.qty, unitId: p.baseUnitId, baseQty: l.qty };
    });

    await db.issues.add({
      id: issueId, workspaceId: activeWorkspaceId, issueNumber, warehouseId,
      issueDate: now, reason, lines: issueLines, status: 'DRAFT', createdAt: now,
    });

    try {
      await postStockIssue(issueId);
      toast.success('Chiqim yozildi');
      setLines([]);
      refresh();
    } catch (e: any) {
      await db.issues.delete(issueId);
      toast.error(e.message ?? 'Xatolik');
    }
  }

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto animate-fade-in space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">Chiqim qilish</h1>

      <Card className="glass">
        <CardHeader><CardTitle>Yangi chiqim</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium mb-1 block">Ombor</label>
              <select className="w-full h-10 rounded-md border border-white/20 bg-transparent px-3" value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)}>
                <option value="">—</option>
                {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Sabab</label>
              <select className="w-full h-10 rounded-md border border-white/20 bg-transparent px-3" value={reason} onChange={(e) => setReason(e.target.value as IssueReason)}>
                {REASONS.map((r) => <option key={r.v} value={r.v}>{r.l}</option>)}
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
            <Button onClick={submit}>Chiqimni yozish</Button>
          </div>
        </CardContent>
      </Card>

      <Card className="glass">
        <CardHeader><CardTitle>Chiqim tarixi</CardTitle></CardHeader>
        <CardContent className="p-0">
          {issues.length === 0 ? (
            <p className="p-6 text-muted-foreground text-center">Chiqim yo&apos;q</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-white/5 border-b border-white/10">
                <tr>
                  <th className="text-left p-4">Raqam</th>
                  <th className="text-left p-4">Sana</th>
                  <th className="text-left p-4">Sabab</th>
                  <th className="text-left p-4">Holat</th>
                </tr>
              </thead>
              <tbody>
                {issues.map((r) => (
                  <tr key={r.id} className="border-b border-white/5">
                    <td className="p-4 font-mono text-xs">{r.issueNumber}</td>
                    <td className="p-4">{new Date(r.issueDate).toLocaleDateString()}</td>
                    <td className="p-4">{REASONS.find((x) => x.v === r.reason)?.l}</td>
                    <td className="p-4">{r.status === 'POSTED' ? <span className="text-success">Yozildi</span> : <span className="text-warning">{r.status}</span>}</td>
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
