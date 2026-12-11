import {
  CheckCircle2,
  Cpu,
  Database,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Terminal,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { RfidSimulatorPanel } from '../components/RfidSimulatorPanel';
import { useLab } from '../context/LabContext';
import { getSupabaseConfigSummary } from '../lib/supabase';
import { buildEsp32ScanPayload, ESP32_ENDPOINT_SPEC } from '../services/esp32Bridge';
import { testSupabaseHealth } from '../services/labService';
import type { Equipment, RfidMode } from '../types/lab';

export function SettingsPage() {
  const { isSupabaseMode, resetDemoData, refreshData, isSubmitting } = useLab();
  const configSummary = getSupabaseConfigSummary();

  const [healthResult, setHealthResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [testingHealth, setTestingHealth] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetNotice, setResetNotice] = useState<string | null>(null);

  const [simMode, setSimMode] = useState<RfidMode>('ISSUE');
  const [lastPayload, setLastPayload] = useState(() =>
    buildEsp32ScanPayload('A1:B2:C3:01', 'ISSUE')
  );

  const handleTestConnection = async () => {
    setTestingHealth(true);
    try {
      const res = await testSupabaseHealth();
      setHealthResult(res);
    } finally {
      setTestingHealth(false);
    }
  };

  const handleResetDemo = async () => {
    await resetDemoData();
    setConfirmReset(false);
    setResetNotice('Demo inventory reset to the 10 initial sample equipment items.');
  };

  const handleSimulatedScan = (eq: Equipment) => {
    setLastPayload(buildEsp32ScanPayload(eq.rfidUid, simMode));
  };

  return (
    <div className="space-y-6">
      {/* Database Status & Setup */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF2FF] text-[#356CF6]">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#111B36]">
                Supabase PostgreSQL Database
              </h2>
              <p className="text-xs text-slate-500">
                Manage persistent cloud storage or run locally in Demo Mode.
              </p>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
              isSupabaseMode
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-[#DCE8FF] bg-[#EAF2FF] text-[#356CF6]'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                isSupabaseMode ? 'bg-emerald-500' : 'bg-[#356CF6]'
              }`}
            />
            {isSupabaseMode ? 'Connected to Supabase' : 'Local Demo Mode (Browser Storage)'}
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
              <p className="font-semibold text-[#111B36]">Current Environment Configuration</p>
              <div className="mt-2 space-y-1.5 text-slate-600">
                <p>
                  <span className="font-medium text-slate-800">VITE_SUPABASE_URL:</span>{' '}
                  <span className="font-mono">{configSummary.urlPreview}</span>
                </p>
                <p>
                  <span className="font-medium text-slate-800">VITE_SUPABASE_ANON_KEY:</span>{' '}
                  <span className="font-mono">
                    {configSummary.configured ? 'Configured (Hidden)' : 'Not set'}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleTestConnection}
                disabled={testingHealth}
                className="inline-flex items-center gap-2 rounded-xl bg-[#356CF6] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#2557D6] disabled:opacity-60"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${testingHealth ? 'animate-spin' : ''}`} />
                {testingHealth ? 'Testing...' : 'Test Supabase Connection'}
              </button>

              <button
                type="button"
                onClick={() => void refreshData()}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Reload Data
              </button>

              {!isSupabaseMode && !confirmReset && (
                <button
                  type="button"
                  onClick={() => {
                    setConfirmReset(true);
                    setResetNotice(null);
                  }}
                  className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Demo Data
                </button>
              )}
            </div>

            {confirmReset && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-900">
                <p className="font-semibold">
                  Reset local browser data back to the 10 initial equipment items?
                </p>
                <div className="mt-2.5 flex gap-2">
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={handleResetDemo}
                    className="rounded-lg bg-rose-600 px-3 py-1.5 font-semibold text-white hover:bg-rose-700"
                  >
                    Yes, Reset Demo Data
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded-lg border border-rose-200 bg-white px-3 py-1.5 font-semibold text-rose-800"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {resetNotice && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                {resetNotice}
              </div>
            )}

            {healthResult && (
              <div
                className={`flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
                  healthResult.ok
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-amber-200 bg-amber-50 text-amber-900'
                }`}
              >
                {healthResult.ok ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                ) : (
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                )}
                <span>{healthResult.message}</span>
              </div>
            )}
          </div>

          {/* Beginner-Friendly Supabase Steps */}
          <div className="rounded-xl border border-[#DCE8FF] bg-[#EAF2FF]/45 p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-[#111B36]">
              <ShieldCheck className="h-4 w-4 text-[#356CF6]" />
              How to Connect Supabase Later (4 Simple Steps)
            </div>
            <ol className="mt-3 list-inside list-decimal space-y-2 text-xs leading-relaxed text-slate-700">
              <li>
                Create a free project at <strong>supabase.com</strong>.
              </li>
              <li>
                Open <strong>SQL Editor</strong> in Supabase and run the file{' '}
                <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] text-[#356CF6]">
                  supabase/schema.sql
                </code>{' '}
                from this project folder.
              </li>
              <li>
                Copy <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px]">.env.example</code>{' '}
                to <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px]">.env.local</code>{' '}
                and paste your Project URL and <strong>anon public</strong> key (never use the
                service-role key).
              </li>
              <li>
                Restart <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px]">npm run dev</code>{' '}
                and click <strong>Test Supabase Connection</strong>.
              </li>
            </ol>
          </div>
        </div>
      </section>

      {/* RFID Simulation Sandbox */}
      <RfidSimulatorPanel
        mode={simMode}
        allowModeSwitch
        onModeChange={(nextMode) => {
          setSimMode(nextMode);
          setLastPayload((prev) => ({
            ...prev,
            mode: nextMode,
            timestamp: new Date().toISOString(),
          }));
        }}
        onEquipmentScanned={handleSimulatedScan}
      />

      {/* Future ESP32 + RC522 Hardware Architecture Blueprint */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex items-start gap-3 border-b border-slate-100 pb-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#111B36] text-white">
            <Cpu className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#111B36]">
              Future ESP32 & RC522 Hardware Integration Blueprint
            </h2>
            <p className="text-xs text-slate-500">
              Ready for physical hardware integration (no physical reader is connected in this
              version).
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div>
            <h3 className="text-xs font-bold tracking-wide text-slate-500 uppercase">
              Target Hardware Components
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-slate-700">
              {ESP32_ENDPOINT_SPEC.hardwareComponents.map((comp) => (
                <li
                  key={comp}
                  className="flex items-center gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2"
                >
                  <span className="h-2 w-2 rounded-full bg-[#356CF6]" />
                  {comp}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <div className="flex items-center gap-2 text-xs font-bold tracking-wide text-slate-500 uppercase">
              <Terminal className="h-3.5 w-3.5 text-[#356CF6]" />
              Simulated ESP32 JSON Payload Preview
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Endpoint: <span className="font-mono">{ESP32_ENDPOINT_SPEC.endpoint}</span>
            </p>
            <pre className="mt-2 overflow-x-auto rounded-xl bg-[#111B36] p-4 font-mono text-xs text-[#EAF2FF]">
              {JSON.stringify(lastPayload, null, 2)}
            </pre>
          </div>
        </div>
      </section>
    </div>
  );
}
