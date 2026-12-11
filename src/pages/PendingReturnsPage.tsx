import { AlertTriangle, Clock, PackageCheck, PackagePlus, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { ReturnStatusBadge } from '../components/StatusBadge';
import { useLab } from '../context/LabContext';
import type { ComputedReturnStatus } from '../types/lab';
import {
  computeReturnStatus,
  formatDate,
  getDaysOverdue,
  getLocalDateString,
} from '../utils/date';

type FilterTab = 'ALL_UNRETURNED' | ComputedReturnStatus;

export function PendingReturnsPage() {
  const { data, loading, error, refreshData } = useLab();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<FilterTab>('ALL_UNRETURNED');

  const today = getLocalDateString();

  const enrichedRecords = useMemo(() => {
    return data.issueRecords
      .map((rec) => {
        const computedStatus = computeReturnStatus(rec, today);
        const daysOverdue =
          computedStatus === 'Overdue' ? getDaysOverdue(rec.dueDate, today) : 0;
        return { ...rec, computedStatus, daysOverdue };
      })
      .sort((a, b) => {
        // Overdue first, then Due Today, then earliest due date
        const rank: Record<ComputedReturnStatus, number> = {
          Overdue: 0,
          'Due Today': 1,
          'Partially Returned': 2,
          Pending: 3,
          Returned: 4,
        };
        const rDiff = rank[a.computedStatus] - rank[b.computedStatus];
        if (rDiff !== 0) return rDiff;
        return a.dueDate.localeCompare(b.dueDate);
      });
  }, [data.issueRecords, today]);

  const counts = useMemo(() => {
    const unreturned = enrichedRecords.filter((r) => r.remainingQuantity > 0);
    return {
      ALL_UNRETURNED: unreturned.length,
      Overdue: unreturned.filter((r) => r.computedStatus === 'Overdue').length,
      'Due Today': unreturned.filter((r) => r.computedStatus === 'Due Today').length,
      'Partially Returned': unreturned.filter((r) => r.computedStatus === 'Partially Returned')
        .length,
      Pending: unreturned.filter((r) => r.computedStatus === 'Pending').length,
      Returned: enrichedRecords.filter((r) => r.computedStatus === 'Returned').length,
    };
  }, [enrichedRecords]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedRecords.filter((rec) => {
      if (activeTab === 'ALL_UNRETURNED') {
        if (rec.remainingQuantity <= 0) return false;
      } else if (rec.computedStatus !== activeTab) {
        return false;
      }

      if (!q) return true;
      return (
        rec.studentName.toLowerCase().includes(q) ||
        rec.studentId.toLowerCase().includes(q) ||
        rec.equipmentName.toLowerCase().includes(q) ||
        rec.equipmentCode.toLowerCase().includes(q)
      );
    });
  }, [enrichedRecords, activeTab, searchQuery]);

  if (loading) return <LoadingState message="Loading pending and overdue returns..." />;
  if (error) return <ErrorState message={error} onRetry={refreshData} />;

  const tabs: { key: FilterTab; label: string; count: number; danger?: boolean }[] = [
    { key: 'ALL_UNRETURNED', label: 'All Unreturned', count: counts.ALL_UNRETURNED },
    { key: 'Overdue', label: 'Overdue', count: counts.Overdue, danger: true },
    { key: 'Due Today', label: 'Due Today', count: counts['Due Today'] },
    { key: 'Partially Returned', label: 'Partially Returned', count: counts['Partially Returned'] },
    { key: 'Pending', label: 'Pending', count: counts.Pending },
    { key: 'Returned', label: 'Returned', count: counts.Returned },
  ];

  return (
    <div className="space-y-6">
      {/* Overdue Alert Banner */}
      {counts.Overdue > 0 && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-rose-900">
                {counts.Overdue} Overdue Equipment Return{counts.Overdue > 1 ? 's' : ''} Detected
              </h2>
              <p className="text-xs text-rose-700">
                Records past their expected return date are automatically flagged and highlighted
                below.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('Overdue')}
            className="shrink-0 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
          >
            Focus Overdue ({counts.Overdue})
          </button>
        </div>
      )}

      {/* Status Tabs & Search */}
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap gap-2">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                  isActive
                    ? tab.danger
                      ? 'border-rose-600 bg-rose-600 text-white'
                      : 'border-[#356CF6] bg-[#356CF6] text-white'
                    : tab.danger && tab.count > 0
                      ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-[#EAF2FF] hover:text-[#111B36]'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[11px] ${
                    isActive ? 'bg-white/20 text-white' : 'bg-white text-slate-700'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter by student name, student ID, or equipment..."
            className="w-full rounded-xl border border-slate-200 py-2.5 pr-4 pl-10 text-sm text-[#111B36] focus:border-[#356CF6] focus:ring-3 focus:ring-[#356CF6]/15 focus:outline-none"
          />
        </div>
      </div>

      {/* Table */}
      {filteredRecords.length === 0 ? (
        <EmptyState
          icon={activeTab === 'ALL_UNRETURNED' ? <PackageCheck className="h-6 w-6" /> : <Clock className="h-6 w-6" />}
          title={
            activeTab === 'ALL_UNRETURNED'
              ? 'No pending returns'
              : `No "${activeTab}" records found`
          }
          description="All matching laboratory equipment returns are up to date."
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3.5">Student Name</th>
                  <th className="px-4 py-3.5">Student ID</th>
                  <th className="px-4 py-3.5">Equipment</th>
                  <th className="px-4 py-3.5 text-center">Issued</th>
                  <th className="px-4 py-3.5 text-center">Returned</th>
                  <th className="px-4 py-3.5 text-center">Remaining</th>
                  <th className="px-4 py-3.5">Issue Date</th>
                  <th className="px-4 py-3.5">Due Date</th>
                  <th className="px-4 py-3.5">Return Status</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRecords.map((rec) => {
                  const isOverdue = rec.computedStatus === 'Overdue';
                  return (
                    <tr
                      key={rec.id}
                      className={`transition ${
                        isOverdue
                          ? 'border-l-4 border-l-rose-500 bg-rose-50/55 hover:bg-rose-50/85'
                          : 'hover:bg-[#EAF2FF]/25'
                      }`}
                    >
                      <td className="px-5 py-4 font-semibold text-[#111B36]">{rec.studentName}</td>
                      <td className="px-4 py-4 font-mono text-xs text-slate-600">
                        {rec.studentId}
                      </td>
                      <td className="px-4 py-4">
                        <p className="font-semibold text-[#111B36]">{rec.equipmentName}</p>
                        <p className="font-mono text-xs text-slate-400">{rec.equipmentCode}</p>
                      </td>
                      <td className="px-4 py-4 text-center font-medium text-slate-700">
                        {rec.issuedQuantity}
                      </td>
                      <td className="px-4 py-4 text-center font-medium text-emerald-700">
                        {rec.returnedQuantity}
                      </td>
                      <td className="px-4 py-4 text-center">
                        <span
                          className={`inline-flex min-w-8 items-center justify-center rounded-lg px-2 py-0.5 font-bold ${
                            rec.remainingQuantity > 0
                              ? 'bg-[#EAF2FF] text-[#356CF6]'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {rec.remainingQuantity}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-xs whitespace-nowrap text-slate-600">
                        {formatDate(rec.issueDate)}
                      </td>
                      <td className="px-4 py-4 text-xs whitespace-nowrap">
                        <span className={isOverdue ? 'font-bold text-rose-700' : 'text-slate-600'}>
                          {formatDate(rec.dueDate)}
                        </span>
                        {isOverdue && (
                          <span className="mt-0.5 block text-[11px] font-semibold text-rose-600">
                            {rec.daysOverdue} day{rec.daysOverdue > 1 ? 's' : ''} overdue
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <ReturnStatusBadge status={rec.computedStatus} />
                      </td>
                      <td className="px-5 py-4 text-right whitespace-nowrap">
                        {rec.remainingQuantity > 0 ? (
                          <Link
                            to={`/return?recordId=${rec.id}`}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#356CF6] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#2557D6]"
                          >
                            <PackagePlus className="h-3.5 w-3.5" />
                            Return
                          </Link>
                        ) : (
                          <span className="text-xs font-medium text-emerald-700">Completed</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
