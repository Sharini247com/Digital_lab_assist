import type { ComputedReturnStatus, Equipment, EquipmentStatus, IssueRecord } from '../types/lab';

/**
 * Returns local calendar date as YYYY-MM-DD.
 */
export function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Adds a number of days to a YYYY-MM-DD date string or Date and returns YYYY-MM-DD.
 */
export function addDaysToDate(baseDate: string | Date, days: number): string {
  const d = typeof baseDate === 'string' ? new Date(`${baseDate}T00:00:00`) : new Date(baseDate);
  d.setDate(d.getDate() + days);
  return getLocalDateString(d);
}

/**
 * Calculates days overdue (> 0 if past due date).
 */
export function getDaysOverdue(dueDate: string, todayStr: string = getLocalDateString()): number {
  const due = new Date(`${dueDate}T00:00:00`).getTime();
  const today = new Date(`${todayStr}T00:00:00`).getTime();
  const diffDays = Math.round((today - due) / (1000 * 60 * 60 * 24));
  return Math.max(0, diffDays);
}

/**
 * Automatically computes return status from due date and returned quantities.
 */
export function computeReturnStatus(
  record: Pick<IssueRecord, 'remainingQuantity' | 'returnedQuantity' | 'dueDate'>,
  todayStr: string = getLocalDateString()
): ComputedReturnStatus {
  if (record.remainingQuantity <= 0) {
    return 'Returned';
  }
  if (record.dueDate < todayStr) {
    return 'Overdue';
  }
  if (record.dueDate === todayStr) {
    return 'Due Today';
  }
  if (record.returnedQuantity > 0) {
    return 'Partially Returned';
  }
  return 'Pending';
}

/**
 * Computes equipment availability status.
 */
export function getEquipmentStatus(item: Pick<Equipment, 'availableQuantity' | 'issuedQuantity' | 'totalQuantity'>): EquipmentStatus {
  if (item.availableQuantity <= 0) {
    return 'Out of Stock';
  }
  if (item.issuedQuantity > 0) {
    return 'Partially Issued';
  }
  return 'Available';
}

/**
 * Formats an ISO timestamp for display.
 */
export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Formats a YYYY-MM-DD date for display.
 */
export function formatDate(dateStr: string): string {
  if (!dateStr) return '—';
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}
