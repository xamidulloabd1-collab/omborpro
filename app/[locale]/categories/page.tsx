'use client';

import { useEffect, useState } from 'react';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { db } from '@/lib/storage/db';
import { newId } from '@/lib/id';
import type { Category } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { toast } from 'sonner';

export default function CategoriesPage() {
  const { activeWorkspaceId } = useWorkspaceStore();
  const [list, setList] = useState<Category[]>([]);
  const [name, setName] = useState('');

  async function refresh() {
    if (!activeWorkspaceId) return;
    setList(await db.categories.where('workspaceId').equals(activeWorkspaceId).toArray());
  }

  useEffect(() => { refresh(); }, [activeWorkspaceId]);

  async function add() {
    if (!activeWorkspaceId || !name.trim()) return;
    await db.categories.add({
      id: newId('cat_'),
      workspaceId: activeWorkspaceId,
      name: name.trim(),
      displayOrder: list.length,
      active: true,
      archived: false,
      createdAt: new Date().toISOString(),
    });
    setName('');
    toast.success("Kategoriya qo'shildi");
    refresh();
  }

  async function remove(id: string) {
    await db.categories.delete(id);
    toast.success("O'chirildi");
    refresh();
  }

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <h1 className="text-2xl font-semibold mb-6">Kategoriyalar</h1>
      <Card className="mb-4">
        <CardContent className="flex gap-2">
          <Input
            placeholder="Kategoriya nomi"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && add()}
          />
          <Button onClick={add}>Qo'shish</Button>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="p-0">
          {list.length === 0 ? (
            <p className="p-4 text-muted-foreground">Kategoriya yo'q</p>
          ) : (
            <table className="w-full text-sm">
              <tbody>
                {list.map((c) => (
                  <tr key={c.id} className="border-b border-border">
                    <td className="p-3">{c.name}</td>
                    <td className="p-3 text-right">
                      <Button size="sm" variant="destructive" onClick={() => remove(c.id)}>
                        O'chirish
                      </Button>
                    </td>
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
