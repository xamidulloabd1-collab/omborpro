'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { db } from '@/lib/storage/db';
import { computeBalance } from '@/lib/inventory/stock-engine';
import type { Product, Warehouse, StockMovement, StockReservation } from '@/types';
import { Button } from '@/components/ui/button';
import { GlassCard } from '@/components/ui/GlassCard';
import { CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { D, formatMoney } from '@/lib/inventory/quantity';

export default function DashboardPage() {
  const params = useParams<{ locale: string }>();
  const locale = params?.locale || 'uz';
  const { activeWorkspaceId, workspaces } = useWorkspaceStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [reservations, setReservations] = useState<StockReservation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeWorkspaceId) { setLoading(false); return; }
    Promise.all([
      db.products.where('workspaceId').equals(activeWorkspaceId).toArray(),
      db.warehouses.where('workspaceId').equals(activeWorkspaceId).toArray(),
      db.movements.where('workspaceId').equals(activeWorkspaceId).toArray(),
      db.reservations.where('workspaceId').equals(activeWorkspaceId).toArray(),
    ]).then(([p, w, m, r]) => {
      setProducts(p); setWarehouses(w); setMovements(m); setReservations(r); setLoading(false);
    });
  }, [activeWorkspaceId]);

  if (!activeWorkspaceId) {
    return (
      <div className="p-8 max-w-2xl mx-auto flex items-center justify-center min-h-[60vh]">
        <GlassCard className="w-full p-12 text-center">
          <h2 className="text-2xl font-bold mb-3">Workspace topilmadi</h2>
          <p className="text-muted-foreground mb-8">Boshlash uchun yangi workspace yarating yoki demo yuklang.</p>
          <div className="flex gap-4 justify-center">
            <Link href={`/${locale}/onboarding`}><Button>Workspace yaratish</Button></Link>
            <Link href={`/${locale}/demo`}><Button variant="outline">Demo yuklash</Button></Link>
          </div>
        </GlassCard>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="inline-block w-12 h-12 border-4 border-brand-indigo/20 border-t-brand-indigo rounded-full animate-spin mb-4" />
          <p className="text-muted-foreground">Yuklanmoqda...</p>
        </div>
      </div>
    );
  }

  const activeProducts = products.filter((p) => p.active && !p.archived).length;
  const lowStock = products.filter((p) => {
    const total = warehouses.reduce((sum, w) => sum + computeBalance(movements, reservations, { productId: p.id, warehouseId: w.id }).available.toNumber(), 0);
    return total > 0 && total <= Number(p.minStock);
  }).length;
  const outOfStock = products.filter((p) => {
    const total = warehouses.reduce((sum, w) => sum + computeBalance(movements, reservations, { productId: p.id, warehouseId: w.id }).onHand.toNumber(), 0);
    return total === 0;
  }).length;
  const totalValue = movements.filter((m) => m.status === 'POSTED').reduce((s, m) => s.add(D(m.totalCost)), D(0));
  const ws = workspaces.find((w) => w.id === activeWorkspaceId);

  const kpi = [
    { label: 'Mahsulotlar', value: activeProducts, color: 'from-blue-500 to-indigo-500' },
    { label: 'Omborlar', value: warehouses.length, color: 'from-indigo-500 to-violet-500' },
    { label: 'Kam qoldiq', value: lowStock, color: 'from-amber-500 to-orange-500' },
    { label: 'Tugagan', value: outOfStock, color: 'from-red-500 to-rose-500' },
  ];

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8 animate-fade-in">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight">{ws?.name ?? 'Dashboard'}</h1>
          <p className="text-muted-foreground mt-1">{ws?.businessName}</p>
        </div>
        <div className="flex gap-3">
          <Link href={`/${locale}/stock-in`}><Button>Kirim qilish</Button></Link>
          <Link href={`/${locale}/stock-out`}><Button variant="outline">Chiqim qilish</Button></Link>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {kpi.map((k, i) => (
          <GlassCard key={k.label} className="p-6" style={{ animationDelay: `${i * 80}ms` }}>
            <p className="text-sm text-muted-foreground font-medium mb-2">{k.label}</p>
            <p className={`text-4xl font-bold bg-gradient-to-br ${k.color} bg-clip-text text-transparent`}>
              {k.value}
            </p>
          </GlassCard>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <GlassCard variant="premium" interactive={false} className="p-6">
          <CardHeader className="p-0 mb-4"><CardTitle>Inventar qiymati</CardTitle></CardHeader>
          <p className="text-4xl font-bold bg-gradient-to-r from-brand-indigo to-brand-violet bg-clip-text text-transparent">
            {formatMoney(totalValue, ws?.baseCurrency ?? 'UZS')}
          </p>
          <p className="text-sm text-muted-foreground mt-2">Yozilgan harakatlar asosida</p>
        </GlassCard>
        <GlassCard className="p-6">
          <CardHeader className="p-0 mb-4"><CardTitle>Tezkor amallar</CardTitle></CardHeader>
          <div className="flex flex-wrap gap-2">
            <Link href={`/${locale}/products/new`}><Button size="sm" variant="outline">+ Mahsulot</Button></Link>
            <Link href={`/${locale}/warehouses`}><Button size="sm" variant="outline">+ Ombor</Button></Link>
            <Link href={`/${locale}/barcode-studio`}><Button size="sm" variant="outline">Barcode</Button></Link>
            <Link href={`/${locale}/scanner`}><Button size="sm" variant="outline">Skaner</Button></Link>
            <Link href={`/${locale}/export`}><Button size="sm" variant="outline">Eksport</Button></Link>
            <Link href={`/${locale}/analytics`}><Button size="sm" variant="outline">Analitika</Button></Link>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
