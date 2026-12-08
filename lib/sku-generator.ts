import { db } from '@/lib/storage/db';

export interface SkuPattern {
  prefix: string;
  padding: number;
}

export async function generateSku(
  workspaceId: string,
  pattern: SkuPattern = { prefix: 'OMB-', padding: 6 }
): Promise<string> {
  const existing = await db.products
    .where({ workspaceId })
    .filter((p) => p.sku.startsWith(pattern.prefix))
    .toArray();

  const nums = existing
    .map((p) => parseInt(p.sku.slice(pattern.prefix.length).replace(/\D/g, ''), 10))
    .filter((n) => Number.isFinite(n));

  const next = (nums.length ? Math.max(...nums) : 0) + 1;
  return `${pattern.prefix}${String(next).padStart(pattern.padding, '0')}`;
}
