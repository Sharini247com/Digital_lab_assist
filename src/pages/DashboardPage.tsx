import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  CheckCircle2,
  Clock,
  History,
  Layers,
  PackageCheck,
  PackageMinus,
  PackagePlus,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import {
  EquipmentStatusBadge,
  ReturnStatusBadge,
  TransactionTypeBadge,
} from '../components/StatusBadge';
import { useLab } from '../context/LabContext';
import {
  computeReturnStatus,
  formatDate,
  formatDateTime,
  getEquipmentStatus,
  getLocalDateString,
} from '../utils/date';

export function DashboardPage() {
  const { data, metrics, loading, error, refreshData } = useLab();

  if (loading) return <LoadingState message="Loading dashboard metrics..." />;
  if (error) return <ErrorState message={error} onRetry={refreshData} />;

  const today = getLocalDateString();

  const pendingRecords = data.issueRecords
    .filter((rec) => rec.remainingQuantity > 0)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 5);

  const recentTransactions = data.transactions.slice(0, 6);

  const statCards = [
    {
      label: 'Total Equipment Types',
      value: metrics.totalEquipmentTypes,
      icon: Layers,
      accent: 'bg-[#EAF2FF] text-[#356CF6]',
      subtext: 'Registered lab items',
    },
    {
      label: 'Total Stock Quantity',
      value: metrics.totalStockQuantity,
      icon: Boxes,
      accent: 'bg-[#EAF2FF] text-[#111B36]',
      subtext: 'All units across lab',
    },
    {
      label: 'Available Quantity',
      value: metrics.availableQuantity,
      icon: CheckCircle2,
      accent: 'bg-emerald-50 text-emerald-600',
      subtext: 'Ready to be issued',
    },
    {
      label: 'Issued Quantity',
      value: metrics.issuedQuantity,
      icon: PackageMinus,
      accent: 'bg-amber-50 text-amber-600',
      subtext: 'Currently with students',
    },
    {
      label: 'Pending Returns',
      value: metrics.pendingReturnsCount,
      icon: Clock,
      accent: 'bg-[#EAF2FF] text-[#356CF6]',
      subtext: 'Active issue records',
    },
    {
      label: 'Overdue Returns',
      value: metrics.overdueReturnsCount,
      icon: AlertTriangle,
      accent:
        metrics.overdueReturnsCount > 0
          ? 'bg-rose-50 text-rose-600'
          : 'bg-slate-100 text-slate-500',
      subtext:
        metrics.overdueReturnsCount > 0 ? 'Requires immediate follow-up' : 'All within due date',
      highlightDanger: metrics.overdueReturnsCount > 0,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Quick Action Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#DCE8FF] bg-white p-5 shadow-xs sm:flex-row sm:items-center">
        <div>
          <span className="inline-flex items-center rounded-full bg-[#EAF2FF] px-2.5 py-0.5 text-xs font-semibold text-[#356CF6]">
            Laboratory Operations
          </span>
          <h2 className="mt-1.5 text-lg font-bold text-[#111B36]">
            Quick Issue & Return Actions
          </h2>
          <p className="text-sm text-slate-500">
            Issue lab components to students, log partial or full returns, or simulate an RFID scan.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/issue"
            className="inline-flex items-center gap-2 rounded-xl bg-[#356CF6] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:-translate-y-0.5 hover:bg-[#2557D6]"
          >
            <PackageMinus className="h-4 w-4" />
            Issue Equipment
          </Link>
          <Link
            to="/return"
            className="inline-flex items-center gap-2 rounded-xl border border-[#DCE8FF] bg-[#EAF2FF] px-4 py-2.5 text-sm font-semibold text-[#111B36] transition hover:-translate-y-0.5 hover:bg-[#DCE8FF]"
          >
            <PackagePlus className="h-4 w-4 text-[#356CF6]" />
            Return Equipment
          </Link>
        </div>
      </div>

      {/* 6 KPI Metric Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className={`rounded-2xl border bg-white p-5 shadow-xs transition hover:shadow-md ${
                card.highlightDanger ? 'border-rose-200 bg-rose-50/20' : 'border-slate-200'
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
                    {card.label}
                  </p>
                  <p
                    className={`mt-2 font-display text-3xl font-bold ${
                      card.highlightDanger ? 'text-rose-600' : 'text-[#111B36]'
                    }`}
                  >
                    {card.value}
                  </p>
                </div>
                <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${card.accent}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-3 text-xs text-slate-500">{card.subtext}</p>
            </div>
          );
        })}
      </section>

      {/* Main Overview Grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Equipment Availability Overview */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs xl:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-base font-bold text-[#111B36]">
                Equipment Availability Overview
              </h3>
              <p className="text-xs text-slate-500">
                Live stock ratio across laboratory inventory items
              </p>
            </div>
            <Link
              to="/inventory"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#356CF6] hover:underline"
            >
              Manage Inventory
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {data.equipment.length === 0 ? (
            <div className="py-6">
              <EmptyState
                title="No equipment registered"
                description="Add laboratory equipment from the Inventory page to start tracking."
              />
            </div>
          ) : (
            <div className="mt-4 space-y-3.5">
              {data.equipment.map((item) => {
                const ratio =
                  item.totalQuantity > 0
                    ? Math.round((item.availableQuantity / item.totalQuantity) * 100)
                    : 0;
                const status = getEquipmentStatus(item);
                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-slate-100 bg-slate-50/60 p-3 transition hover:border-[#DCE8FF] hover:bg-[#EAF2FF]/30"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="rounded-md bg-[#EAF2FF] px-2 py-0.5 font-mono text-xs font-semibold text-[#356CF6]">
                          {item.equipmentCode}
                        </span>
                        <span className="text-sm font-semibold text-[#111B36]">{item.name}</span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span className="text-xs text-slate-600">
                          <strong className="text-[#111B36]">{item.availableQuantity}</strong> /{' '}
                          {item.totalQuantity} available
                        </span>
                        <EquipmentStatusBadge status={status} />
                      </div>
                    </div>
                    <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          status === 'Out of Stock'
                            ? 'bg-rose-500'
                            : status === 'Partially Issued'
                              ? 'bg-[#356CF6]'
                              : 'bg-emerald-500'
                        }`}
                        style={{ width: `${ratio}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Pending Return Summary */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs xl:col-span-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-base font-bold text-[#111B36]">Pending Return Summary</h3>
              <p className="text-xs text-slate-500">Unreturned equipment sorted by due date</p>
            </div>
            <Link
              to="/pending"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#356CF6] hover:underline"
            >
              View All
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {pendingRecords.length === 0 ? (
            <div className="py-8">
              <EmptyState
                icon={<PackageCheck className="h-6 w-6" />}
                title="All equipment returned"
                description="There are currently no pending or overdue equipment returns."
              />
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {pendingRecords.map((rec) => {
                const status = computeReturnStatus(rec, today);
                const isOverdue = status === 'Overdue';
                return (
                  <div
                    key={rec.id}
                    className={`rounded-xl border p-3.5 transition ${
                      isOverdue
                        ? 'border-rose-200 bg-rose-50/50'
                        : 'border-slate-200 bg-white hover:border-[#DCE8FF]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-[#111B36]">
                          {rec.equipmentName}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-600">
                          {rec.studentName} •{' '}
                          <span className="font-mono text-slate-500">{rec.studentId}</span>
                        </p>
                      </div>
                      <ReturnStatusBadge status={status} />
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
                      <span className="text-slate-500">
                        Remaining:{' '}
                        <strong className="text-[#111B36]">{rec.remainingQuantity}</strong> /{' '}
                        {rec.issuedQuantity} • Due {formatDate(rec.dueDate)}
                      </span>
                      <Link
                        to={`/return?recordId=${rec.id}`}
                        className="font-semibold text-[#356CF6] hover:underline"
                      >
                        Return →
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Recent Transactions Table */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF2FF] text-[#356CF6]">
              <History className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#111B36]">Recent Transactions</h3>
              <p className="text-xs text-slate-500">Latest inventory and issue/return activity</p>
            </div>
          </div>
          <Link
            to="/history"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#356CF6] hover:underline"
          >
            Full History
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {recentTransactions.length === 0 ? (
          <div className="py-8">
            <EmptyState
              title="No transactions recorded yet"
              description="Issue equipment, log returns, or adjust stock to see activity here."
            />
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                  <th className="pb-3 pr-4">Date & Time</th>
                  <th className="pb-3 pr-4">Type</th>
                  <th className="pb-3 pr-4">Equipment</th>
                  <th className="pb-3 pr-4">Qty</th>
                  <th className="pb-3">Student / Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentTransactions.map((tx) => (
                  <tr key={tx.id} className="transition hover:bg-[#EAF2FF]/25">
                    <td className="py-3 pr-4 text-xs whitespace-nowrap text-slate-500">
                      {formatDateTime(tx.createdAt)}
                    </td>
                    <td className="py-3 pr-4 whitespace-nowrap">
                      <TransactionTypeBadge type={tx.type} />
                    </td>
                    <td className="py-3 pr-4">
                      <span className="font-medium text-[#111B36]">{tx.equipmentName}</span>
                      <span className="ml-2 font-mono text-xs text-slate-400">
                        {tx.equipmentCode}
                      </span>
                    </td>
                    <td className="py-3 pr-4 font-semibold text-[#111B36]">{tx.quantity}</td>
                    <td className="py-3 text-xs text-slate-600">
                      {tx.studentName ? (
                        <span>
                          <strong className="text-[#111B36]">{tx.studentName}</strong> ({tx.studentId})
                        </span>
                      ) : (
                        <span>{tx.notes || 'Inventory adjustment'}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
