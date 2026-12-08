export type ID = string;
export type ISODate = string;
export type Currency = string;
export type Decimal = string;

export type CostingMethod = 'FIFO' | 'WEIGHTED_AVERAGE';
export type StockStatus =
  | 'IN_STOCK' | 'LOW' | 'OUT' | 'RESERVED' | 'OVERSTOCK'
  | 'IN_TRANSIT' | 'EXPIRING' | 'EXPIRED' | 'QUARANTINED' | 'DAMAGED';

export type MovementType =
  | 'OPENING' | 'RECEIPT' | 'ISSUE'
  | 'TRANSFER_DISPATCH' | 'TRANSFER_RECEIPT'
  | 'LOCATION_MOVE' | 'CUSTOMER_RETURN' | 'SUPPLIER_RETURN'
  | 'ADJUSTMENT_POSITIVE' | 'ADJUSTMENT_NEGATIVE'
  | 'WRITE_OFF' | 'REVERSAL';

export type MovementStatus = 'DRAFT' | 'PENDING' | 'POSTED' | 'REVERSED' | 'CANCELLED';

export interface Workspace {
  id: ID; name: string; businessName: string; businessType: string;
  logo?: string; baseCurrency: Currency; timezone: string;
  defaultCostingMethod: CostingMethod; quantityPrecision: number;
  allowNegativeStock: boolean;
  createdAt: ISODate; updatedAt: ISODate; archived: boolean;
}

export interface AppSettings {
  workspaceId: ID; language: 'uz' | 'ru' | 'en';
  theme: 'light' | 'dark' | 'system';
  defaultWarehouseId?: ID; onboardingComplete: boolean;
}

export interface Product {
  id: ID; workspaceId: ID;
  name: string; nameRu?: string; nameEn?: string;
  description?: string;
  sku: string; barcode?: string; additionalBarcodes?: string[];
  categoryId?: ID; brandId?: ID; supplierIds?: ID[];
  baseUnitId: ID; purchaseUnitId?: ID; salesUnitId?: ID;
  defaultPurchasePrice: Decimal; defaultSellingPrice: Decimal; currency: Currency;
  minStock: Decimal; maxStock: Decimal; reorderPoint: Decimal; reorderQty: Decimal;
  batchTracking: boolean; serialTracking: boolean; expirationTracking: boolean;
  costingMethod: CostingMethod;
  weight?: number; dimensions?: { l: number; w: number; h: number };
  tags?: string[]; notes?: string;
  imageIds?: ID[];
  active: boolean; archived: boolean;
  createdAt: ISODate; updatedAt: ISODate;
}

export interface ProductVariant {
  id: ID; productId: ID; workspaceId: ID;
  sku: string; barcode?: string;
  attributes: Record<string, string>;
  purchasePrice?: Decimal; sellingPrice?: Decimal;
  imageIds?: ID[];
  active: boolean; createdAt: ISODate;
}

export interface Category {
  id: ID; workspaceId: ID; name: string; parentId?: ID;
  description?: string; color?: string; icon?: string; imageId?: ID;
  displayOrder: number; active: boolean; archived: boolean; createdAt: ISODate;
}

export interface Brand {
  id: ID; workspaceId: ID; name: string; logoId?: ID;
  description?: string; website?: string; country?: string;
  active: boolean; archived: boolean; createdAt: ISODate;
}

export interface UnitOfMeasurement {
  id: ID; workspaceId: ID; name: string; shortName: string;
  isDiscrete: boolean; isBase: boolean;
}

export interface UnitConversion {
  id: ID; workspaceId: ID; fromUnitId: ID; toUnitId: ID; factor: Decimal;
}

export type WarehouseType = 'MAIN' | 'RETAIL' | 'DISTRIBUTION' | 'PRODUCTION' | 'RETURNS' | 'DAMAGED' | 'OTHER';

export interface Warehouse {
  id: ID; workspaceId: ID; name: string; code: string; type: WarehouseType;
  address?: string; responsiblePerson?: string; phone?: string;
  description?: string; color?: string;
  active: boolean; archived: boolean;
  createdAt: ISODate; updatedAt: ISODate;
}

export type LocationType = 'ZONE' | 'AISLE' | 'RACK' | 'SHELF' | 'BIN';

export interface WarehouseLocation {
  id: ID; workspaceId: ID; warehouseId: ID; parentId?: ID;
  code: string; name: string; type: LocationType; capacity?: number;
  description?: string; active: boolean; archived: boolean;
}

export interface StockMovement {
  id: ID; workspaceId: ID; movementNumber: string; type: MovementType;
  productId: ID; variantId?: ID; warehouseId: ID; locationId?: ID;
  batchId?: ID; serialNumbers?: string[];
  enteredQty: Decimal; enteredUnitId: ID; baseQty: Decimal;
  unitCost: Decimal; totalCost: Decimal; currency: Currency;
  movementDate: ISODate; reference?: string; linkedDocumentId?: ID;
  status: MovementStatus; notes?: string;
  createdAt: ISODate; postedAt?: ISODate; reversedAt?: ISODate;
}

