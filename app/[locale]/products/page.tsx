'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { productRepo } from '@/lib/repositories/product-repository';
import { db } from '@/lib/storage/db';
import type { Product, Category, Brand } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { formatMoney } from '@/lib/inventory/quantity';

export default function ProductsPage() {
  const params = useParams<{ locale: string }>();
  const locale = params?.locale || 'uz'; // fallback
  const { activeWorkspaceId } = useWorkspaceStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeWorkspaceId) {
      setLoading(false);
      return;
    }
    Promise.all([
      productRepo.list(activeWorkspaceId),
      db.categories.where('workspaceId').equals(activeWorkspaceId).toArray(),
      db.brands.where('workspaceId').equals(activeWorkspaceId).toArray(),
    ]).then(([p, c, b]) => {
      setProducts(p);
      setCategories(c);
      setBrands(b);
      setLoading(false);
    });
  }, [activeWorkspaceId]);

  const filtered = useMemo(() => {
    if (!search.trim()) return products;
    const q = search.toLowerCase();
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.barcode ?? '').includes(q)
    );
  }, [products, search]);

  const catById = useMemo(
    () => Object.fromEntries(categories.map((c) => [c.id, c.name])),
    [categories]
  );
  const brandById = useMemo(
    () => Object.fromEntries(brands.map((b) => [b.id, b.name])),
    [brands]
  );

  if (!activeWorkspaceId) {
    return (
      <div className="p-8 max-w-4xl mx-auto animate-fade-in">
        <Card className="glass">
          <CardContent className="text-center py-12">
            <p className="mb-6 text-lg">Avval workspace yarating.</p>
            <Link href={`/${locale}/onboarding`}>
              <Button>Onboarding boshlash</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto animate-fade-in space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Mahsulotlar</h1>
          <p className="text-muted-foreground">{filtered.length} ta mahsulot</p>
        </div>
        <Link href={`/${locale}/products/new`}>
          <Button>+ Yangi mahsulot</Button>
        </Link>
      </div>

      <Card className="glass">
        <CardContent>
          <Input
            placeholder="Nom, SKU yoki barcode bo'yicha qidirish..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-transparent border-white/20"
          />
        </CardContent>
      </Card>

      {loading ? (
        <Card className="glass"><CardContent className="text-center py-12 text-muted-foreground animate-pulse">Yuklanmoqda...</CardContent></Card>
      ) : filtered.length === 0 ? (
        <Card className="glass">
          <CardContent className="text-center py-12">
            <p className="text-muted-foreground mb-4">
              Mahsulot topilmadi. Yangi mahsulot qo&apos;shing yoki demo ma&apos;lumot yuklang.
            </p>
            <Link href={`/${locale}/demo`}><Button variant="outline">Demo yuklash</Button></Link>
          </CardContent>
        </Card>
      ) : (
        <Card className="glass overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-white/5 dark:bg-black/20 border-b border-white/10">
                <tr>
                  <th className="text-left p-4 font-semibold">Nom</th>
                  <th className="text-left p-4 font-semibold">SKU</th>
                  <th className="text-left p-4 font-semibold">Barcode</th>
                  <th className="text-left p-4 font-semibold">Kategoriya</th>
                  <th className="text-left p-4 font-semibold">Brend</th>
                  <th className="text-right p-4 font-semibold">Sotib olish</th>
                  <th className="text-right p-4 font-semibold">Sotish</th>
                  <th className="text-left p-4 font-semibold">Holat</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr key={p.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                    <td className="p-4 font-medium">
                      <Link href={`/${locale}/products/details?id=${p.id}`} className="hover:text-brand-indigo transition-colors">
                        {p.name}
                      </Link>
                    </td>
                    <td className="p-4 font-mono text-xs text-muted-foreground">{p.sku}</td>
                    <td className="p-4 font-mono text-xs text-muted-foreground">{p.barcode ?? '—'}</td>
                    <td className="p-4">{catById[p.categoryId ?? ''] ?? '—'}</td>
                    <td className="p-4">{brandById[p.brandId ?? ''] ?? '—'}</td>
                    <td className="p-4 text-right">{formatMoney(p.defaultPurchasePrice, p.currency)}</td>
                    <td className="p-4 text-right font-medium">{formatMoney(p.defaultSellingPrice, p.currency)}</td>
                    <td className="p-4">
                      {p.active ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-500/10 text-green-500">Faol</span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-500/10 text-gray-500">Nofaol</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
