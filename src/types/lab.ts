export type EquipmentStatus = 'Available' | 'Partially Issued' | 'Out of Stock';

export type IssueRecordStatus = 'Issued' | 'Partially Returned' | 'Returned';

export type ComputedReturnStatus =
  | 'Pending'
  | 'Due Today'
  | 'Overdue'
  | 'Partially Returned'
  | 'Returned';

export type TransactionType =
  | 'EQUIPMENT_ADDED'
  | 'QUANTITY_INCREASED'
  | 'QUANTITY_DECREASED'
  | 'EQUIPMENT_ISSUED'
  | 'PARTIAL_RETURN'
  | 'COMPLETE_RETURN';

export interface Equipment {
  id: string;
  equipmentCode: string;
  name: string;
  category: string;
  rfidUid: string;
  totalQuantity: number;
  availableQuantity: number;
  issuedQuantity: number;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface IssueRecord {
  id: string;
  equipmentId: string;
  equipmentCode: string;
  equipmentName: string;
  rfidUid: string;
  studentName: string;
  studentId: string;
  issuedQuantity: number;
  returnedQuantity: number;
  remainingQuantity: number;
  issueDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  status: IssueRecordStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReturnRecord {
  id: string;
  issueRecordId: string;
  equipmentId: string;
  equipmentCode: string;
  equipmentName: string;
  studentName: string;
  studentId: string;
  returnedQuantity: number;
  returnDate: string; // YYYY-MM-DD
  notes?: string;
  createdAt: string;
}

export interface TransactionRecord {
  id: string;
  type: TransactionType;
  equipmentId: string;
  equipmentCode: string;
  equipmentName: string;
  rfidUid?: string;
  quantity: number;
  studentName?: string;
  studentId?: string;
  issueRecordId?: string;
  notes?: string;
  createdAt: string;
}

export interface DashboardMetrics {
  totalEquipmentTypes: number;
  totalStockQuantity: number;
  availableQuantity: number;
  issuedQuantity: number;
  pendingReturnsCount: number;
  overdueReturnsCount: number;
}

export interface IssueEquipmentInput {
  equipmentId: string;
  studentName: string;
  studentId: string;
  quantity: number;
  issueDate: string;
  dueDate: string;
  notes?: string;
  viaRfid?: boolean;
}

export interface ReturnEquipmentInput {
  issueRecordId: string;
  quantity: number;
  returnDate?: string;
  notes?: string;
  viaRfid?: boolean;
}

export interface AddEquipmentInput {
  equipmentCode: string;
  name: string;
  category: string;
  rfidUid: string;
  totalQuantity: number;
  description?: string;
}

export interface UpdateEquipmentInput {
  id: string;
  equipmentCode: string;
  name: string;
  category: string;
  rfidUid: string;
  totalQuantity: number;
  description?: string;
}

export type RfidMode = 'ISSUE' | 'RETURN';

export interface Esp32RfidScanPayload {
  rfid_uid: string;
  mode: RfidMode;
  device_id: string;
  reader_model: 'RC522';
  timestamp: string;
}

export interface LabDataState {
  equipment: Equipment[];
  issueRecords: IssueRecord[];
  returnRecords: ReturnRecord[];
  transactions: TransactionRecord[];
}
