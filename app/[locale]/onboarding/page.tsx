'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { db } from '@/lib/storage/db';
import { newId } from '@/lib/id';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';

const DEFAULT_UNITS = [
  { name: 'Dona', shortName: 'dona', isDiscrete: true, isBase: true },
  { name: 'Quti', shortName: 'quti', isDiscrete: true, isBase: false },
  { name: 'Kilogramm', shortName: 'kg', isDiscrete: false, isBase: true },
];

export default function OnboardingPage({ params }: { params: { locale: string } }) {
  const router = useRouter();
  const { addWorkspace } = useWorkspaceStore();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    workspaceName: 'Mening omborim',
    businessName: '',
    businessType: 'Retail',
    baseCurrency: 'UZS',
    timezone: 'Asia/Tashkent',
    costingMethod: 'FIFO' as 'FIFO' | 'WEIGHTED_AVERAGE',
    warehouseName: 'Asosiy ombor',
    warehouseCode: 'MAIN',
  });

  async function finish() {
    const ws = addWorkspace({
      name: form.workspaceName,
      businessName: form.businessName || form.workspaceName,
      businessType: form.businessType,
      baseCurrency: form.baseCurrency,
      timezone: form.timezone,
      defaultCostingMethod: form.costingMethod,
    });

    // Seed units + main warehouse
    for (const u of DEFAULT_UNITS) {
      await db.units.add({
        id: newId('u_'),
        workspaceId: ws.id,
        ...u,
      });
    }
    await db.warehouses.add({
      id: newId('wh_'),
      workspaceId: ws.id,
      name: form.warehouseName,
      code: form.warehouseCode,
      type: 'MAIN',
      active: true,
      archived: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    toast.success('Workspace yaratildi');
    router.push(`/${params.locale}/dashboard`);
  }

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <h1 className="text-2xl font-semibold mb-6">Boshlash — {step}/3</h1>

      {step === 1 && (
        <Card>
          <CardHeader><CardTitle>Biznes ma'lumotlari</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div>
              <label className="text-sm">Workspace nomi</label>
              <Input
                value={form.workspaceName}
                onChange={(e) => setForm({ ...form, workspaceName: e.target.value })}
              />
            </div>
            <div>
              <label className="text-sm">Biznes nomi</label>
              <Input
                value={form.businessName}
                onChange={(e) => setForm({ ...form, businessName: e.target.value })}
              />
            </div>
            <div>
              <label className="text-sm">Biznes turi</label>
              <Input
                value={form.businessType}
                onChange={(e) => setForm({ ...form, businessType: e.target.value })}
              />
            </div>
            <Button onClick={() => setStep(2)}>Keyingi</Button>
          </CardContent>
        </Card>
      )}

      {step === 2 && (
        <Card>
          <CardHeader><CardTitle>Sozlamalar</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div>
              <label className="text-sm">Valyuta</label>
              <select
                className="w-full h-10 rounded-md border border-border bg-transparent px-3"
                value={form.baseCurrency}
                onChange={(e) => setForm({ ...form, baseCurrency: e.target.value })}
              >
                <option value="UZS">UZS</option>
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
              </select>
            </div>
            <div>
              <label className="text-sm">Tannarx usuli</label>
              <select
                className="w-full h-10 rounded-md border border-border bg-transparent px-3"
                value={form.costingMethod}
                onChange={(e) => setForm({ ...form, costingMethod: e.target.value as any })}
              >
                <option value="FIFO">FIFO</option>
                <option value="WEIGHTED_AVERAGE">Weighted Average</option>
              </select>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setStep(1)}>Orqaga</Button>
              <Button onClick={() => setStep(3)}>Keyingi</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === 3 && (
        <Card>
          <CardHeader><CardTitle>Asosiy ombor</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div>
              <label className="text-sm">Ombor nomi</label>
              <Input
                value={form.warehouseName}
                onChange={(e) => setForm({ ...form, warehouseName: e.target.value })}
              />
            </div>
            <div>
              <label className="text-sm">Ombor kodi</label>
              <Input
                value={form.warehouseCode}
                onChange={(e) => setForm({ ...form, warehouseCode: e.target.value })}
              />
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setStep(2)}>Orqaga</Button>
              <Button onClick={finish}>Yakunlash</Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
