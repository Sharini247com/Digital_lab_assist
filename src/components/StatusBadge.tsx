import type { ComputedReturnStatus, EquipmentStatus, TransactionType } from '../types/lab';

export function EquipmentStatusBadge({ status }: { status: EquipmentStatus }) {
  const styles: Record<EquipmentStatus, string> = {
    Available: 'bg-[#EAF2FF] text-[#356CF6] border-[#DCE8FF]',
    'Partially Issued': 'bg-amber-50 text-amber-700 border-amber-200',
    'Out of Stock': 'bg-rose-50 text-rose-700 border-rose-200',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${styles[status]}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          status === 'Available'
            ? 'bg-[#356CF6]'
            : status === 'Partially Issued'
              ? 'bg-amber-500'
              : 'bg-rose-500'
        }`}
      />
      {status}
    </span>
  );
}

export function ReturnStatusBadge({ status }: { status: ComputedReturnStatus }) {
  const styles: Record<ComputedReturnStatus, string> = {
    Pending: 'bg-[#EAF2FF] text-[#356CF6] border-[#DCE8FF]',
    'Due Today': 'bg-amber-50 text-amber-700 border-amber-200',
    Overdue: 'bg-rose-50 text-rose-700 border-rose-200 font-semibold',
    'Partially Returned': 'bg-indigo-50 text-indigo-700 border-indigo-200',
    Returned: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${styles[status]}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          status === 'Pending'
            ? 'bg-[#356CF6]'
            : status === 'Due Today'
              ? 'bg-amber-500'
              : status === 'Overdue'
                ? 'bg-rose-600'
                : status === 'Partially Returned'
                  ? 'bg-indigo-500'
                  : 'bg-emerald-500'
        }`}
      />
      {status}
    </span>
  );
}

const TX_META: Record<TransactionType, { label: string; classes: string }> = {
  EQUIPMENT_ADDED: {
    label: 'Equipment Added',
    classes: 'bg-[#EAF2FF] text-[#356CF6] border-[#DCE8FF]',
  },
  QUANTITY_INCREASED: {
    label: 'Stock Increased',
    classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  QUANTITY_DECREASED: {
    label: 'Stock Decreased',
    classes: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  EQUIPMENT_ISSUED: {
    label: 'Issued',
    classes: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  PARTIAL_RETURN: {
    label: 'Partial Return',
    classes: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  COMPLETE_RETURN: {
    label: 'Complete Return',
    classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
};

export function TransactionTypeBadge({ type }: { type: TransactionType }) {
  const meta = TX_META[type];
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${meta.classes}`}
    >
      {meta.label}
    </span>
  );
}
