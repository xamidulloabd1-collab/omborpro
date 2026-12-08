'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { productRepo } from '@/lib/repositories/product-repository';
import { generateSku } from '@/lib/sku-generator';
import { db } from '@/lib/storage/db';
import type { Category, Brand, UnitOfMeasurement } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function NewProductPage() {
  const router = useRouter();
  const params = useParams<{ locale: string }>();
  const locale = params?.locale || 'uz';
  const { activeWorkspaceId } = useWorkspaceStore();
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [units, setUnits] = useState<UnitOfMeasurement[]>([]);
  const [form, setForm] = useState({
    name: '', nameRu: '', nameEn: '', sku: '', barcode: '', categoryId: '', brandId: '',
    baseUnitId: '', defaultPurchasePrice: '0', defaultSellingPrice: '0',
    minStock: '0', maxStock: '0', batchTracking: false, expirationTracking: false, notes: '',
  });

  useEffect(() => {
    if (!activeWorkspaceId) return;
    Promise.all([
      db.categories.where('workspaceId').equals(activeWorkspaceId).toArray(),
      db.brands.where('workspaceId').equals(activeWorkspaceId).toArray(),
      db.units.where('workspaceId').equals(activeWorkspaceId).toArray(),
    ]).then(([c, b, u]) => {
      setCategories(c); setBrands(b); setUnits(u);
      if (u.length) setForm((f) => ({ ...f, baseUnitId: u[0].id }));
      generateSku(activeWorkspaceId).then((sku) => setForm((f) => ({ ...f, sku })));
    });
  }, [activeWorkspaceId]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeWorkspaceId) return;
    if (!form.name.trim()) return toast.error('Nom kerak');
    if (!form.baseUnitId) return toast.error('Birlik kerak');
    if (await productRepo.skuExists(activeWorkspaceId, form.sku)) return toast.error('Bu SKU allaqachon mavjud');

    await productRepo.create({
      workspaceId: activeWorkspaceId, name: form.name, nameRu: form.nameRu || undefined,
      nameEn: form.nameEn || undefined, description: form.notes || undefined, sku: form.sku,
      barcode: form.barcode || undefined, categoryId: form.categoryId || undefined,
      brandId: form.brandId || undefined, baseUnitId: form.baseUnitId,
      defaultPurchasePrice: form.defaultPurchasePrice, defaultSellingPrice: form.defaultSellingPrice,
      currency: 'UZS', minStock: form.minStock, maxStock: form.maxStock,
      reorderPoint: '0', reorderQty: '0', batchTracking: form.batchTracking,
      serialTracking: false, expirationTracking: form.expirationTracking,
      costingMethod: 'FIFO', active: true, archived: false,
    });

    toast.success('Mahsulot yaratildi');
    router.push(`/${locale}/products`);
  }

  return (
    <div className="p-6 md:p-8 max-w-3xl mx-auto animate-fade-in space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">Yangi mahsulot</h1>
      <form onSubmit={onSubmit} className="space-y-6">
        <Card className="glass">
          <CardHeader><CardTitle>Asosiy ma&apos;lumotlar</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-1 block">Nom (uz) *</label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required className="bg-transparent border-white/20" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-1 block">Nom (ru)</label>
                <Input value={form.nameRu} onChange={(e) => setForm({ ...form, nameRu: e.target.value })} className="bg-transparent border-white/20" />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Nom (en)</label>
                <Input value={form.nameEn} onChange={(e) => setForm({ ...form, nameEn: e.target.value })} className="bg-transparent border-white/20" />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-1 block">SKU *</label>
                <Input value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} required className="bg-transparent border-white/20 font-mono" />
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Barcode</label>
                <Input value={form.barcode} onChange={(e) => setForm({ ...form, barcode: e.target.value })} className="bg-transparent border-white/20 font-mono" />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-1 block">Kategoriya</label>
                <select className="w-full h-10 rounded-md border border-white/20 bg-transparent px-3" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
                  <option value="">—</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium mb-1 block">Brend</label>
                <select className="w-full h-10 rounded-md border border-white/20 bg-transparent px-3" value={form.brandId} onChange={(e) => setForm({ ...form, brandId: e.target.value })}>
                  <option value="">—</option>
                  {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Asosiy birlik *</label>
              <select className="w-full h-10 rounded-md border border-white/20 bg-transparent px-3" value={form.baseUnitId} onChange={(e) => setForm({ ...form, baseUnitId: e.target.value })} required>
                {units.map((u) => <option key={u.id} value={u.id}>{u.name} ({u.shortName})</option>)}
              </select>
            </div>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardHeader><CardTitle>Narxlar va qoldiqlar</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><label className="text-sm font-medium mb-1 block">Sotib olish narxi (UZS)</label><Input type="number" value={form.defaultPurchasePrice} onChange={(e) => setForm({ ...form, defaultPurchasePrice: e.target.value })} className="bg-transparent border-white/20" /></div>
            <div><label className="text-sm font-medium mb-1 block">Sotish narxi (UZS)</label><Input type="number" value={form.defaultSellingPrice} onChange={(e) => setForm({ ...form, defaultSellingPrice: e.target.value })} className="bg-transparent border-white/20" /></div>
            <div><label className="text-sm font-medium mb-1 block">Minimal qoldiq</label><Input type="number" value={form.minStock} onChange={(e) => setForm({ ...form, minStock: e.target.value })} className="bg-transparent border-white/20" /></div>
            <div><label className="text-sm font-medium mb-1 block">Maksimal qoldiq</label><Input type="number" value={form.maxStock} onChange={(e) => setForm({ ...form, maxStock: e.target.value })} className="bg-transparent border-white/20" /></div>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardHeader><CardTitle>Kuzatish</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" checked={form.batchTracking} onChange={(e) => setForm({ ...form, batchTracking: e.target.checked })} className="w-4 h-4 rounded border-gray-300 text-brand-indigo focus:ring-brand-indigo" />
              <span className="text-sm">Partiya kuzatuvi</span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" checked={form.expirationTracking} onChange={(e) => setForm({ ...form, expirationTracking: e.target.checked })} className="w-4 h-4 rounded border-gray-300 text-brand-indigo focus:ring-brand-indigo" />
              <span className="text-sm">Yaroqlilik muddati kuzatuvi</span>
            </label>
          </CardContent>
        </Card>

        <div className="flex gap-3">
          <Button type="submit" size="lg">Saqlash</Button>
          <Button type="button" variant="outline" size="lg" onClick={() => router.push(`/${locale}/products`)}>Bekor qilish</Button>
        </div>
      </form>
    </div>
  );
}
