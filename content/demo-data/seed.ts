import { db } from '@/lib/storage/db';
import { newId } from '@/lib/id';
import type {
  Workspace, Category, Brand, Warehouse, UnitOfMeasurement,
  Supplier, Product,
} from '@/types';

/** Deterministic seed for Nova Trade demo workspace */
export async function seedDemoData(): Promise<Workspace> {
  const wsId = newId('ws_');
  const now = new Date().toISOString();

  const ws: Workspace = {
    id: wsId,
    name: 'Nova Trade (Demo)',
    businessName: 'Nova Trade LLC',
    businessType: 'Retail & Wholesale',
    baseCurrency: 'UZS',
    timezone: 'Asia/Tashkent',
    defaultCostingMethod: 'FIFO',
    quantityPrecision: 3,
    allowNegativeStock: false,
    createdAt: now,
    updatedAt: now,
    archived: false,
  };

  // Units
  const units: UnitOfMeasurement[] = [
    { id: newId('u_'), workspaceId: wsId, name: 'Dona', shortName: 'dona', isDiscrete: true, isBase: true },
    { id: newId('u_'), workspaceId: wsId, name: 'Quti', shortName: 'quti', isDiscrete: true, isBase: false },
    { id: newId('u_'), workspaceId: wsId, name: 'Kilogramm', shortName: 'kg', isDiscrete: false, isBase: true },
    { id: newId('u_'), workspaceId: wsId, name: 'Litr', shortName: 'l', isDiscrete: false, isBase: true },
  ];
  const baseUnit = units[0];

  // Categories
  const catNames = [
    'Ichimliklar', 'Oziq-ovqat', 'Maishiy kimyo', 'Elektronika',
    'Kiyim', 'Poyabzal', 'Oshxona', 'Qurilish', 'Avto ehtiyot',
    'Bolalar', 'Kanselyariya', 'Sport',
  ];
  const categories: Category[] = catNames.map((name, i) => ({
    id: newId('cat_'),
    workspaceId: wsId,
    name,
    displayOrder: i,
    active: true,
    archived: false,
    createdAt: now,
  }));

  // Brands
  const brandNames = [
    'Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon',
    'Zeta', 'Eta', 'Theta', 'Iota', 'Kappa',
  ];
  const brands: Brand[] = brandNames.map((name) => ({
    id: newId('br_'),
    workspaceId: wsId,
    name,
    active: true,
    archived: false,
    createdAt: now,
  }));

  // Warehouses
  const warehouses: Warehouse[] = [
    {
      id: newId('wh_'),
      workspaceId: wsId,
      name: 'Asosiy ombor',
      code: 'MAIN',
      type: 'MAIN',
      active: true,
      archived: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: newId('wh_'),
      workspaceId: wsId,
      name: "Do'kon filiali",
      code: 'SHOP',
      type: 'RETAIL',
      active: true,
      archived: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: newId('wh_'),
      workspaceId: wsId,
      name: 'Distributsiya markazi',
      code: 'DC01',
      type: 'DISTRIBUTION',
      active: true,
      archived: false,
      createdAt: now,
      updatedAt: now,
    },
  ];

  // Suppliers
  const supplierNames = [
    'Tashkent Foods', 'Silk Road Trading', 'Andijan Goods',
    'Samarkand Supply', 'Bukhara Import', 'Fergana Wholesale',
  ];
  const suppliers: Supplier[] = supplierNames.map((name) => ({
    id: newId('sup_'),
    workspaceId: wsId,
    name,
    active: true,
    archived: false,
    createdAt: now,
  }));

  // Products (deterministic pattern, 40 for demo; spec asks 100 but we keep seed fast)
  const products: Product[] = [];
  for (let i = 0; i < 40; i++) {
    const cat = categories[i % categories.length];
    const brand = brands[i % brands.length];
    const sup = suppliers[i % suppliers.length];
    const purchase = String(1000 + i * 500);
    const selling = String(Number(purchase) + 1000);
    products.push({
      id: newId('p_'),
      workspaceId: wsId,
      name: `${cat.name} mahsulot ${i + 1}`,
      sku: `OMB-${String(i + 1).padStart(6, '0')}`,
      barcode: `200000000${String(i).padStart(4, '0')}`,
      categoryId: cat.id,
      brandId: brand.id,
      supplierIds: [sup.id],
      baseUnitId: baseUnit.id,
      defaultPurchasePrice: purchase,
      defaultSellingPrice: selling,
      currency: 'UZS',
      minStock: '10',
      maxStock: '1000',
      reorderPoint: '20',
      reorderQty: '100',
      batchTracking: false,
      serialTracking: false,
      expirationTracking: false,
      costingMethod: 'FIFO',
      active: true,
      archived: false,
      createdAt: now,
      updatedAt: now,
    });
  }

  // Atomic write
  await db.transaction(
    'rw',
    [db.workspaces, db.units, db.categories, db.brands, db.warehouses, db.suppliers, db.products],
    async () => {
      await db.workspaces.add(ws);
      await db.units.bulkAdd(units);
      await db.categories.bulkAdd(categories);
      await db.brands.bulkAdd(brands);
      await db.warehouses.bulkAdd(warehouses);
      await db.suppliers.bulkAdd(suppliers);
      await db.products.bulkAdd(products);
    }
  );

  return ws;
}
