import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  PackageCheck,
  PackageMinus,
  User,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { RfidSimulatorPanel } from '../components/RfidSimulatorPanel';
import { ErrorState, LoadingState } from '../components/StateViews';
import { EquipmentStatusBadge } from '../components/StatusBadge';
import { useLab } from '../context/LabContext';
import type { Equipment, IssueRecord } from '../types/lab';
import {
  addDaysToDate,
  formatDate,
  getEquipmentStatus,
  getLocalDateString,
} from '../utils/date';

export function IssueEquipmentPage() {
  const { data, loading, error, refreshData, issueEquipment, isSubmitting } = useLab();
  const [searchParams, setSearchParams] = useSearchParams();

  const today = getLocalDateString();
  const defaultDue = addDaysToDate(today, 7);

  const [studentName, setStudentName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [equipmentId, setEquipmentId] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [issueDate, setIssueDate] = useState(today);
  const [dueDate, setDueDate] = useState(defaultDue);
  const [notes, setNotes] = useState('');
  const [scannedViaRfid, setScannedViaRfid] = useState(false);

  const [formError, setFormError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<IssueRecord | null>(null);
  const [rfidFeedback, setRfidFeedback] = useState<{
    label: string;
    led: 'green' | 'red' | 'idle';
    message: string;
  } | null>(null);

  useEffect(() => {
    const paramId = searchParams.get('equipmentId');
    if (paramId && data.equipment.some((e) => e.id === paramId)) {
      setEquipmentId(paramId);
      setSearchParams({}, { replace: true });
    } else if (!equipmentId && data.equipment.length > 0) {
      const firstAvailable = data.equipment.find((e) => e.availableQuantity > 0);
      if (firstAvailable) setEquipmentId(firstAvailable.id);
    }
  }, [searchParams, setSearchParams, data.equipment, equipmentId]);

  if (loading) return <LoadingState message="Loading issue desk..." />;
  if (error) return <ErrorState message={error} onRetry={refreshData} />;

  const selectedEquipment = data.equipment.find((e) => e.id === equipmentId);

  const handleRfidScan = (item: Equipment) => {
    setEquipmentId(item.id);
    setScannedViaRfid(true);
    setFormError(null);
    setConfirmation(null);
    if (item.availableQuantity > 0) {
      setRfidFeedback(null);
    } else {
      setRfidFeedback({
        label: 'OUT OF STOCK',
        led: 'red',
        message: `${item.name} has 0 available units. Cannot issue until units are returned.`,
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setConfirmation(null);

    if (!selectedEquipment) {
      setFormError('Please select a valid laboratory equipment item.');
      return;
    }

    const parsedQty = Number(quantity);
    if (!Number.isInteger(parsedQty) || parsedQty <= 0) {
      setFormError('Issue quantity must be a whole number of at least 1.');
      return;
    }

    if (parsedQty > selectedEquipment.availableQuantity) {
      setFormError(
        `Requested ${parsedQty} unit(s), but only ${selectedEquipment.availableQuantity} unit(s) of ${selectedEquipment.name} are available.`
      );
      return;
    }

    if (dueDate < issueDate) {
      setFormError('Expected return date cannot be earlier than the issue date.');
      return;
    }

    try {
      const record = await issueEquipment({
        equipmentId: selectedEquipment.id,
        studentName,
        studentId,
        quantity: parsedQty,
        issueDate,
        dueDate,
        notes,
        viaRfid: scannedViaRfid,
      });

      setConfirmation(record);
      if (scannedViaRfid) {
        setRfidFeedback({
          label: 'ISSUED',
          led: 'green',
          message: `${record.equipmentName} (${record.issuedQuantity} unit${record.issuedQuantity > 1 ? 's' : ''}) recorded as ISSUED to ${record.studentName}.`,
        });
      }
      setStudentName('');
      setStudentId('');
      setQuantity('1');
      setNotes('');
      setScannedViaRfid(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to issue equipment.');
    }
  };

  return (
    <div className="space-y-6">
      {/* RFID Simulator in ISSUE Mode */}
      <RfidSimulatorPanel
        mode="ISSUE"
        onEquipmentScanned={handleRfidScan}
        hardwareStatusOverride={rfidFeedback}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Issue Equipment Form */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF2FF] text-[#356CF6]">
              <PackageMinus className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#111B36]">Issue Equipment Form</h2>
              <p className="text-xs text-slate-500">
                Assign lab equipment to a student and automatically update inventory counts.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {formError && (
              <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{formError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#111B36]">
                  Student Name *
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="e.g. Ananya Rao"
                    className="w-full rounded-xl border border-slate-200 py-2.5 pr-3.5 pl-10 text-sm text-[#111B36] focus:border-[#356CF6] focus:ring-3 focus:ring-[#356CF6]/15 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#111B36]">
                  Student ID *
                </label>
                <input
                  type="text"
                  required
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  placeholder="e.g. ECE-2026-028"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono text-sm text-[#111B36] uppercase placeholder:font-sans placeholder:normal-case focus:border-[#356CF6] focus:ring-3 focus:ring-[#356CF6]/15 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-semibold text-[#111B36]">
                  Select Equipment *
                </label>
                <select
                  required
                  value={equipmentId}
                  onChange={(e) => {
                    setEquipmentId(e.target.value);
                    setScannedViaRfid(false);
                    setRfidFeedback(null);
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#111B36] focus:border-[#356CF6] focus:ring-3 focus:ring-[#356CF6]/15 focus:outline-none"
                >
                  <option value="" disabled>
                    Choose equipment...
                  </option>
                  {data.equipment.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.equipmentCode} — {item.name} ({item.availableQuantity} available)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#111B36]">
                  Issue Quantity *
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  max={Math.max(1, selectedEquipment?.availableQuantity ?? 1)}
                  step={1}
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#111B36] focus:border-[#356CF6] focus:ring-3 focus:ring-[#356CF6]/15 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#111B36]">
                  Issue Date *
                </label>
                <div className="relative">
                  <Calendar className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="date"
                    required
                    value={issueDate}
                    onChange={(e) => setIssueDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 py-2.5 pr-3.5 pl-10 text-sm text-[#111B36] focus:border-[#356CF6] focus:ring-3 focus:ring-[#356CF6]/15 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#111B36]">
                  Expected Return Date *
                </label>
                <div className="relative">
                  <Calendar className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="date"
                    required
                    min={issueDate}
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 py-2.5 pr-3.5 pl-10 text-sm text-[#111B36] focus:border-[#356CF6] focus:ring-3 focus:ring-[#356CF6]/15 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#111B36]">
                Lab / Project Notes (Optional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. IoT Workshop Bench 4"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#111B36] focus:border-[#356CF6] focus:ring-3 focus:ring-[#356CF6]/15 focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
              <button
                type="submit"
                disabled={
                  isSubmitting || !selectedEquipment || selectedEquipment.availableQuantity <= 0
                }
                className="inline-flex items-center gap-2 rounded-xl bg-[#356CF6] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#2557D6] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
              >
                <PackageMinus className="h-4 w-4" />
                {isSubmitting ? 'Recording Issue...' : 'Confirm & Issue Equipment'}
              </button>
            </div>
          </form>
        </section>

        {/* Right Side: Selected Stock Snapshot + Confirmation */}
        <aside className="space-y-6 lg:col-span-5">
          {selectedEquipment && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-start justify-between">
                <div>
                  <span className="font-mono text-xs font-semibold text-[#356CF6]">
                    {selectedEquipment.equipmentCode}
                  </span>
                  <h3 className="mt-1 text-base font-bold text-[#111B36]">
                    {selectedEquipment.name}
                  </h3>
                  <p className="text-xs text-slate-500">{selectedEquipment.category}</p>
                </div>
                <EquipmentStatusBadge status={getEquipmentStatus(selectedEquipment)} />
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-[#EAF2FF]/60 p-3 text-center">
                <div>
                  <span className="block text-[11px] text-slate-500">Total</span>
                  <span className="text-lg font-bold text-[#111B36]">
                    {selectedEquipment.totalQuantity}
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] text-[#356CF6]">Available</span>
                  <span className="text-lg font-bold text-[#356CF6]">
                    {selectedEquipment.availableQuantity}
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] text-amber-700">Issued</span>
                  <span className="text-lg font-bold text-amber-700">
                    {selectedEquipment.issuedQuantity}
                  </span>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                <span>Assigned RFID Tag UID</span>
                <span className="font-mono font-semibold text-[#111B36]">
                  {selectedEquipment.rfidUid}
                </span>
              </div>
            </div>
          )}

          {confirmation && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 shadow-xs">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <div>
                  <span className="inline-flex rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                    ISSUE CONFIRMED • STATUS: ISSUED
                  </span>
                  <h3 className="mt-2 text-base font-bold text-[#111B36]">
                    {confirmation.equipmentName} ({confirmation.issuedQuantity} unit
                    {confirmation.issuedQuantity > 1 ? 's' : ''})
                  </h3>
                  <p className="mt-1 text-xs text-slate-700">
                    Issued to <strong>{confirmation.studentName}</strong> ({confirmation.studentId})
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    Issue Date: {formatDate(confirmation.issueDate)} • Due:{' '}
                    {formatDate(confirmation.dueDate)}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Link
                      to="/pending"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#111B36] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1B2A52]"
                    >
                      <PackageCheck className="h-3.5 w-3.5" />
                      View Pending Returns
                    </Link>
                    <Link
                      to="/history"
                      className="inline-flex items-center rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
                    >
                      Transaction Log
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
