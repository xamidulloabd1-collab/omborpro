'use client';

import { useWorkspaceStore } from '@/stores/workspace-store';
import { db } from '@/lib/storage/db';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { exportCsv } from '@/lib/export/csv';
import { exportPdf } from '@/lib/export/pdf';
import { exportXlsx } from '@/lib/export/xlsx';
import { toast } from 'sonner';

export default function ExportPage() {
  const { activeWorkspaceId } = useWorkspaceStore();

  async function collectProducts() {
    if (!activeWorkspaceId) throw new Error('No workspace');
    return db.products.where('workspaceId').equals(activeWorkspaceId).toArray();
  }

  async function productsCsv() {
    try {
      const products = await collectProducts();
      exportCsv('products.csv', ['SKU', 'Barcode', 'Name', 'Purchase', 'Selling', 'Active'], products.map((p) => [p.sku, p.barcode ?? '', p.name, p.defaultPurchasePrice, p.defaultSellingPrice, p.active]));
      toast.success('CSV yuklandi');
    } catch (e: any) { toast.error(e.message); }
  }

  async function productsPdf() {
    try {
      const products = await collectProducts();
      exportPdf('products.pdf', 'Mahsulotlar katalogi', ['SKU', 'Barcode', 'Nom', 'Sotib olish', 'Sotish'], products.map((p) => [p.sku, p.barcode ?? '', p.name, p.defaultPurchasePrice, p.defaultSellingPrice]), { subtitle: `${products.length} ta mahsulot` });
      toast.success('PDF yuklandi');
    } catch (e: any) { toast.error(e.message); }
  }

  async function productsXlsx() {
    try {
      const products = await collectProducts();
      await exportXlsx('products.xlsx', [{ name: 'Products', headers: ['SKU', 'Barcode', 'Name', 'Purchase', 'Selling', 'Active'], rows: products.map((p) => [p.sku, p.barcode ?? '', p.name, Number(p.defaultPurchasePrice), Number(p.defaultSellingPrice), p.active ? 'Yes' : 'No']), columnWidths: [16, 16, 32, 14, 14, 10] }]);
      toast.success('XLSX yuklandi');
    } catch (e: any) { toast.error(e.message); }
  }

  return (
    <div className="p-6 md:p-8 max-w-4xl mx-auto animate-fade-in space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">Eksport</h1>
      <Card className="glass">
        <CardHeader><CardTitle>Mahsulotlar katalogi</CardTitle></CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button onClick={productsCsv} size="lg">CSV yuklab olish</Button>
          <Button onClick={productsPdf} variant="outline" size="lg">PDF yuklab olish</Button>
          <Button onClick={productsXlsx} variant="outline" size="lg">XLSX yuklab olish</Button>
        </CardContent>
      </Card>
    </div>
  );
}
