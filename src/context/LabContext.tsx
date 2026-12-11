import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  addEquipmentRecord,
  adjustEquipmentStock,
  fetchLabData,
  issueEquipmentTransaction,
  resetDemoInventory,
  returnEquipmentTransaction,
  updateEquipmentRecord,
} from '../services/labService';
import { normalizeRfidUid } from '../services/labStorage';
import type {
  AddEquipmentInput,
  DashboardMetrics,
  Equipment,
  IssueEquipmentInput,
  IssueRecord,
  LabDataState,
  ReturnEquipmentInput,
  UpdateEquipmentInput,
} from '../types/lab';
import { computeReturnStatus, getLocalDateString } from '../utils/date';

interface LabContextValue {
  data: LabDataState;
  metrics: DashboardMetrics;
  loading: boolean;
  error: string | null;
  isSubmitting: boolean;
  isSupabaseMode: boolean;
  refreshData: () => Promise<void>;
  addEquipment: (input: AddEquipmentInput) => Promise<void>;
  updateEquipment: (input: UpdateEquipmentInput) => Promise<void>;
  adjustStock: (equipmentId: string, delta: number) => Promise<void>;
  issueEquipment: (input: IssueEquipmentInput) => Promise<IssueRecord>;
  returnEquipment: (
    input: ReturnEquipmentInput
  ) => Promise<{ updatedRecord: IssueRecord; updatedEquipment: Equipment }>;
  findEquipmentByRfid: (uid: string) => Equipment | undefined;
  resetDemoData: () => Promise<void>;
}

const LabContext = createContext<LabContextValue | undefined>(undefined);

const EMPTY_STATE: LabDataState = {
  equipment: [],
  issueRecords: [],
  returnRecords: [],
  transactions: [],
};

export function LabProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<LabDataState>(EMPTY_STATE);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const submitLockRef = useRef<boolean>(false);

  const refreshData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const loaded = await fetchLabData();
      setData(loaded);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load laboratory data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshData();
  }, [refreshData]);

  const runMutation = useCallback(async <T,>(fn: () => Promise<T>): Promise<T> => {
    if (submitLockRef.current) {
      throw new Error('Another operation is currently in progress. Please wait.');
    }
    submitLockRef.current = true;
    setIsSubmitting(true);
    try {
      return await fn();
    } finally {
      submitLockRef.current = false;
      setIsSubmitting(false);
    }
  }, []);

  const addEquipment = useCallback(
    async (input: AddEquipmentInput) => {
      await runMutation(async () => {
        const next = await addEquipmentRecord(data, input);
        setData(next);
      });
    },
    [data, runMutation]
  );

  const updateEquipment = useCallback(
    async (input: UpdateEquipmentInput) => {
      await runMutation(async () => {
        const next = await updateEquipmentRecord(data, input);
        setData(next);
      });
    },
    [data, runMutation]
  );

  const adjustStock = useCallback(
    async (equipmentId: string, delta: number) => {
      await runMutation(async () => {
        const next = await adjustEquipmentStock(data, equipmentId, delta);
        setData(next);
      });
    },
    [data, runMutation]
  );

  const issueEquipment = useCallback(
    async (input: IssueEquipmentInput) => {
      return runMutation(async () => {
        const result = await issueEquipmentTransaction(data, input);
        setData(result.state);
        return result.record;
      });
    },
    [data, runMutation]
  );

  const returnEquipment = useCallback(
    async (input: ReturnEquipmentInput) => {
      return runMutation(async () => {
        const result = await returnEquipmentTransaction(data, input);
        setData(result.state);
        return {
          updatedRecord: result.updatedRecord,
          updatedEquipment: result.updatedEquipment,
        };
      });
    },
    [data, runMutation]
  );

  const resetDemoData = useCallback(async () => {
    await runMutation(async () => {
      const next = await resetDemoInventory();
      setData(next);
    });
  }, [runMutation]);

  const findEquipmentByRfid = useCallback(
    (uid: string) => {
      const target = normalizeRfidUid(uid);
      if (!target) return undefined;
      return data.equipment.find((e) => normalizeRfidUid(e.rfidUid) === target);
    },
    [data.equipment]
  );

  const metrics: DashboardMetrics = useMemo(() => {
    const today = getLocalDateString();
    const totalEquipmentTypes = data.equipment.length;
    const totalStockQuantity = data.equipment.reduce((sum, item) => sum + item.totalQuantity, 0);
    const availableQuantity = data.equipment.reduce((sum, item) => sum + item.availableQuantity, 0);
    const issuedQuantity = data.equipment.reduce((sum, item) => sum + item.issuedQuantity, 0);

    const openIssues = data.issueRecords.filter((rec) => rec.remainingQuantity > 0);
    const pendingReturnsCount = openIssues.length;
    const overdueReturnsCount = openIssues.filter(
      (rec) => computeReturnStatus(rec, today) === 'Overdue'
    ).length;

    return {
      totalEquipmentTypes,
      totalStockQuantity,
      availableQuantity,
      issuedQuantity,
      pendingReturnsCount,
      overdueReturnsCount,
    };
  }, [data.equipment, data.issueRecords]);

  const value: LabContextValue = useMemo(
    () => ({
      data,
      metrics,
      loading,
      error,
      isSubmitting,
      isSupabaseMode: isSupabaseConfigured,
      refreshData,
      addEquipment,
      updateEquipment,
      adjustStock,
      issueEquipment,
      returnEquipment,
      findEquipmentByRfid,
      resetDemoData,
    }),
    [
      data,
      metrics,
      loading,
      error,
      isSubmitting,
      refreshData,
      addEquipment,
      updateEquipment,
      adjustStock,
      issueEquipment,
      returnEquipment,
      findEquipmentByRfid,
      resetDemoData,
    ]
  );

  return <LabContext.Provider value={value}>{children}</LabContext.Provider>;
}

export function useLab(): LabContextValue {
  const ctx = useContext(LabContext);
  if (!ctx) {
    throw new Error('useLab must be used inside a LabProvider.');
  }
  return ctx;
}
