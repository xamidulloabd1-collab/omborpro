'use client';

import { useEffect, useState } from 'react';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { db } from '@/lib/storage/db';
import { newId } from '@/lib/id';
import type { UnitOfMeasurement } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { toast } from 'sonner';

const DEFAULT_UNITS = [
  { name: 'Dona', shortName: 'dona', isDiscrete: true, isBase: true },
  { name: 'Quti', shortName: 'quti', isDiscrete: true, isBase: false },
  { name: "Paket", shortName: 'paket', isDiscrete: true, isBase: false },
  { name: 'Kilogramm', shortName: 'kg', isDiscrete: false, isBase: true },
  { name: 'Gramm', shortName: 'g', isDiscrete: false, isBase: false },
  { name: 'Litr', shortName: 'l', isDiscrete: false, isBase: true },
  { name: 'Metr', shortName: 'm', isDiscrete: false, isBase: true },
];

export default function UnitsPage() {
  const { activeWorkspaceId } = useWorkspaceStore();
  const [list, setList] = useState<UnitOfMeasurement[]>([]);

  async function refresh() {
    if (!activeWorkspaceId) return;
    setList(await db.units.where('workspaceId').equals(activeWorkspaceId).toArray());
  }

  useEffect(() => { refresh(); }, [activeWorkspaceId]);

  async function seedDefaults() {
    if (!activeWorkspaceId) return;
    for (const u of DEFAULT_UNITS) {
      await db.units.add({
        id: newId('u_'),
        workspaceId: activeWorkspaceId,
        ...u,
      });
    }
    toast.success("Default birliklar qo'shildi");
    refresh();
  }

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-semibold">O'lchov birliklari</h1>
        <Button onClick={seedDefaults}>Default qo'shish</Button>
      </div>
      <Card>
        <CardContent className="p-0">
          {list.length === 0 ? (
            <p className="p-4 text-muted-foreground">Birlik yo'q. "Default qo'shish" tugmasini bosing.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-left p-3">Nom</th>
                  <th className="text-left p-3">Qisqa</th>
                  <th className="text-left p-3">Diskret</th>
                </tr>
              </thead>
              <tbody>
                {list.map((u) => (
                  <tr key={u.id} className="border-b border-border">
                    <td className="p-3">{u.name}</td>
                    <td className="p-3 font-mono text-xs">{u.shortName}</td>
                    <td className="p-3">{u.isDiscrete ? 'Ha' : "Yo'q"}</td>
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