export interface StockReceiptLine {
  id: ID; productId: ID; variantId?: ID;
  qty: Decimal; unitId: ID; baseQty: Decimal;
  unitCost: Decimal; discount: Decimal; allocatedCost: Decimal;
  batchNumber?: string; expirationDate?: ISODate;
  serialNumbers?: string[]; locationId?: ID;
}

export interface StockReceipt {
  id: ID; workspaceId: ID; receiptNumber: string;
  warehouseId: ID; supplierId?: ID; receiptDate: ISODate;
  reference?: string; purchaseOrderId?: ID;
  lines: StockReceiptLine[];
  notes?: string; status: MovementStatus;
  createdAt: ISODate; postedAt?: ISODate;
}

export interface StockIssueLine {
  id: ID; productId: ID; variantId?: ID;
  qty: Decimal; unitId: ID; baseQty: Decimal;
  batchId?: ID; serialNumbers?: string[]; locationId?: ID;
}

export type IssueReason = 'SALE' | 'INTERNAL' | 'PRODUCTION' | 'SAMPLE' | 'DONATION' | 'OTHER';

export interface StockIssue {
  id: ID; workspaceId: ID; issueNumber: string;
  warehouseId: ID; issueDate: ISODate; reason: IssueReason;
  recipient?: string; reference?: string;
  lines: StockIssueLine[]; notes?: string; status: MovementStatus;
  createdAt: ISODate; postedAt?: ISODate;
}

export type TransferStatus =
  | 'DRAFT' | 'READY' | 'IN_TRANSIT' | 'PARTIALLY_RECEIVED'
  | 'RECEIVED' | 'CANCELLED' | 'DISCREPANCY';

export interface TransferLine {
  id: ID; productId: ID; variantId?: ID;
  qty: Decimal; unitId: ID; baseQty: Decimal;
  batchId?: ID; serialNumbers?: string[];
  sourceLocationId?: ID; destLocationId?: ID;
  receivedQty: Decimal;
}

export interface WarehouseTransfer {
  id: ID; workspaceId: ID; transferNumber: string;
  sourceWarehouseId: ID; destWarehouseId: ID;
  transferDate: ISODate; expectedArrivalDate?: ISODate;
  dispatchDate?: ISODate; receiptDate?: ISODate;
  lines: TransferLine[];
  notes?: string; status: TransferStatus;
  createdAt: ISODate;
}

export interface Supplier {
  id: ID; workspaceId: ID; name: string; companyName?: string;
  contactPerson?: string; phone?: string; email?: string;
  address?: string; website?: string;
  paymentTerms?: string; leadTimeDays?: number; preferredCurrency?: Currency;
  productIds?: ID[]; notes?: string; tags?: string[];
  active: boolean; archived: boolean; createdAt: ISODate;
}

export type POStatus =
  | 'DRAFT' | 'CONFIRMED' | 'SENT' | 'PARTIALLY_RECEIVED'
  | 'RECEIVED' | 'CLOSED' | 'CANCELLED';

export interface PurchaseOrderLine {
  id: ID; productId: ID; variantId?: ID;
  orderedQty: Decimal; unitId: ID; unitPrice: Decimal; discount: Decimal;
  receivedQty: Decimal; cancelledQty: Decimal;
}

export interface PurchaseOrder {
  id: ID; workspaceId: ID; poNumber: string;
  supplierId: ID; destWarehouseId: ID;
  orderDate: ISODate; expectedDeliveryDate?: ISODate;
  currency: Currency; lines: PurchaseOrderLine[];
  taxAmount: Decimal; additionalCost: Decimal;
  notes?: string; terms?: string; status: POStatus;
  createdAt: ISODate; updatedAt: ISODate;
}

export interface ProductBatch {
  id: ID; workspaceId: ID; productId: ID; variantId?: ID;
  batchNumber: string; supplierBatchRef?: string; supplierId?: ID;
  manufacturingDate?: ISODate; expirationDate?: ISODate; receiptDate: ISODate;
  originalQty: Decimal; costPerUnit: Decimal;
  notes?: string; status: 'ACTIVE' | 'QUARANTINED' | 'EXPIRED' | 'WRITTEN_OFF';
  createdAt: ISODate;
}

export type SerialStatus =
  | 'IN_STOCK' | 'RESERVED' | 'IN_TRANSIT' | 'ISSUED'
  | 'RETURNED' | 'QUARANTINED' | 'WRITTEN_OFF';

