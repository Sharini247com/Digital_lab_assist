import {
  CheckCircle2,
  Edit3,
  Filter,
  Minus,
  PackageMinus,
  Plus,
  Radio,
  Search,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { EquipmentStatusBadge } from '../components/StatusBadge';
import { useLab } from '../context/LabContext';
import type { Equipment, EquipmentStatus } from '../types/lab';
import { getEquipmentStatus } from '../utils/date';

interface EquipmentModalProps {
  mode: 'add' | 'edit';
  initialItem?: Equipment;
  suggestedCode: string;
  suggestedRfid: string;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

const CATEGORIES = [
  'Microcontrollers',
  'Prototyping',
  'Test & Measurement',
  'Passive Components',
  'Optoelectronics',
  'Sensors & Modules',
  'Power & Bench',
  'General Lab',
];

function EquipmentFormModal({
  mode,
  initialItem,
  suggestedCode,
  suggestedRfid,
  onClose,
  onSuccess,
}: EquipmentModalProps) {
  const { addEquipment, updateEquipment, isSubmitting } = useLab();

  const [name, setName] = useState(initialItem?.name ?? '');
  const [equipmentCode, setEquipmentCode] = useState(initialItem?.equipmentCode ?? suggestedCode);
  const [rfidUid, setRfidUid] = useState(initialItem?.rfidUid ?? suggestedRfid);
  const [category, setCategory] = useState(initialItem?.category ?? CATEGORIES[0]);
  const [totalQuantity, setTotalQuantity] = useState(
    initialItem ? String(initialItem.totalQuantity) : '10'
  );
  const [description, setDescription] = useState(initialItem?.description ?? '');
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const parsedQty = Number(totalQuantity);
    if (!Number.isInteger(parsedQty) || parsedQty < 0) {
      setFormError('Total quantity must be a whole number (0 or greater).');
      return;
    }

    try {
      if (mode === 'add') {
        await addEquipment({
          name,
          equipmentCode,
          rfidUid,
          category,
          totalQuantity: parsedQty,
          description,
        });
        onSuccess(`Added "${name.trim()}" to laboratory inventory.`);
      } else if (initialItem) {
        await updateEquipment({
          id: initialItem.id,
          name,
          equipmentCode,
          rfidUid,
          category,
          totalQuantity: parsedQty,
          description,
        });
        onSuccess(`Updated "${name.trim()}" successfully.`);
      }
      onClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save equipment.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#111B36]/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h3 className="text-base font-bold text-[#111B36]">
              {mode === 'add' ? 'Add New Equipment' : `Edit ${initialItem?.name}`}
            </h3>
            <p className="text-xs text-slate-500">
              {mode === 'add'
                ? 'Register a new item with a unique ID and RFID tag UID.'
                : `Currently issued: ${initialItem?.issuedQuantity ?? 0} unit(s).`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {formError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {formError}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#111B36]">
              Equipment Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Oscilloscope"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#111B36] focus:border-[#356CF6] focus:ring-3 focus:ring-[#356CF6]/15 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#111B36]">
                Unique Equipment ID *
              </label>
              <input
                type="text"
                required
                value={equipmentCode}
                onChange={(e) => setEquipmentCode(e.target.value)}
                placeholder="EQ-011"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono text-sm text-[#111B36] focus:border-[#356CF6] focus:ring-3 focus:ring-[#356CF6]/15 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#111B36]">
                RFID Tag UID *
              </label>
              <input
                type="text"
                required
                value={rfidUid}
                onChange={(e) => setRfidUid(e.target.value)}
                placeholder="A1:B2:C3:11"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono text-sm text-[#111B36] focus:border-[#356CF6] focus:ring-3 focus:ring-[#356CF6]/15 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#111B36]">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#111B36] focus:border-[#356CF6] focus:ring-3 focus:ring-[#356CF6]/15 focus:outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#111B36]">
                Total Quantity *
              </label>
              <input
                type="number"
                required
                min={initialItem?.issuedQuantity ?? 0}
                step={1}
                value={totalQuantity}
                onChange={(e) => setTotalQuantity(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#111B36] focus:border-[#356CF6] focus:ring-3 focus:ring-[#356CF6]/15 focus:outline-none"
              />
              {mode === 'edit' && initialItem && (
                <p className="mt-1 text-[11px] text-slate-500">
                  Min {initialItem.issuedQuantity} (currently issued)
                </p>
              )}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#111B36]">
              Description (Optional)
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief hardware specification or kit contents..."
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
              {isSubmitting ? 'Saving...' : mode === 'add' ? 'Add Equipment' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function InventoryPage() {
  const { data, loading, error, refreshData, adjustStock, isSubmitting } = useLab();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | EquipmentStatus>('All');
  const [modalState, setModalState] = useState<{
    open: boolean;
    mode: 'add' | 'edit';
    item?: Equipment;
  }>({ open: false, mode: 'add' });
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const filteredEquipment = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return data.equipment.filter((item) => {
      const status = getEquipmentStatus(item);
      if (statusFilter !== 'All' && status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.equipmentCode.toLowerCase().includes(q) ||
        item.rfidUid.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [data.equipment, searchQuery, statusFilter]);

  if (loading) return <LoadingState message="Loading equipment inventory..." />;
  if (error) return <ErrorState message={error} onRetry={refreshData} />;

  const nextNumber = data.equipment.length + 1;
  const padded = String(nextNumber).padStart(3, '0');
  const rfidByte = nextNumber.toString(16).toUpperCase().padStart(2, '0');
  const suggestedCode = `EQ-${padded}`;
  const suggestedRfid = `A1:B2:C3:${rfidByte}`;

  const handleAdjust = async (item: Equipment, delta: number) => {
    setFeedback(null);
    try {
      await adjustStock(item.id, delta);
      setFeedback({
        type: 'success',
        text: `${item.name}: stock ${delta > 0 ? 'increased' : 'decreased'} by 1.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to adjust quantity.',
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by equipment name, ID (EQ-001), RFID UID, or category..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-4 pl-10 text-sm text-[#111B36] placeholder:text-slate-400 focus:border-[#356CF6] focus:ring-3 focus:ring-[#356CF6]/15 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-slate-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'All' | EquipmentStatus)}
              aria-label="Filter by availability"
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-[#111B36] focus:border-[#356CF6] focus:ring-3 focus:ring-[#356CF6]/15 focus:outline-none"
            >
              <option value="All">All Statuses ({data.equipment.length})</option>
              <option value="Available">Available</option>
              <option value="Partially Issued">Partially Issued</option>
              <option value="Out of Stock">Out of Stock</option>
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setModalState({ open: true, mode: 'add' })}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#356CF6] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#2557D6]"
        >
          <Plus className="h-4 w-4" />
          Add Equipment
        </button>
      </div>

      {/* Feedback Notification */}
      {feedback && (
        <div
          className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          <span className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {feedback.text}
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs underline opacity-80 hover:opacity-100"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Equipment Cards Grid */}
      {filteredEquipment.length === 0 ? (
        <EmptyState
          title="No matching equipment found"
          description="Try clearing your search filter or add a new equipment item to the lab catalog."
          action={
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('All');
              }}
              className="rounded-xl border border-[#DCE8FF] bg-[#EAF2FF] px-4 py-2 text-sm font-semibold text-[#111B36] hover:bg-[#DCE8FF]"
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredEquipment.map((item) => {
            const status = getEquipmentStatus(item);
            return (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#DCE8FF] hover:shadow-md"
              >
                <div>
                  {/* Card Top Row */}
                  <div className="flex items-start justify-between gap-2">
                    <span className="inline-flex items-center rounded-lg bg-[#EAF2FF] px-2.5 py-1 font-mono text-xs font-semibold text-[#356CF6]">
                      {item.equipmentCode}
                    </span>
                    <EquipmentStatusBadge status={status} />
                  </div>

                  {/* Equipment Name & Category */}
                  <h3 className="mt-3 text-lg font-bold text-[#111B36]">{item.name}</h3>
                  <p className="text-xs font-medium text-[#356CF6]">{item.category}</p>
                  {item.description && (
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-500">
                      {item.description}
                    </p>
                  )}

                  {/* RFID Tag UID */}
                  <div className="mt-4 flex items-center justify-between rounded-xl border border-[#DCE8FF] bg-[#EAF2FF]/50 px-3 py-2">
                    <span className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
                      <Radio className="h-3.5 w-3.5 text-[#356CF6]" />
                      RFID Tag UID
                    </span>
                    <span className="font-mono text-xs font-semibold text-[#111B36]">
                      {item.rfidUid}
                    </span>
                  </div>

                  {/* Quantity Breakdown */}
                  <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-xl bg-slate-50 p-2.5">
                      <span className="block text-[11px] font-medium text-slate-500">Total</span>
                      <span className="mt-0.5 block text-lg font-bold text-[#111B36]">
                        {item.totalQuantity}
                      </span>
                    </div>
                    <div className="rounded-xl bg-[#EAF2FF]/70 p-2.5">
                      <span className="block text-[11px] font-medium text-[#356CF6]">
                        Available
                      </span>
                      <span className="mt-0.5 block text-lg font-bold text-[#356CF6]">
                        {item.availableQuantity}
                      </span>
                    </div>
                    <div className="rounded-xl bg-amber-50/70 p-2.5">
                      <span className="block text-[11px] font-medium text-amber-700">Issued</span>
                      <span className="mt-0.5 block text-lg font-bold text-amber-700">
                        {item.issuedQuantity}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Card Action Controls */}
                <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-100 pt-4">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isSubmitting || item.availableQuantity <= 0}
                      onClick={() => handleAdjust(item, -1)}
                      title={
                        item.availableQuantity <= 0
                          ? 'Cannot decrease below 0 available units'
                          : 'Decrease stock by 1'
                      }
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => handleAdjust(item, 1)}
                      title="Increase stock by 1"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition hover:bg-[#EAF2FF] hover:text-[#356CF6] disabled:opacity-40"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setModalState({ open: true, mode: 'edit', item })}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={item.availableQuantity <= 0}
                    onClick={() => navigate(`/issue?equipmentId=${item.id}`)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#356CF6] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#2557D6] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
                  >
                    <PackageMinus className="h-3.5 w-3.5" />
                    Issue
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {modalState.open && (
        <EquipmentFormModal
          mode={modalState.mode}
          initialItem={modalState.item}
          suggestedCode={suggestedCode}
          suggestedRfid={suggestedRfid}
          onClose={() => setModalState({ open: false, mode: 'add' })}
          onSuccess={(msg) => setFeedback({ type: 'success', text: msg })}
        />
      )}
    </div>
  );
}
