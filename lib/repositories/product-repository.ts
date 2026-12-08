import { db } from '@/lib/storage/db';
import type { Product } from '@/types';
import { newId } from '@/lib/id';

export const productRepo = {
  async list(workspaceId: string): Promise<Product[]> {
    return db.products.where('workspaceId').equals(workspaceId).toArray();
  },

  async byId(id: string): Promise<Product | undefined> {
    return db.products.get(id);
  },

  async byBarcode(workspaceId: string, barcode: string): Promise<Product | undefined> {
    return db.products
      .where({ workspaceId })
      .filter((p) => p.barcode === barcode || (p.additionalBarcodes ?? []).includes(barcode))
      .first();
  },

  async create(data: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>): Promise<Product> {
    const now = new Date().toISOString();
    const p: Product = {
      ...data,
      id: newId('p_'),
      createdAt: now,
      updatedAt: now,
    };
    await db.products.add(p);
    return p;
  },

  async update(id: string, patch: Partial<Product>): Promise<void> {
    await db.products.update(id, { ...patch, updatedAt: new Date().toISOString() });
  },

  async archive(id: string): Promise<void> {
    await db.products.update(id, {
      archived: true,
      active: false,
      updatedAt: new Date().toISOString(),
    });
  },

  async restore(id: string): Promise<void> {
    await db.products.update(id, {
      archived: false,
      active: true,
      updatedAt: new Date().toISOString(),
    });
  },

  async remove(id: string): Promise<void> {
    await db.products.delete(id);
  },

  async skuExists(workspaceId: string, sku: string, excludeId?: string): Promise<boolean> {
    const found = await db.products
      .where({ workspaceId })
      .filter((p) => p.sku === sku && p.id !== excludeId)
      .first();
    return !!found;
  },
};