export interface SerialNumber {
  id: ID; workspaceId: ID; productId: ID; variantId?: ID;
  serial: string; currentWarehouseId?: ID; currentLocationId?: ID;
  acquisitionRef?: ID; status: SerialStatus; createdAt: ISODate;
}

export interface InventoryCostLayer {
  id: ID; workspaceId: ID; productId: ID; variantId?: ID; warehouseId: ID;
  batchId?: ID; sourceMovementId: ID;
  acquisitionDate: ISODate; receiptDate: ISODate;
  originalQty: Decimal; remainingQty: Decimal;
  unitCost: Decimal; currency: Currency;
}

export interface CostAllocation {
  id: ID; workspaceId: ID; issueMovementId: ID; costLayerId: ID;
  qty: Decimal; unitCost: Decimal; totalCost: Decimal;
}

export type ReservationStatus = 'ACTIVE' | 'FULFILLED' | 'RELEASED' | 'EXPIRED' | 'CANCELLED';

export interface StockReservation {
  id: ID; workspaceId: ID; productId: ID; variantId?: ID;
  warehouseId: ID; batchId?: ID;
  qty: Decimal; reference?: string; customer?: string;
  reservationDate: ISODate; expirationDate?: ISODate;
  status: ReservationStatus; createdAt: ISODate;
}

export type CountStatus = 'DRAFT' | 'IN_PROGRESS' | 'REVIEW' | 'COMPLETED' | 'CANCELLED';

export interface InventoryCountLine {
  id: ID; productId: ID; variantId?: ID; batchId?: ID;
  expectedQty: Decimal; countedQty: Decimal; difference: Decimal;
  notes?: string;
}

export interface InventoryCount {
  id: ID; workspaceId: ID; countNumber: string;
  warehouseId: ID; locationId?: ID;
  countDate: ISODate; snapshotDate: ISODate;
  lines: InventoryCountLine[];
  notes?: string; status: CountStatus;
  createdAt: ISODate;
}

export type AdjustmentReason =
  | 'COUNT_DISCREPANCY' | 'DAMAGED' | 'MISSING' | 'FOUND'
  | 'DATA_CORRECTION' | 'OTHER';

export interface InventoryAdjustment {
  id: ID; workspaceId: ID; adjustmentNumber: string;
  productId: ID; variantId?: ID; warehouseId: ID; locationId?: ID; batchId?: ID;
  expectedQty: Decimal; actualQty: Decimal; difference: Decimal;
  reason: AdjustmentReason; costBasis: Decimal;
  date: ISODate; notes?: string; status: MovementStatus;
  createdAt: ISODate;
}

export type WriteOffReason = 'EXPIRED' | 'DAMAGED' | 'LOST' | 'DEFECTIVE' | 'OTHER';

export interface InventoryWriteOff {
  id: ID; workspaceId: ID; writeOffNumber: string;
  warehouseId: ID; productId: ID; variantId?: ID; batchId?: ID;
  qty: Decimal; reason: WriteOffReason; documentId?: ID;
  costImpact: Decimal; date: ISODate; notes?: string; status: MovementStatus;
  createdAt: ISODate;
}

export type ReturnCondition = 'SELLABLE' | 'INSPECTION' | 'DAMAGED' | 'QUARANTINED';

export interface CustomerReturn {
  id: ID; workspaceId: ID; returnNumber: string;
  originalIssueId?: ID; productId: ID; variantId?: ID;
  qty: Decimal; warehouseId: ID; batchId?: ID; serialNumbers?: string[];
  returnDate: ISODate; condition: ReturnCondition;
  reason?: string; notes?: string; status: MovementStatus;
  createdAt: ISODate;
}

export interface SupplierReturn {
  id: ID; workspaceId: ID; returnNumber: string;
  originalReceiptId?: ID; supplierId: ID; productId: ID; variantId?: ID;
  qty: Decimal; warehouseId: ID; batchId?: ID; serialNumbers?: string[];
  returnDate: ISODate; reason?: string; notes?: string; status: MovementStatus;
  createdAt: ISODate;
}

export interface Attachment {
  id: ID; workspaceId: ID; entityType: string; entityId: ID;
  filename: string; mimeType: string; size: number; blob: Blob;
  createdAt: ISODate;
}

export interface Notification {
  id: ID; workspaceId: ID; type: string;
  title: string; message: string;
  entityType?: string; entityId?: ID;
  read: boolean; dismissed: boolean; createdAt: ISODate;
}

export interface ActivityRecord {
  id: ID; workspaceId: ID; entityType: string; entityId: ID;
  action: string; summary: string;
  metadata?: Record<string, unknown>;
  actor: string; timestamp: ISODate;
}

export interface SavedView {
  id: ID; workspaceId: ID; name: string; entityType: string;
  config: Record<string, unknown>; createdAt: ISODate;
}
