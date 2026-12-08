'use client';

import { useEffect, useState } from 'react';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { db } from '@/lib/storage/db';
import { computeBalance } from '@/lib/inventory/stock-engine';
import type { Product, Warehouse, StockMovement } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';
import { D, formatMoney } from '@/lib/inventory/quantity';

export default function AnalyticsPage() {
  const { activeWorkspaceId, workspaces } = useWorkspaceStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);

  useEffect(() => {
    if (!activeWorkspaceId) return;
    Promise.all([
      db.products.where('workspaceId').equals(activeWorkspaceId).toArray(),
      db.warehouses.where('workspaceId').equals(activeWorkspaceId).toArray(),
      db.movements.where('workspaceId').equals(activeWorkspaceId).toArray(),
    ]).then(([p, w, m]) => { setProducts(p); setWarehouses(w); setMovements(m); });
  }, [activeWorkspaceId]);

  // Chart 1: Warehouse value
  const warehouseValue = warehouses.map((w) => {
    const value = movements
      .filter((m) => m.status === 'POSTED' && m.warehouseId === w.id)
      .reduce((s, m) => s.add(D(m.totalCost)), D(0));
    return { name: w.name, value: Number(value.toFixed(0)) };
  });

  // Chart 2: Movement trend (last 7 days)
  const trend = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const dayStr = d.toISOString().slice(0, 10);
    const receipts = movements.filter((m) => m.status === 'POSTED' && m.type === 'RECEIPT' && m.movementDate.slice(0, 10) === dayStr).length;
    const issues = movements.filter((m) => m.status === 'POSTED' && m.type === 'ISSUE' && m.movementDate.slice(0, 10) === dayStr).length;
    return { day: dayStr.slice(5), kirim: receipts, chiqim: issues };
  });

  // Chart 3: Stock by product (top 5)
  const stockByProduct = products.slice(0, 5).map((p) => {
    const total = warehouses.reduce((s, w) => s + computeBalance(movements, [], { productId: p.id, warehouseId: w.id }).onHand.toNumber(), 0);
    return { name: p.name.slice(0, 15), value: total };
  });

  const COLORS = ['#4F46E5', '#7C3AED', '#06B6D4', '#10B981', '#F59E0B'];

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto animate-fade-in space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">Analitika</h1>

      <div className="grid md:grid-cols-2 gap-6">
        <Card className="glass">
          <CardHeader><CardTitle>Ombor bo&apos;yicha qiymat</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={warehouseValue}>
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(v) => formatMoney(v as number, 'UZS')} />
                <Bar dataKey="value" fill="#4F46E5" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardHeader><CardTitle>Harakat trendi (7 kun)</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={trend}>
                <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Line type="monotone" dataKey="kirim" stroke="#10B981" strokeWidth={2} />
                <Line type="monotone" dataKey="chiqim" stroke="#EF4444" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="glass md:col-span-2">
          <CardHeader><CardTitle>Mahsulot qoldiqlari (Top 5)</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie data={stockByProduct} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label>
                  {stockByProduct.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
