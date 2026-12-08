import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Button } from '@/components/ui/button';
import { GlassCard } from '@/components/ui/GlassCard';

export default async function LandingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations('landing');
  const c = await getTranslations('common');

  const features = [
    { title: 'Mahsulotlar va Qoldiqlar', desc: 'Barcha mahsulotlaringizni, qoldiqlarini va joylashuvini real vaqt rejimida kuzatib boring.', icon: '📦' },
    { title: 'Omborlar va Transferlar', desc: "Bir nechta omborlar o'rtasida tovarlarni xavfsiz va tez ko'chiring.", icon: '🏢' },
    { title: 'Tannarx va Analitika', desc: "FIFO yoki O'rtacha vazn usulida tannarxni hisoblang. Grafiklar orqali tahlil qiling.", icon: '📊' },
    { title: 'Barcode va Skaner', desc: 'Shtrix-kodlarni yarating, chop eting va kamera orqali skanerlang.', icon: '📷' },
    { title: 'Hisobotlar va Eksport', desc: 'PDF, Excel va CSV formatida professional hisobotlarni yuklab oling.', icon: '📄' },
    { title: 'Xavfsiz va Mahalliy', desc: "Barcha ma'lumotlar brauzeringizda (IndexedDB) saqlanadi.", icon: '🔒' },
  ];

  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* Animatsiyalangan blob fon */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute top-0 -left-20 w-96 h-96 bg-brand-indigo rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob" />
        <div className="absolute top-20 -right-20 w-96 h-96 bg-brand-cyan rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob" style={{ animationDelay: '3s' }} />
        <div className="absolute -bottom-20 left-1/3 w-96 h-96 bg-brand-violet rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob" style={{ animationDelay: '6s' }} />
      </div>

      <main className="relative z-10">
        <nav className="glass sticky top-0 z-50 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-brand-indigo to-brand-violet flex items-center justify-center shadow-lg shadow-indigo-500/30">
              <span className="text-white font-bold text-xl">O</span>
            </div>
            <span className="font-bold text-xl tracking-tight">{c('appName')}</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href={`/${locale}/pricing`} className="text-sm font-medium hover:text-brand-indigo transition-colors hidden sm:block">
              Pricing
            </Link>
            <Link href={`/${locale}/dashboard`}>
              <Button size="sm">Kirish</Button>
            </Link>
          </div>
        </nav>

        <section className="px-6 py-24 md:py-32 text-center max-w-5xl mx-auto flex flex-col items-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass text-xs font-medium text-brand-indigo mb-8 animate-fade-in">
            <span className="relative w-2 h-2 rounded-full bg-brand-indigo animate-pulse-ring" />
            Startup Factory 014/040
          </div>
          <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight leading-[1.05] mb-6 animate-fade-in" style={{ animationDelay: '100ms' }}>
            {t('heroTitle')}
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-10 animate-fade-in" style={{ animationDelay: '200ms' }}>
            {t('heroDescription')}
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center w-full animate-fade-in" style={{ animationDelay: '300ms' }}>
            <Link href={`/${locale}/onboarding`} className="w-full sm:w-auto">
              <Button size="lg" className="w-full h-14 px-8 text-lg">{t('primaryCta')}</Button>
            </Link>
            <Link href={`/${locale}/demo`} className="w-full sm:w-auto">
              <Button size="lg" variant="outline" className="w-full h-14 px-8 text-lg">
                {t('secondaryCta')}
              </Button>
            </Link>
          </div>

          {/* Hero preview — premium liquid glass */}
          <div className="mt-20 w-full max-w-4xl animate-fade-in" style={{ animationDelay: '500ms' }}>
            <GlassCard variant="premium" interactive={false} className="p-8">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: 'Mahsulotlar', value: '1,240' },
                  { label: 'Omborlar', value: '3' },
                  { label: 'Kam qoldiq', value: '12' },
                  { label: 'Inventar qiymati', value: '1.2 mlrd' },
                ].map((m) => (
                  <div key={m.label} className="glass rounded-xl p-4 text-left">
                    <p className="text-xs text-muted-foreground mb-1">{m.label}</p>
                    <p className="text-2xl font-bold">{m.value}</p>
                  </div>
                ))}
              </div>
            </GlassCard>
          </div>
        </section>

        <section className="px-6 py-20 max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">
              Barcha ombor jarayonlari uchun
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Zamonaviy texnologiyalar bilan ishlab chiqilgan, tez va ishonchli inventar boshqaruvi.
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {features.map((feature, idx) => (
              <GlassCard key={idx} className="p-8 group" style={{ animationDelay: `${idx * 60}ms` }}>
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-white/30 to-white/10 dark:from-white/10 dark:to-white/5 flex items-center justify-center text-3xl mb-6 group-hover:scale-110 group-hover:rotate-3 transition-transform duration-500">
                  {feature.icon}
                </div>
                <h3 className="text-xl font-bold mb-3">{feature.title}</h3>
                <p className="text-muted-foreground leading-relaxed">{feature.desc}</p>
              </GlassCard>
            ))}
          </div>
        </section>

        <footer className="glass mt-20 py-10 text-center text-sm text-muted-foreground">
          <p>© 2026 OmborPro — Startup Factory 014/040</p>
          <p className="mt-2 text-xs">Har bir mahsulot. Har bir harakat. To&apos;liq nazorat.</p>
        </footer>
      </main>
    </div>
  );
}
