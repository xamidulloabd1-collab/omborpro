'use client';
import Link from 'next/link';
import { usePathname, useParams } from 'next/navigation';
import {
  LayoutDashboard, Package, Building2, ArrowDownToLine, ArrowUpFromLine,
  ArrowLeftRight, ShoppingCart, ClipboardList, Barcode, ScanLine,
  BarChart3, Download, Settings, Shield, ChevronLeft, ChevronRight,
} from 'lucide-react';
import { useState } from 'react';

export function Sidebar() {
  const pathname = usePathname();
  const params = useParams<{ locale: string }>();
  const locale = params?.locale || 'uz';
  const [collapsed, setCollapsed] = useState(false);

  const groups = [
    { label: 'Asosiy', items: [
      { name: 'Dashboard', href: `/${locale}/dashboard`, icon: LayoutDashboard },
      { name: 'Mahsulotlar', href: `/${locale}/products`, icon: Package },
      { name: 'Omborlar', href: `/${locale}/warehouses`, icon: Building2 },
    ]},
    { label: 'Harakatlar', items: [
      { name: 'Kirim', href: `/${locale}/stock-in`, icon: ArrowDownToLine },
      { name: 'Chiqim', href: `/${locale}/stock-out`, icon: ArrowUpFromLine },
      { name: 'Transferlar', href: `/${locale}/transfers`, icon: ArrowLeftRight },
    ]},
    { label: 'Xarid', items: [
      { name: 'Buyurtmalar', href: `/${locale}/purchase-orders`, icon: ShoppingCart },
      { name: 'Inventarizatsiya', href: `/${locale}/inventory-counts`, icon: ClipboardList },
    ]},
    { label: 'Asboblar', items: [
      { name: 'Barcode', href: `/${locale}/barcode-studio`, icon: Barcode },
      { name: 'Skaner', href: `/${locale}/scanner`, icon: ScanLine },
      { name: 'Analitika', href: `/${locale}/analytics`, icon: BarChart3 },
      { name: 'Eksport', href: `/${locale}/export`, icon: Download },
    ]},
    { label: 'Sozlamalar', items: [
      { name: 'Backup', href: `/${locale}/settings/backup`, icon: Shield },
    ]},
  ];

  return (
    <aside
      className={`${collapsed ? 'w-20' : 'w-64'} flex-shrink-0 h-screen sticky top-0 hidden md:flex flex-col glass border-r border-white/10 z-40 transition-[width] duration-300 ease-out`}
    >
      <div className="h-16 flex items-center justify-between px-4 border-b border-white/10">
        {!collapsed ? (
          <Link href={`/${locale}`} className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-brand-indigo to-brand-violet flex items-center justify-center text-white font-bold shadow-lg shadow-indigo-500/30">
              O
            </div>
            <span className="font-bold text-lg tracking-tight">OmborPro</span>
          </Link>
        ) : (
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-brand-indigo to-brand-violet flex items-center justify-center text-white font-bold mx-auto shadow-lg shadow-indigo-500/30">
            O
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="p-1.5 rounded-lg hover:bg-white/10 transition-colors"
          aria-label={collapsed ? 'Kengaytirish' : 'Yig\'ish'}
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-5 scrollbar-thin">
        {groups.map((g) => (
          <div key={g.label}>
            {!collapsed && (
              <p className="px-3 mb-2 text-[10px] font-bold text-muted-foreground uppercase tracking-[0.1em]">
                {g.label}
              </p>
            )}
            <div className="space-y-1">
              {g.items.map((item) => {
                const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={collapsed ? item.name : undefined}
                    className={`relative flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 ${
                      isActive
                        ? 'bg-gradient-to-r from-brand-indigo/20 to-brand-violet/10 text-brand-indigo font-semibold shadow-sm'
                        : 'text-muted-foreground hover:bg-white/5 hover:text-foreground'
                    } ${collapsed ? 'justify-center' : ''}`}
                  >
                    {isActive && (
                      <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 rounded-r-full bg-brand-indigo" />
                    )}
                    <Icon className="w-5 h-5 flex-shrink-0" />
                    {!collapsed && <span className="text-sm">{item.name}</span>}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {!collapsed && (
        <div className="p-4 border-t border-white/10">
          <div className="glass rounded-xl p-3">
            <p className="text-xs font-semibold mb-1">OmborPro</p>
            <p className="text-[10px] text-muted-foreground">Startup Factory 014/040</p>
          </div>
        </div>
      )}
    </aside>
  );
}
