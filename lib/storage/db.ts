import Dexie, { Table } from 'dexie';
import type {
  Workspace, Product, ProductVariant, Category, Brand,
  UnitOfMeasurement, UnitConversion, Warehouse, WarehouseLocation,
  StockMovement, StockReceipt, StockIssue, WarehouseTransfer,
  Supplier, PurchaseOrder, ProductBatch, SerialNumber,
  InventoryCostLayer, CostAllocation, StockReservation,
  InventoryCount, InventoryAdjustment, InventoryWriteOff,
  CustomerReturn, SupplierReturn, Attachment, Notification,
  ActivityRecord, SavedView,
} from '@/types';

export class OmborDB extends Dexie {
  workspaces!: Table<Workspace, string>;
  products!: Table<Product, string>;
  variants!: Table<ProductVariant, string>;
  categories!: Table<Category, string>;
  brands!: Table<Brand, string>;
  units!: Table<UnitOfMeasurement, string>;
  unitConversions!: Table<UnitConversion, string>;
  warehouses!: Table<Warehouse, string>;
  locations!: Table<WarehouseLocation, string>;
  movements!: Table<StockMovement, string>;
  receipts!: Table<StockReceipt, string>;
  issues!: Table<StockIssue, string>;
  transfers!: Table<WarehouseTransfer, string>;
  suppliers!: Table<Supplier, string>;
  purchaseOrders!: Table<PurchaseOrder, string>;
  batches!: Table<ProductBatch, string>;
  serials!: Table<SerialNumber, string>;
  costLayers!: Table<InventoryCostLayer, string>;
  costAllocations!: Table<CostAllocation, string>;
  reservations!: Table<StockReservation, string>;
  counts!: Table<InventoryCount, string>;
  adjustments!: Table<InventoryAdjustment, string>;
  writeOffs!: Table<InventoryWriteOff, string>;
  customerReturns!: Table<CustomerReturn, string>;
  supplierReturns!: Table<SupplierReturn, string>;
  attachments!: Table<Attachment, string>;
  notifications!: Table<Notification, string>;
  activity!: Table<ActivityRecord, string>;
  savedViews!: Table<SavedView, string>;

  constructor() {
    super('omborpro');
    this.version(1).stores({
      workspaces: 'id, name, createdAt',
      products: 'id, workspaceId, sku, barcode, categoryId, brandId, active, archived',
      variants: 'id, productId, workspaceId, sku, barcode',
      categories: 'id, workspaceId, parentId, name',
      brands: 'id, workspaceId, name',
      units: 'id, workspaceId',
      unitConversions: 'id, workspaceId, fromUnitId, toUnitId',
      warehouses: 'id, workspaceId, code, active',
      locations: 'id, workspaceId, warehouseId, parentId, code',
      movements: 'id, workspaceId, productId, warehouseId, batchId, type, status, movementDate',
      receipts: 'id, workspaceId, warehouseId, supplierId, status, receiptDate',
      issues: 'id, workspaceId, warehouseId, status, issueDate',
      transfers: 'id, workspaceId, sourceWarehouseId, destWarehouseId, status',
      suppliers: 'id, workspaceId, name',
      purchaseOrders: 'id, workspaceId, supplierId, status, orderDate',
      batches: 'id, workspaceId, productId, batchNumber, expirationDate, status',
      serials: 'id, workspaceId, productId, serial, status',
      costLayers: 'id, workspaceId, productId, warehouseId, batchId, remainingQty',
      costAllocations: 'id, workspaceId, issueMovementId, costLayerId',
      reservations: 'id, workspaceId, productId, warehouseId, status',
      counts: 'id, workspaceId, warehouseId, status',
      adjustments: 'id, workspaceId, productId, warehouseId, status',
      writeOffs: 'id, workspaceId, productId, warehouseId, status',
      customerReturns: 'id, workspaceId, productId, status',
      supplierReturns: 'id, workspaceId, productId, status',
      attachments: 'id, workspaceId, entityType, entityId',
      notifications: 'id, workspaceId, read, dismissed, createdAt',
      activity: 'id, workspaceId, entityType, entityId, timestamp',
      savedViews: 'id, workspaceId, entityType',
    });
  }
}

export const db = new OmborDB();
