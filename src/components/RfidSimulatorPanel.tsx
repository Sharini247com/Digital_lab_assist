import { CheckCircle2, Cpu, Radio, ScanLine, XCircle } from 'lucide-react';
import { useState } from 'react';
import { useLab } from '../context/LabContext';
import type { Equipment, RfidMode } from '../types/lab';

interface RfidSimulatorPanelProps {
  mode: RfidMode;
  onModeChange?: (mode: RfidMode) => void;
  allowModeSwitch?: boolean;
  onEquipmentScanned?: (equipment: Equipment) => void;
  hardwareStatusOverride?: {
    label: string;
    led: 'green' | 'red' | 'idle';
    message: string;
  } | null;
}

export function RfidSimulatorPanel({
  mode,
  onModeChange,
  allowModeSwitch = false,
  onEquipmentScanned,
  hardwareStatusOverride = null,
}: RfidSimulatorPanelProps) {
  const { data, findEquipmentByRfid } = useLab();
  const [uidInput, setUidInput] = useState('');
  const [scanResult, setScanResult] = useState<{
    found: boolean;
    equipment?: Equipment;
    uid: string;
    message: string;
    led: 'green' | 'red';
  } | null>(null);

  const performScan = (rawUid: string) => {
    const trimmed = rawUid.trim();
    if (!trimmed) {
      setScanResult({
        found: false,
        uid: '',
        message: 'Enter or tap a demo RFID UID to simulate an RC522 tag read.',
        led: 'red',
      });
      return;
    }

    const match = findEquipmentByRfid(trimmed);
    if (!match) {
      setScanResult({
        found: false,
        uid: trimmed.toUpperCase(),
        message: `Unrecognized RFID UID "${trimmed.toUpperCase()}". Red LED triggered.`,
        led: 'red',
      });
      return;
    }

    if (mode === 'ISSUE' && match.availableQuantity <= 0) {
      setScanResult({
        found: true,
        equipment: match,
        uid: match.rfidUid,
        message: `${match.name} detected, but 0 units are available to issue. Red LED triggered.`,
        led: 'red',
      });
      onEquipmentScanned?.(match);
      return;
    }

    if (mode === 'RETURN' && match.issuedQuantity <= 0) {
      setScanResult({
        found: true,
        equipment: match,
        uid: match.rfidUid,
        message: `${match.name} detected — status is AVAILABLE (0 issued units pending return).`,
        led: 'green',
      });
      onEquipmentScanned?.(match);
      return;
    }

    setScanResult({
      found: true,
      equipment: match,
      uid: match.rfidUid,
      message:
        mode === 'ISSUE'
          ? `Identified ${match.name} (${match.equipmentCode}) — Ready to record ISSUE.`
          : `Identified ${match.name} (${match.equipmentCode}) — ${match.issuedQuantity} unit(s) currently issued.`,
      led: 'green',
    });
    onEquipmentScanned?.(match);
  };

  const activeLed = hardwareStatusOverride?.led ?? scanResult?.led ?? 'idle';

  return (
    <div className="rounded-2xl border border-[#DCE8FF] bg-white p-5 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF2FF] text-[#356CF6]">
            <Radio className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-semibold text-[#111B36]">
                RFID Tag Scanner Simulator
              </h3>
              <span className="inline-flex items-center gap-1 rounded-full border border-[#DCE8FF] bg-[#EAF2FF] px-2 py-0.5 text-[11px] font-medium text-[#356CF6]">
                <Cpu className="h-3 w-3" />
                ESP32 + RC522 Simulation
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Hardware simulation mode (physical ESP32/RC522 not connected). Scan or tap a tag UID.
            </p>
          </div>
        </div>

        {/* Simulated Hardware LEDs */}
        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
            <span
              className={`h-2.5 w-2.5 rounded-full transition-all ${
                activeLed === 'green'
                  ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]'
                  : 'bg-slate-300'
              }`}
            />
            Green LED
          </div>
          <div className="h-3 w-px bg-slate-200" />
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
            <span
              className={`h-2.5 w-2.5 rounded-full transition-all ${
                activeLed === 'red'
                  ? 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.8)]'
                  : 'bg-slate-300'
              }`}
            />
            Red LED
          </div>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-[#DCE8FF] bg-[#EAF2FF]/60 p-1">
          <button
            type="button"
            disabled={!allowModeSwitch}
            onClick={() => onModeChange?.('ISSUE')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              mode === 'ISSUE'
                ? 'bg-[#356CF6] text-white shadow-xs'
                : 'text-slate-600 hover:text-[#111B36]'
            } ${!allowModeSwitch ? 'cursor-default' : 'cursor-pointer'}`}
          >
            ISSUE Mode
          </button>
          <button
            type="button"
            disabled={!allowModeSwitch}
            onClick={() => onModeChange?.('RETURN')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              mode === 'RETURN'
                ? 'bg-[#111B36] text-white shadow-xs'
                : 'text-slate-600 hover:text-[#111B36]'
            } ${!allowModeSwitch ? 'cursor-default' : 'cursor-pointer'}`}
          >
            RETURN Mode
          </button>
        </div>

        {hardwareStatusOverride && (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              hardwareStatusOverride.led === 'green'
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-rose-50 text-rose-700'
            }`}
          >
            {hardwareStatusOverride.led === 'green' ? (
              <CheckCircle2 className="h-3.5 w-3.5" />
            ) : (
              <XCircle className="h-3.5 w-3.5" />
            )}
            Status: {hardwareStatusOverride.label}
          </span>
        )}
      </div>

      {/* Manual UID Input + Demo Scan Button */}
      <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
        <div className="relative flex-1">
          <ScanLine className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={uidInput}
            onChange={(e) => setUidInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                performScan(uidInput);
              }
            }}
            placeholder="Enter RFID Tag UID (e.g. A1:B2:C3:01)"
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-3 pl-10 font-mono text-sm text-[#111B36] placeholder:font-sans placeholder:text-slate-400 focus:border-[#356CF6] focus:ring-3 focus:ring-[#356CF6]/15 focus:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={() => performScan(uidInput)}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#356CF6] px-4 py-2.5 text-sm font-medium text-white shadow-xs transition hover:bg-[#2557D6]"
        >
          <ScanLine className="h-4 w-4" />
          Simulate Tag Scan
        </button>
      </div>

      {/* Quick Demo Tag Buttons */}
      <div className="mt-3">
        <p className="mb-2 text-xs font-medium text-slate-500">
          Quick Demo Tap (click any equipment RFID tag to simulate RC522 scan):
        </p>
        <div className="flex flex-wrap gap-1.5">
          {data.equipment.slice(0, 6).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setUidInput(item.rfidUid);
                performScan(item.rfidUid);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE8FF] bg-[#EAF2FF]/70 px-2.5 py-1 text-xs font-medium text-[#111B36] transition hover:border-[#356CF6] hover:bg-[#EAF2FF]"
            >
              <span className="font-mono text-[11px] text-[#356CF6]">{item.rfidUid}</span>
              <span className="text-slate-600">{item.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Feedback Banner */}
      {(hardwareStatusOverride || scanResult) && (
        <div
          className={`mt-4 flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs ${
            (hardwareStatusOverride?.led ?? scanResult?.led) === 'green'
              ? 'border-emerald-200 bg-emerald-50/70 text-emerald-800'
              : 'border-rose-200 bg-rose-50/70 text-rose-800'
          }`}
        >
          {(hardwareStatusOverride?.led ?? scanResult?.led) === 'green' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          ) : (
            <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          )}
          <div>
            <p className="font-medium">
              {hardwareStatusOverride?.message ?? scanResult?.message}
            </p>
            {scanResult?.equipment && !hardwareStatusOverride && (
              <p className="mt-0.5 text-[11px] opacity-85">
                UID: <span className="font-mono">{scanResult.equipment.rfidUid}</span> • Available:{' '}
                {scanResult.equipment.availableQuantity} • Issued:{' '}
                {scanResult.equipment.issuedQuantity}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
