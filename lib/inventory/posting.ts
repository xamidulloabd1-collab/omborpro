import { db } from '@/lib/storage/db';
import { newId } from '@/lib/id';
import { D, ZERO } from './quantity';
import { computeBalance } from './stock-engine';
import { allocateFifo } from './fifo-engine';
import { receiveWAC, issueWAC, WACState } from './weighted-average-engine';
import type {
  StockReceipt, StockIssue, StockMovement, Product, InventoryCostLayer,
  WarehouseTransfer,
} from '@/types';

/**
 * Post a stock receipt atomically:
 *  - Creates movements for each line
 *  - Creates FIFO cost layers
 *  - Records activity
 */
export async function postStockReceipt(receiptId: string): Promise<void> {
  await db.transaction(
    'rw',
    [db.receipts, db.movements, db.costLayers, db.products, db.batches, db.activity, db.purchaseOrders],
    async () => {
      const receipt = await db.receipts.get(receiptId);
      if (!receipt) throw new Error('Receipt not found');
      if (receipt.status === 'POSTED') throw new Error('Already posted');

      const now = new Date().toISOString();
      const movements: StockMovement[] = [];
      const layers: InventoryCostLayer[] = [];

      for (const line of receipt.lines) {
        const product = await db.products.get(line.productId);
        if (!product) throw new Error(`Product ${line.productId} not found`);

        const mvId = newId('mv_');
        const unitCost = D(line.unitCost);
        const totalCost = D(line.baseQty).mul(unitCost);

        movements.push({
          id: mvId,
          workspaceId: receipt.workspaceId,
          movementNumber: `${receipt.receiptNumber}-${line.id.slice(-4)}`,
          type: 'RECEIPT',
          productId: line.productId,
          variantId: line.variantId,
          warehouseId: receipt.warehouseId,
          locationId: line.locationId,
          batchId: undefined, // set if batch created below
          serialNumbers: line.serialNumbers,
          enteredQty: line.qty,
          enteredUnitId: line.unitId,
          baseQty: line.baseQty,
          unitCost: unitCost.toString(),
          totalCost: totalCost.toString(),
          currency: product.currency,
          movementDate: receipt.receiptDate,
          linkedDocumentId: receipt.id,
          status: 'POSTED',
          createdAt: now,
          postedAt: now,
        });

        // Create batch if applicable
        let batchId: string | undefined;
        if (line.batchNumber && product.batchTracking) {
          batchId = newId('bt_');
          await db.batches.add({
            id: batchId,
            workspaceId: receipt.workspaceId,
            productId: line.productId,
            variantId: line.variantId,
            batchNumber: line.batchNumber,
            supplierId: receipt.supplierId,
            expirationDate: line.expirationDate,
            receiptDate: receipt.receiptDate,
            originalQty: line.baseQty,
            costPerUnit: unitCost.toString(),
            status: 'ACTIVE',
            createdAt: now,
          });
        }

        // Create cost layer for FIFO
        layers.push({
          id: newId('cl_'),
          workspaceId: receipt.workspaceId,
          productId: line.productId,
          variantId: line.variantId,
          warehouseId: receipt.warehouseId,
          batchId,
          sourceMovementId: mvId,
          acquisitionDate: receipt.receiptDate,
          receiptDate: now,
          originalQty: line.baseQty,
          remainingQty: line.baseQty,
          unitCost: unitCost.toString(),
          currency: product.currency,
        });
      }

      await db.movements.bulkAdd(movements);
      await db.costLayers.bulkAdd(layers);
      await db.receipts.update(receiptId, { status: 'POSTED', postedAt: now });
      await db.activity.add({
        id: newId('act_'),
        workspaceId: receipt.workspaceId,
        entityType: 'stock-receipt',
        entityId: receipt.id,
        action: 'POSTED',
        summary: `Kirim ${receipt.receiptNumber} yozildi`,
        actor: 'local',
        timestamp: now,
      });
    }
  );
}

/**
 * Post a stock issue:
 *  - Validates available stock
 *  - Allocates FIFO cost layers OR weighted average
 *  - Creates issue movements
 *  - Creates cost allocations
 */
