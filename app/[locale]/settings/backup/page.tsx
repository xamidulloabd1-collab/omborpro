'use client';

import { useState } from 'react';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { db } from '@/lib/storage/db';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';

export default function BackupPage() {
  const { activeWorkspaceId } = useWorkspaceStore();
  const [loading, setLoading] = useState(false);

  async function createBackup() {
    if (!activeWorkspaceId) return toast.error('Workspace tanlanmagan');
    setLoading(true);
    try {
      const tables = ['products', 'variants', 'categories', 'brands', 'units', 'warehouses', 'locations', 'movements', 'receipts', 'issues', 'transfers', 'suppliers', 'purchaseOrders', 'batches', 'serials', 'costLayers', 'costAllocations', 'reservations', 'counts', 'adjustments', 'writeOffs', 'customerReturns', 'supplierReturns', 'notifications', 'activity'] as const;
      const dump: Record<string, unknown[]> = {};
      for (const t of tables) {
        dump[t] = await (db as any)[t].where('workspaceId').equals(activeWorkspaceId).toArray();
      }
      const blob = new Blob([JSON.stringify({ workspaceId: activeWorkspaceId, exportedAt: new Date().toISOString(), data: dump }, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `omborpro-backup-${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Backup yuklandi');
    } catch (e: any) { toast.error(e.message); }
    finally { setLoading(false); }
  }

  return (
    <div className="p-6 md:p-8 max-w-3xl mx-auto animate-fade-in space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">Backup va Restore</h1>
      <Card className="glass">
        <CardHeader><CardTitle>Backup yaratish</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">Barcha workspace ma&apos;lumotlarini JSON faylga yuklab oling. Uni istalgan vaqtda qayta yuklash mumkin.</p>
          <Button onClick={createBackup} disabled={loading} size="lg">{loading ? 'Yuklanmoqda...' : 'Backup yuklab olish'}</Button>
        </CardContent>
      </Card>
    </div>
  );
}
