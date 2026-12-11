import { Download, Filter, History, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { TransactionTypeBadge } from '../components/StatusBadge';
import { useLab } from '../context/LabContext';
import type { TransactionType } from '../types/lab';
import { formatDateTime } from '../utils/date';

const TYPE_OPTIONS: { value: 'ALL' | TransactionType; label: string }[] = [
  { value: 'ALL', label: 'All Transaction Types' },
  { value: 'EQUIPMENT_ADDED', label: 'Equipment Added' },
  { value: 'QUANTITY_INCREASED', label: 'Quantity Increased' },
  { value: 'QUANTITY_DECREASED', label: 'Quantity Decreased' },
  { value: 'EQUIPMENT_ISSUED', label: 'Equipment Issued' },
  { value: 'PARTIAL_RETURN', label: 'Partial Return' },
  { value: 'COMPLETE_RETURN', label: 'Complete Return' },
];

export function TransactionHistoryPage() {
  const { data, loading, error, refreshData } = useLab();
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | TransactionType>('ALL');
  const [dateFilter, setDateFilter] = useState('');

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return data.transactions.filter((tx) => {
      if (typeFilter !== 'ALL' && tx.type !== typeFilter) return false;
      if (dateFilter) {
        const txLocalDate = new Date(tx.createdAt).toLocaleDateString('en-CA');
        if (txLocalDate !== dateFilter) return false;
      }
      if (!q) return true;
      return (
        tx.equipmentName.toLowerCase().includes(q) ||
        tx.equipmentCode.toLowerCase().includes(q) ||
        (tx.rfidUid ?? '').toLowerCase().includes(q) ||
        (tx.studentName ?? '').toLowerCase().includes(q) ||
        (tx.studentId ?? '').toLowerCase().includes(q) ||
        (tx.notes ?? '').toLowerCase().includes(q)
      );
    });
  }, [data.transactions, typeFilter, dateFilter, searchQuery]);

  if (loading) return <LoadingState message="Loading transaction history..." />;
  if (error) return <ErrorState message={error} onRetry={refreshData} />;

  const handleExportCsv = () => {
    const headers = [
      'Timestamp',
      'Type',
      'Equipment Code',
      'Equipment Name',
      'RFID UID',
      'Quantity',
      'Student Name',
      'Student ID',
      'Notes',
    ];
    const rows = filteredTransactions.map((tx) => [
      formatDateTime(tx.createdAt),
      tx.type,
      tx.equipmentCode,
      tx.equipmentName,
      tx.rfidUid ?? '',
      String(tx.quantity),
      tx.studentName ?? '',
      tx.studentId ?? '',
      tx.notes ?? '',
    ]);

    const csv = [headers, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `labassist-transactions-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Filter Controls */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search equipment, student name/ID, RFID UID, or notes..."
              className="w-full rounded-xl border border-slate-200 py-2.5 pr-4 pl-10 text-sm text-[#111B36] focus:border-[#356CF6] focus:ring-3 focus:ring-[#356CF6]/15 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-slate-400" />
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'ALL' | TransactionType)}
              aria-label="Filter by transaction type"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-[#111B36] focus:border-[#356CF6] focus:ring-3 focus:ring-[#356CF6]/15 focus:outline-none"
            >
              {TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            aria-label="Filter by date"
            className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-[#111B36] focus:border-[#356CF6] focus:ring-3 focus:ring-[#356CF6]/15 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          {(searchQuery || typeFilter !== 'ALL' || dateFilter) && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setTypeFilter('ALL');
                setDateFilter('');
              }}
              className="rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            disabled={filteredTransactions.length === 0}
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE8FF] bg-[#EAF2FF] px-4 py-2.5 text-xs font-semibold text-[#111B36] transition hover:bg-[#DCE8FF] disabled:opacity-50"
          >
            <Download className="h-4 w-4 text-[#356CF6]" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Transactions Table */}
      {filteredTransactions.length === 0 ? (
        <EmptyState
          icon={<History className="h-6 w-6" />}
          title="No transactions match your filters"
          description="Try resetting your filters or perform an equipment issue, return, or stock update."
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3.5">Date & Time</th>
                  <th className="px-4 py-3.5">Transaction Type</th>
                  <th className="px-4 py-3.5">Equipment</th>
                  <th className="px-4 py-3.5 text-center">Qty</th>
                  <th className="px-4 py-3.5">Student Details</th>
                  <th className="px-5 py-3.5">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTransactions.map((tx) => (
                  <tr key={tx.id} className="transition hover:bg-[#EAF2FF]/25">
                    <td className="px-5 py-3.5 text-xs whitespace-nowrap text-slate-500">
                      {formatDateTime(tx.createdAt)}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <TransactionTypeBadge type={tx.type} />
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-[#111B36]">{tx.equipmentName}</p>
                      <p className="font-mono text-xs text-slate-400">
                        {tx.equipmentCode}
                        {tx.rfidUid ? ` • ${tx.rfidUid}` : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-center font-bold text-[#111B36]">
                      {tx.quantity}
                    </td>
                    <td className="px-4 py-3.5">
                      {tx.studentName ? (
                        <div>
                          <p className="font-medium text-[#111B36]">{tx.studentName}</p>
                          <p className="font-mono text-xs text-slate-500">{tx.studentId}</p>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">— (Inventory Action)</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">{tx.notes || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