export async function postStockIssue(issueId: string): Promise<void> {
  await db.transaction(
    'rw',
    [db.issues, db.movements, db.costLayers, db.costAllocations, db.products, db.activity],
    async () => {
      const issue = await db.issues.get(issueId);
      if (!issue) throw new Error('Issue not found');
      if (issue.status === 'POSTED') throw new Error('Already posted');

      const now = new Date().toISOString();

      for (const line of issue.lines) {
        const product = await db.products.get(line.productId);
        if (!product) throw new Error(`Product ${line.productId} not found`);

        // Validate available stock
        const allMv = await db.movements
          .where({ workspaceId: issue.workspaceId })
          .toArray();
        const balance = computeBalance(allMv, [], {
          productId: line.productId,
          variantId: line.variantId,
          warehouseId: issue.warehouseId,
        });
        if (balance.onHand.lt(D(line.baseQty))) {
          throw new Error(
            `Yetarli qoldiq yo'q: ${product.name}. Mavjud: ${balance.onHand.toString()}, kerak: ${line.baseQty}`
          );
        }

        const mvId = newId('mv_');
        let allocatedCost = ZERO;

        if (product.costingMethod === 'FIFO') {
          const layers = await db.costLayers
            .where({ workspaceId: issue.workspaceId, productId: line.productId, warehouseId: issue.warehouseId })
            .filter((l) => D(l.remainingQty).gt(0))
            .toArray();
          const result = allocateFifo(mvId, line.baseQty, layers);
          allocatedCost = result.totalCost;
          await db.costLayers.bulkPut(result.updatedLayers);
          await db.costAllocations.bulkAdd(result.allocations);
        } else {
          // Weighted average: compute from layers
          const layers = await db.costLayers
            .where({ workspaceId: issue.workspaceId, productId: line.productId, warehouseId: issue.warehouseId })
            .filter((l) => D(l.remainingQty).gt(0))
            .toArray();
          const totalQty = layers.reduce((s, l) => s.add(D(l.remainingQty)), ZERO);
          const totalVal = layers.reduce(
            (s, l) => s.add(D(l.remainingQty).mul(l.unitCost)),
            ZERO
          );
          const st: WACState = { qty: totalQty, value: totalVal };
          const result = issueWAC(st, line.baseQty);
          allocatedCost = result.issueCost;

          // Consume layers proportionally
          let toConsume = D(line.baseQty);
          for (const l of layers.sort(
            (a, b) =>
              new Date(a.acquisitionDate).getTime() -
              new Date(b.acquisitionDate).getTime()
          )) {
            if (toConsume.lte(0)) break;
            const take = DecimalMin(D(l.remainingQty), toConsume);
            await db.costLayers.update(l.id, {
              remainingQty: D(l.remainingQty).sub(take).toString(),
            });
            toConsume = toConsume.sub(take);
          }
        }

        const unitCost = D(line.baseQty).isZero()
          ? ZERO
          : allocatedCost.div(line.baseQty);

        await db.movements.add({
          id: mvId,
          workspaceId: issue.workspaceId,
          movementNumber: `${issue.issueNumber}-${line.id.slice(-4)}`,
          type: 'ISSUE',
          productId: line.productId,
          variantId: line.variantId,
          warehouseId: issue.warehouseId,
          locationId: line.locationId,
          batchId: line.batchId,
          serialNumbers: line.serialNumbers,
          enteredQty: line.qty,
          enteredUnitId: line.unitId,
          baseQty: line.baseQty,
          unitCost: unitCost.toString(),
          totalCost: allocatedCost.toString(),
          currency: product.currency,
          movementDate: issue.issueDate,
          linkedDocumentId: issue.id,
          status: 'POSTED',
          createdAt: now,
          postedAt: now,
        });
      }

      await db.issues.update(issueId, { status: 'POSTED', postedAt: now });
      await db.activity.add({
        id: newId('act_'),
        workspaceId: issue.workspaceId,
        entityType: 'stock-issue',
        entityId: issue.id,
        action: 'POSTED',
        summary: `Chiqim ${issue.issueNumber} yozildi`,
        actor: 'local',
        timestamp: now,
      });
    }
  );
}

function DecimalMin(a: import('decimal.js').default, b: import('decimal.js').default) {
  return a.lt(b) ? a : b;
}
