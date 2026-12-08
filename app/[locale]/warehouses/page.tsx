'use client';

import { useEffect, useState } from 'react';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { db } from '@/lib/storage/db';
import { newId } from '@/lib/id';
import type { Warehouse, WarehouseType } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { toast } from 'sonner';

const TYPES: { v: WarehouseType; l: string }[] = [
  { v: 'MAIN', l: 'Asosiy ombor' },
  { v: 'RETAIL', l: "Do'kon" },
  { v: 'DISTRIBUTION', l: 'Distributsiya' },
  { v: 'PRODUCTION', l: 'Ishlab chiqarish' },
  { v: 'RETURNS', l: 'Qaytarish' },
  { v: 'DAMAGED', l: 'Buzilgan' },
  { v: 'OTHER', l: 'Boshqa' },
];

export default function WarehousesPage() {
  const { activeWorkspaceId } = useWorkspaceStore();
  const [list, setList] = useState<Warehouse[]>([]);
  const [form, setForm] = useState({ name: '', code: '', type: 'MAIN' as WarehouseType });

  async function refresh() {
    if (!activeWorkspaceId) return;
    setList(await db.warehouses.where('workspaceId').equals(activeWorkspaceId).toArray());
  }

  useEffect(() => { refresh(); }, [activeWorkspaceId]);

  async function add() {
    if (!activeWorkspaceId || !form.name.trim() || !form.code.trim()) return;
    await db.warehouses.add({
      id: newId('wh_'),
      workspaceId: activeWorkspaceId,
      name: form.name.trim(),
      code: form.code.trim(),
      type: form.type,
      active: true,
      archived: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    setForm({ name: '', code: '', type: 'MAIN' });
    toast.success("Ombor qo'shildi");
    refresh();
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-2xl font-semibold mb-6">Omborlar</h1>
      <Card className="mb-4">
        <CardContent className="grid grid-cols-1 md:grid-cols-4 gap-2">
          <Input
            placeholder="Nom"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <Input
            placeholder="Kod (MAS-01)"
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value })}
          />
          <select
            className="h-10 rounded-md border border-border bg-transparent px-3"
            value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value as WarehouseType })}
          >
            {TYPES.map((t) => (
              <option key={t.v} value={t.v}>{t.l}</option>
            ))}
          </select>
          <Button onClick={add}>Qo'shish</Button>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="p-0">
          {list.length === 0 ? (
            <p className="p-4 text-muted-foreground">Ombor yo'q</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-left p-3">Nom</th>
                  <th className="text-left p-3">Kod</th>
                  <th className="text-left p-3">Turi</th>
                </tr>
              </thead>
              <tbody>
                {list.map((w) => (
                  <tr key={w.id} className="border-b border-border">
                    <td className="p-3">{w.name}</td>
                    <td className="p-3 font-mono text-xs">{w.code}</td>
                    <td className="p-3">{TYPES.find((t) => t.v === w.type)?.l ?? w.type}</td>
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
