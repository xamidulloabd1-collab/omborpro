import { db } from '@/lib/storage/db';
import { newId } from '@/lib/id';
import { D, ZERO } from './quantity';
import { computeBalance } from './stock-engine';
import type { WarehouseTransfer, StockMovement } from '@/types';

export async function dispatchTransfer(transferId: string): Promise<void> {
  await db.transaction('rw', [db.transfers, db.movements, db.activity], async () => {
    const transfer = await db.transfers.get(transferId);
    if (!transfer) throw new Error('Transfer topilmadi');
    if (transfer.status === 'IN_TRANSIT' || transfer.status === 'RECEIVED') throw new Error('Allaqachon yuborilgan');

    const now = new Date().toISOString();

    for (const line of transfer.lines) {
      const allMv = await db.movements.where({ workspaceId: transfer.workspaceId }).toArray();
      const balance = computeBalance(allMv, [], {
        productId: line.productId, variantId: line.variantId, warehouseId: transfer.sourceWarehouseId,
      });
      if (balance.onHand.lt(D(line.baseQty))) {
        throw new Error(`Yetarli qoldiq yo'q. Mavjud: ${balance.onHand.toString()}, kerak: ${line.baseQty}`);
      }

      const mvId = newId('mv_');
      await db.movements.add({
        id: mvId,
        workspaceId: transfer.workspaceId,
        movementNumber: `${transfer.transferNumber}-OUT-${line.id.slice(-4)}`,
        type: 'TRANSFER_DISPATCH',
        productId: line.productId,
        variantId: line.variantId,
        warehouseId: transfer.sourceWarehouseId,
        locationId: line.sourceLocationId,
        batchId: line.batchId,
        serialNumbers: line.serialNumbers,
        enteredQty: line.qty,
        enteredUnitId: line.unitId,
        baseQty: line.baseQty,
        unitCost: '0',
        totalCost: '0',
        currency: 'UZS',
        movementDate: transfer.transferDate,
        linkedDocumentId: transfer.id,
        status: 'POSTED',
        createdAt: now,
        postedAt: now,
      });
    }

    await db.transfers.update(transferId, {
      status: 'IN_TRANSIT',
      dispatchDate: now,
    });

    await db.activity.add({
      id: newId('act_'), workspaceId: transfer.workspaceId,
      entityType: 'transfer', entityId: transfer.id,
      action: 'DISPATCHED', summary: `Transfer ${transfer.transferNumber} yuborildi`,
      actor: 'local', timestamp: now,
    });
  });
}

export async function receiveTransfer(transferId: string): Promise<void> {
  await db.transaction('rw', [db.transfers, db.movements, db.activity], async () => {
    const transfer = await db.transfers.get(transferId);
    if (!transfer) throw new Error('Transfer topilmadi');
    if (transfer.status !== 'IN_TRANSIT' && transfer.status !== 'PARTIALLY_RECEIVED') throw new Error('Transfer yuborilmagan');

    const now = new Date().toISOString();

    for (const line of transfer.lines) {
      const remaining = D(line.baseQty).sub(D(line.receivedQty ?? '0'));
      if (remaining.lte(0)) continue;

      await db.movements.add({
        id: newId('mv_'),
        workspaceId: transfer.workspaceId,
        movementNumber: `${transfer.transferNumber}-IN-${line.id.slice(-4)}`,
        type: 'TRANSFER_RECEIPT',
        productId: line.productId,
        variantId: line.variantId,
        warehouseId: transfer.destWarehouseId,
        locationId: line.destLocationId,
        batchId: line.batchId,
        serialNumbers: line.serialNumbers,
        enteredQty: remaining.toString(),
        enteredUnitId: line.unitId,
        baseQty: remaining.toString(),
        unitCost: '0',
        totalCost: '0',
        currency: 'UZS',
        movementDate: now,
        linkedDocumentId: transfer.id,
        status: 'POSTED',
        createdAt: now,
        postedAt: now,
      });

      line.receivedQty = line.baseQty;
    }

    await db.transfers.update(transferId, {
      status: 'RECEIVED',
      receiptDate: now,
      lines: transfer.lines,
    });

    await db.activity.add({
      id: newId('act_'), workspaceId: transfer.workspaceId,
      entityType: 'transfer', entityId: transfer.id,
      action: 'RECEIVED', summary: `Transfer ${transfer.transferNumber} qabul qilindi`,
      actor: 'local', timestamp: now,
    });
  });
}
