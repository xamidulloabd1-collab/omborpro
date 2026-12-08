'use client';
import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useWorkspaceStore } from '@/stores/workspace-store';
import { seedDemoData } from '@/content/demo-data/seed';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';

export default function DemoPage() {
  const router = useRouter();
  const params = useParams<{ locale: string }>();
  const { workspaces } = useWorkspaceStore();
  const [loading, setLoading] = useState(false);

  async function loadDemo() {
    setLoading(true);
    try {
      const ws = await seedDemoData();
      useWorkspaceStore.setState({ workspaces: [...workspaces, ws], activeWorkspaceId: ws.id });
      toast.success('Nova Trade demo yuklandi!');
      router.push(`/${params.locale}/dashboard`);
    } catch (e: any) {
      toast.error(e.message ?? 'Xatolik yuz berdi');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="p-8 max-w-3xl mx-auto min-h-[50vh] flex flex-col justify-center animate-fade-in">
      <Card className="glass hover-lift">
        <CardHeader><CardTitle className="text-2xl">Nova Trade Demo</CardTitle></CardHeader>
        <CardContent className="space-y-6">
          <p className="text-muted-foreground leading-relaxed">
            Ushbu demo sizga platforma imkoniyatlarini sinab ko'rish uchun <b>40 ta mahsulot, 12 kategoriya, 10 brend, 3 ombor va 6 ta yetkazib beruvchi</b> yaratadi. Bu sizning asosiy ma'lumotlaringizga ta'sir qilmaydi.
          </p>
          <Button onClick={loadDemo} disabled={loading} size="lg" className="w-full sm:w-auto">
            {loading ? 'Yuklanmoqda...' : 'Demo ma\'lumotlarni yuklash'}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
