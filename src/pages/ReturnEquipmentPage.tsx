import {
  AlertCircle,
  CheckCircle2,
  PackageCheck,
  PackagePlus,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { RfidSimulatorPanel } from '../components/RfidSimulatorPanel';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { ReturnStatusBadge } from '../components/StatusBadge';
import { useLab } from '../context/LabContext';
import type { Equipment, IssueRecord } from '../types/lab';
import { computeReturnStatus, formatDate, getLocalDateString } from '../utils/date';

interface ReturnModalProps {
  record: IssueRecord;
  viaRfid: boolean;
  onClose: () => void;
  onConfirm: (result: {
    updatedRecord: IssueRecord;
    updatedEquipment: Equipment;
    qtyReturned: number;
  }) => void;
}

function ProcessReturnModal({ record, viaRfid, onClose, onConfirm }: ReturnModalProps) {
  const { returnEquipment, isSubmitting } = useLab();
  const [returnQty, setReturnQty] = useState(String(record.remainingQuantity));
  const [returnDate, setReturnDate] = useState(getLocalDateString());
  const [notes, setNotes] = useState('');
  const [modalError, setModalError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);

    const parsedQty = Number(returnQty);
    if (!Number.isInteger(parsedQty) || parsedQty <= 0) {
      setModalError('Return quantity must be at least 1.');
      return;
    }
    if (parsedQty > record.remainingQuantity) {
      setModalError(
        `Cannot return ${parsedQty} units. Remaining unreturned quantity is ${record.remainingQuantity}.`
      );
      return;
    }

    try {
      const res = await returnEquipment({
        issueRecordId: record.id,
        quantity: parsedQty,
        returnDate,
        notes,
        viaRfid,
      });
      onConfirm({
        updatedRecord: res.updatedRecord,
        updatedEquipment: res.updatedEquipment,
        qtyReturned: parsedQty,
      });
      onClose();
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Unable to process return.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#111B36]/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h3 className="text-base font-bold text-[#111B36]">Process Equipment Return</h3>
            <p className="text-xs text-slate-500">
              Supports partial or complete return up to {record.remainingQuantity} unit(s).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {modalError && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{modalError}</span>
            </div>
          )}

          <div className="rounded-xl border border-[#DCE8FF] bg-[#EAF2FF]/50 p-3.5 text-xs">
            <p className="font-bold text-[#111B36]">
              {record.equipmentName} ({record.equipmentCode})
            </p>
            <p className="mt-1 text-slate-600">
              Student: <strong>{record.studentName}</strong> ({record.studentId})
            </p>
            <div className="mt-2 flex gap-4 text-slate-600">
              <span>Issued: {record.issuedQuantity}</span>
              <span>Returned: {record.returnedQuantity}</span>
              <span className="font-semibold text-[#356CF6]">
                Remaining: {record.remainingQuantity}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#111B36]">
                Return Quantity *
              </label>
              <input
                type="number"
                required
                min={1}
                max={record.remainingQuantity}
                step={1}
                value={returnQty}
                onChange={(e) => setReturnQty(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-[#111B36] focus:border-[#356CF6] focus:ring-3 focus:ring-[#356CF6]/15 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#111B36]">
                Return Date *
              </label>
              <input
                type="date"
                required
                value={returnDate}
                onChange={(e) => setReturnDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-[#111B36] focus:border-[#356CF6] focus:ring-3 focus:ring-[#356CF6]/15 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setReturnQty('1')}
              className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              Return 1
            </button>
            <button
              type="button"
              onClick={() => setReturnQty(String(record.remainingQuantity))}
              className="rounded-lg border border-[#DCE8FF] bg-[#EAF2FF] px-2.5 py-1 text-xs font-semibold text-[#356CF6] hover:bg-[#DCE8FF]"
            >
              Complete Return ({record.remainingQuantity})
            </button>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#111B36]">
              Condition / Notes (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Returned in working condition"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-[#111B36] focus:border-[#356CF6] focus:ring-3 focus:ring-[#356CF6]/15 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-xl bg-[#356CF6] px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-[#2557D6] disabled:opacity-60"
            >
              {isSubmitting ? 'Processing...' : 'Confirm Return'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ReturnEquipmentPage() {
  const { data, loading, error, refreshData } = useLab();
  const [searchParams, setSearchParams] = useSearchParams();

  const [searchQuery, setSearchQuery] = useState('');
  const [rfidFilterId, setRfidFilterId] = useState<string | null>(null);
  const [activeRecord, setActiveRecord] = useState<IssueRecord | null>(null);
  const [scannedViaRfid, setScannedViaRfid] = useState(false);

  const [returnBanner, setReturnBanner] = useState<{
    message: string;
    equipmentAvailableNow: boolean;
    equipmentName: string;
  } | null>(null);

  const [rfidFeedback, setRfidFeedback] = useState<{
    label: string;
    led: 'green' | 'red' | 'idle';
    message: string;
  } | null>(null);

  const today = getLocalDateString();

  const openIssueRecords = useMemo(
    () =>
      data.issueRecords
        .filter((rec) => rec.remainingQuantity > 0)
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [data.issueRecords]
  );

  // Pre-open modal if navigated with ?recordId=...
  useEffect(() => {
    const recId = searchParams.get('recordId');
    if (recId) {
      const match = openIssueRecords.find((r) => r.id === recId);
      if (match) {
        setActiveRecord(match);
        setSearchParams({}, { replace: true });
      }
    }
  }, [searchParams, setSearchParams, openIssueRecords]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return openIssueRecords.filter((rec) => {
      if (rfidFilterId && rec.equipmentId !== rfidFilterId) return false;
      if (!q) return true;
      return (
        rec.studentName.toLowerCase().includes(q) ||
        rec.studentId.toLowerCase().includes(q) ||
        rec.equipmentName.toLowerCase().includes(q) ||
        rec.equipmentCode.toLowerCase().includes(q) ||
        rec.rfidUid.toLowerCase().includes(q)
      );
    });
  }, [openIssueRecords, rfidFilterId, searchQuery]);

  if (loading) return <LoadingState message="Loading active issued equipment..." />;
  if (error) return <ErrorState message={error} onRetry={refreshData} />;

  const handleRfidScan = (item: Equipment) => {
    setRfidFilterId(item.id);
    setScannedViaRfid(true);
    setReturnBanner(null);

    const matchingIssues = openIssueRecords.filter((r) => r.equipmentId === item.id);
    if (matchingIssues.length === 0) {
      setRfidFeedback({
        label: 'AVAILABLE',
        led: 'green',
        message: `${item.name} (${item.rfidUid}) has 0 issued units pending return. All ${item.totalQuantity} units are AVAILABLE.`,
      });
    } else if (matchingIssues.length === 1) {
      setRfidFeedback({
        label: 'ISSUED RECORD FOUND',
        led: 'green',
        message: `Identified ${item.name} issued to ${matchingIssues[0].studentName}. Confirm return below.`,
      });
      setActiveRecord(matchingIssues[0]);
    } else {
      setRfidFeedback({
        label: `${matchingIssues.length} RECORDS FOUND`,
        led: 'green',
        message: `Filtered ${matchingIssues.length} active issue records for ${item.name}. Select one below to return.`,
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* RFID Simulator in RETURN Mode */}
      <RfidSimulatorPanel
        mode="RETURN"
        onEquipmentScanned={handleRfidScan}
        hardwareStatusOverride={rfidFeedback}
      />

      {returnBanner && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/80 px-5 py-4 text-sm text-emerald-900">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            <div>
              <p className="font-semibold">{returnBanner.message}</p>
              {returnBanner.equipmentAvailableNow && (
                <p className="mt-0.5 text-xs text-emerald-700">
                  All issued units of {returnBanner.equipmentName} have been returned — Equipment
                  status is now <strong>AVAILABLE</strong>.
                </p>
              )}
            </div>
          </div>
          <Link
            to="/history"
            className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
          >
            View Transaction
          </Link>
        </div>
      )}

      {/* Search & Filter Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by student name, student ID, equipment, or RFID UID..."
            className="w-full rounded-xl border border-slate-200 py-2.5 pr-4 pl-10 text-sm text-[#111B36] focus:border-[#356CF6] focus:ring-3 focus:ring-[#356CF6]/15 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          {rfidFilterId && (
            <button
              type="button"
              onClick={() => {
                setRfidFilterId(null);
                setScannedViaRfid(false);
                setRfidFeedback(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE8FF] bg-[#EAF2FF] px-3.5 py-2 text-xs font-semibold text-[#356CF6] hover:bg-[#DCE8FF]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Clear RFID Filter
            </button>
          )}
          <span className="rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-600">
            {filteredRecords.length} active issue{filteredRecords.length === 1 ? '' : 's'}
          </span>
        </div>
      </div>

      {/* Currently Issued Equipment Table */}
      {filteredRecords.length === 0 ? (
        <EmptyState
          icon={<PackageCheck className="h-6 w-6" />}
          title={
            openIssueRecords.length === 0
              ? 'No equipment currently issued'
              : 'No matching issued records'
          }
          description={
            openIssueRecords.length === 0
              ? 'All laboratory equipment is currently in stock and available.'
              : 'Try clearing your search or RFID filter to see all active issued items.'
          }
          action={
            openIssueRecords.length === 0 ? (
              <Link
                to="/issue"
                className="inline-flex items-center gap-2 rounded-xl bg-[#356CF6] px-4 py-2 text-sm font-semibold text-white hover:bg-[#2557D6]"
              >
                Issue Equipment
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setRfidFilterId(null);
                  setRfidFeedback(null);
                }}
                className="rounded-xl border border-[#DCE8FF] bg-[#EAF2FF] px-4 py-2 text-sm font-semibold text-[#111B36]"
              >
                Show All Issued Records
              </button>
            )
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3.5">Student</th>
                  <th className="px-4 py-3.5">Equipment</th>
                  <th className="px-4 py-3.5 text-center">Issued</th>
                  <th className="px-4 py-3.5 text-center">Returned</th>
                  <th className="px-4 py-3.5 text-center">Remaining</th>
                  <th className="px-4 py-3.5">Expected Return</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRecords.map((rec) => {
                  const status = computeReturnStatus(rec, today);
                  const isOverdue = status === 'Overdue';
                  return (
                    <tr
                      key={rec.id}
                      className={`transition ${
                        isOverdue ? 'bg-rose-50/40 hover:bg-rose-50/70' : 'hover:bg-[#EAF2FF]/25'
                      }`}
                    >
                      <td className="px-5 py-4">
                        <p className="font-semibold text-[#111B36]">{rec.studentName}</p>
                        <p className="font-mono text-xs text-slate-500">{rec.studentId}</p>
                      </td>
                      <td className="px-4 py-4">
                        <p className="font-semibold text-[#111B36]">{rec.equipmentName}</p>
                        <p className="font-mono text-xs text-slate-400">
                          {rec.equipmentCode} • {rec.rfidUid}
                        </p>
                      </td>
                      <td className="px-4 py-4 text-center font-medium text-slate-700">
                        {rec.issuedQuantity}
                      </td>
                      <td className="px-4 py-4 text-center font-medium text-emerald-700">
                        {rec.returnedQuantity}
                      </td>
                      <td className="px-4 py-4 text-center">
                        <span className="inline-flex min-w-8 items-center justify-center rounded-lg bg-[#EAF2FF] px-2 py-0.5 font-bold text-[#356CF6]">
                          {rec.remainingQuantity}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-xs text-slate-600">
                        {formatDate(rec.dueDate)}
                      </td>
                      <td className="px-4 py-4">
                        <ReturnStatusBadge status={status} />
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setScannedViaRfid(Boolean(rfidFilterId));
                            setActiveRecord(rec);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#356CF6] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#2557D6]"
                        >
                          <PackagePlus className="h-3.5 w-3.5" />
                          Return
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeRecord && (
        <ProcessReturnModal
          record={activeRecord}
          viaRfid={scannedViaRfid}
          onClose={() => setActiveRecord(null)}
          onConfirm={({ updatedRecord, updatedEquipment, qtyReturned }) => {
            const allAvailable = updatedEquipment.issuedQuantity === 0;
            setReturnBanner({
              message: `Returned ${qtyReturned} unit(s) of ${updatedRecord.equipmentName} from ${updatedRecord.studentName}.`,
              equipmentAvailableNow: allAvailable,
              equipmentName: updatedEquipment.name,
            });
            if (scannedViaRfid) {
              setRfidFeedback({
                label: allAvailable ? 'AVAILABLE' : 'PARTIALLY RETURNED',
                led: 'green',
                message: allAvailable
                  ? `Return recorded! All units of ${updatedEquipment.name} are now AVAILABLE.`
                  : `Return recorded! ${updatedEquipment.issuedQuantity} unit(s) of ${updatedEquipment.name} remain issued.`,
              });
            }
            setScannedViaRfid(false);
          }}
        />
      )}
    </div>
  );
}
