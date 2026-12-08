'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { productRepo } from '@/lib/repositories/product-repository';
import type { Product } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { formatMoney } from '@/lib/inventory/quantity';

function ProductDetailsContent() {
  const params = useParams<{ locale: string }>();
  const locale = params?.locale || 'uz';
  const searchParams = useSearchParams();
  const id = searchParams.get('id');
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) { setLoading(false); return; }
    productRepo.byId(id).then((p) => { setProduct(p ?? null); setLoading(false); });
  }, [id]);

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

  if (!product) {
    return (
      <div className="p-8 max-w-2xl mx-auto text-center">
        <p className="mb-4">Mahsulot topilmadi.</p>
        <Link href={`/${locale}/products`}><Button>Orqaga</Button></Link>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 max-w-4xl mx-auto animate-fade-in space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">{product.name}</h1>
      <Card>
        <CardHeader><CardTitle>Ma&apos;lumotlar</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
          <div><span className="text-muted-foreground block mb-1">SKU</span><span className="font-mono font-medium">{product.sku}</span></div>
          <div><span className="text-muted-foreground block mb-1">Barcode</span><span className="font-mono font-medium">{product.barcode ?? '—'}</span></div>
          <div><span className="text-muted-foreground block mb-1">Sotib olish narxi</span><span className="font-medium">{formatMoney(product.defaultPurchasePrice, product.currency)}</span></div>
          <div><span className="text-muted-foreground block mb-1">Sotish narxi</span><span className="font-medium text-brand-indigo">{formatMoney(product.defaultSellingPrice, product.currency)}</span></div>
          <div><span className="text-muted-foreground block mb-1">Minimal qoldiq</span><span className="font-medium">{product.minStock}</span></div>
          <div><span className="text-muted-foreground block mb-1">Maksimal qoldiq</span><span className="font-medium">{product.maxStock}</span></div>
          <div><span className="text-muted-foreground block mb-1">Partiya kuzatuvi</span><span className="font-medium">{product.batchTracking ? 'Ha' : "Yo'q"}</span></div>
          <div><span className="text-muted-foreground block mb-1">Yaroqlilik kuzatuvi</span><span className="font-medium">{product.expirationTracking ? 'Ha' : "Yo'q"}</span></div>
        </CardContent>
      </Card>
      <div>
        <Link href={`/${locale}/products`}><Button variant="outline">Orqaga</Button></Link>
      </div>
    </div>
  );
}

export default function ProductDetailsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center">Yuklanmoqda...</div>}>
      <ProductDetailsContent />
    </Suspense>
  );
}
