import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  AddEquipmentInput,
  Equipment,
  IssueEquipmentInput,
  IssueRecord,
  LabDataState,
  ReturnEquipmentInput,
  ReturnRecord,
  TransactionRecord,
  UpdateEquipmentInput,
} from '../types/lab';
import { getLocalDateString } from '../utils/date';
import {
  formatRfidUid,
  loadLocalLabData,
  normalizeRfidUid,
  resetLocalLabData,
  saveLocalLabData,
} from './labStorage';

function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

// Supabase row mappers
function mapEquipmentRow(row: Record<string, unknown>): Equipment {
  return {
    id: String(row.id),
    equipmentCode: String(row.equipment_code),
    name: String(row.name),
    category: String(row.category ?? 'General Lab'),
    rfidUid: String(row.rfid_uid),
    totalQuantity: Number(row.total_quantity),
    availableQuantity: Number(row.available_quantity),
    issuedQuantity: Number(row.issued_quantity),
    description: String(row.description ?? ''),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapIssueRow(row: Record<string, unknown>): IssueRecord {
  return {
    id: String(row.id),
    equipmentId: String(row.equipment_id),
    equipmentCode: String(row.equipment_code),
    equipmentName: String(row.equipment_name),
    rfidUid: String(row.rfid_uid),
    studentName: String(row.student_name),
    studentId: String(row.student_id),
    issuedQuantity: Number(row.issued_quantity),
    returnedQuantity: Number(row.returned_quantity),
    remainingQuantity: Number(row.remaining_quantity),
    issueDate: String(row.issue_date),
    dueDate: String(row.due_date),
    status: row.status as IssueRecord['status'],
    notes: row.notes ? String(row.notes) : '',
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapReturnRow(row: Record<string, unknown>): ReturnRecord {
  return {
    id: String(row.id),
    issueRecordId: String(row.issue_record_id),
    equipmentId: String(row.equipment_id),
    equipmentCode: String(row.equipment_code),
    equipmentName: String(row.equipment_name),
    studentName: String(row.student_name),
    studentId: String(row.student_id),
    returnedQuantity: Number(row.returned_quantity),
    returnDate: String(row.return_date),
    notes: row.notes ? String(row.notes) : '',
    createdAt: String(row.created_at),
  };
}

function mapTransactionRow(row: Record<string, unknown>): TransactionRecord {
  return {
    id: String(row.id),
    type: row.type as TransactionRecord['type'],
    equipmentId: String(row.equipment_id),
    equipmentCode: String(row.equipment_code),
    equipmentName: String(row.equipment_name),
    rfidUid: row.rfid_uid ? String(row.rfid_uid) : undefined,
    quantity: Number(row.quantity),
    studentName: row.student_name ? String(row.student_name) : undefined,
    studentId: row.student_id ? String(row.student_id) : undefined,
    issueRecordId: row.issue_record_id ? String(row.issue_record_id) : undefined,
    notes: row.notes ? String(row.notes) : '',
    createdAt: String(row.created_at),
  };
}

export async function fetchLabData(): Promise<LabDataState> {
  if (!isSupabaseConfigured || !supabase) {
    return loadLocalLabData();
  }

  const [eqRes, issueRes, returnRes, txRes] = await Promise.all([
    supabase.from('equipment').select('*').order('equipment_code', { ascending: true }),
    supabase.from('issue_records').select('*').order('created_at', { ascending: false }),
    supabase.from('return_records').select('*').order('created_at', { ascending: false }),
    supabase.from('transactions').select('*').order('created_at', { ascending: false }),
  ]);

  if (eqRes.error) throw new Error(`Supabase equipment error: ${eqRes.error.message}`);
  if (issueRes.error) throw new Error(`Supabase issue_records error: ${issueRes.error.message}`);
  if (returnRes.error) throw new Error(`Supabase return_records error: ${returnRes.error.message}`);
  if (txRes.error) throw new Error(`Supabase transactions error: ${txRes.error.message}`);

  return {
    equipment: (eqRes.data ?? []).map(mapEquipmentRow),
    issueRecords: (issueRes.data ?? []).map(mapIssueRow),
    returnRecords: (returnRes.data ?? []).map(mapReturnRow),
    transactions: (txRes.data ?? []).map(mapTransactionRow),
  };
}

export async function addEquipmentRecord(
  currentState: LabDataState,
  input: AddEquipmentInput
): Promise<LabDataState> {
  const equipmentCode = input.equipmentCode.trim().toUpperCase();
  const name = input.name.trim();
  const category = input.category.trim() || 'General Lab';
  const rfidUid = formatRfidUid(input.rfidUid);
  const totalQuantity = Math.floor(Number(input.totalQuantity));
  const description = input.description?.trim() ?? '';

  if (!equipmentCode) throw new Error('Equipment ID is required.');
  if (!name) throw new Error('Equipment name is required.');
  if (!normalizeRfidUid(rfidUid)) throw new Error('RFID tag UID is required.');
  if (!Number.isFinite(totalQuantity) || totalQuantity < 0) {
    throw new Error('Total quantity must be 0 or greater.');
  }

  const codeExists = currentState.equipment.some(
    (e) => e.equipmentCode.toUpperCase() === equipmentCode
  );
  if (codeExists) {
    throw new Error(`Equipment ID "${equipmentCode}" already exists.`);
  }

  const rfidExists = currentState.equipment.some(
    (e) => normalizeRfidUid(e.rfidUid) === normalizeRfidUid(rfidUid)
  );
  if (rfidExists) {
    throw new Error(`RFID Tag UID "${rfidUid}" is already assigned to another item.`);
  }

  const now = new Date().toISOString();

  if (!isSupabaseConfigured || !supabase) {
    const newItem: Equipment = {
      id: generateUuid(),
      equipmentCode,
      name,
      category,
      rfidUid,
      totalQuantity,
      availableQuantity: totalQuantity,
      issuedQuantity: 0,
      description,
      createdAt: now,
      updatedAt: now,
    };
    const newTx: TransactionRecord = {
      id: generateUuid(),
      type: 'EQUIPMENT_ADDED',
      equipmentId: newItem.id,
      equipmentCode: newItem.equipmentCode,
      equipmentName: newItem.name,
      rfidUid: newItem.rfidUid,
      quantity: totalQuantity,
      notes: `Added new equipment (${totalQuantity} units)`,
      createdAt: now,
    };
    const nextState: LabDataState = {
      ...currentState,
      equipment: [...currentState.equipment, newItem],
      transactions: [newTx, ...currentState.transactions],
    };
    saveLocalLabData(nextState);
    return nextState;
  }

  const { data: inserted, error: insertError } = await supabase
    .from('equipment')
    .insert({
      equipment_code: equipmentCode,
      name,
      category,
      rfid_uid: rfidUid,
      total_quantity: totalQuantity,
      available_quantity: totalQuantity,
      issued_quantity: 0,
      description,
    })
    .select()
    .single();

  if (insertError) throw new Error(insertError.message);

  const eq = mapEquipmentRow(inserted as Record<string, unknown>);
  const { error: txError } = await supabase.from('transactions').insert({
    type: 'EQUIPMENT_ADDED',
    equipment_id: eq.id,
    equipment_code: eq.equipmentCode,
    equipment_name: eq.name,
    rfid_uid: eq.rfidUid,
    quantity: totalQuantity,
    notes: `Added new equipment (${totalQuantity} units)`,
  });

  if (txError) throw new Error(txError.message);
  return fetchLabData();
}

export async function updateEquipmentRecord(
  currentState: LabDataState,
  input: UpdateEquipmentInput
): Promise<LabDataState> {
  const existing = currentState.equipment.find((e) => e.id === input.id);
  if (!existing) throw new Error('Equipment record not found.');

  const equipmentCode = input.equipmentCode.trim().toUpperCase();
  const name = input.name.trim();
  const category = input.category.trim() || 'General Lab';
  const rfidUid = formatRfidUid(input.rfidUid);
  const newTotal = Math.floor(Number(input.totalQuantity));
  const description = input.description?.trim() ?? '';

  if (!equipmentCode) throw new Error('Equipment ID is required.');
  if (!name) throw new Error('Equipment name is required.');
  if (!normalizeRfidUid(rfidUid)) throw new Error('RFID tag UID is required.');
  if (!Number.isFinite(newTotal) || newTotal < 0) {
    throw new Error('Total quantity cannot be negative.');
  }
  if (newTotal < existing.issuedQuantity) {
    throw new Error(
      `Total quantity (${newTotal}) cannot be less than currently issued quantity (${existing.issuedQuantity}).`
    );
  }

  const codeDuplicate = currentState.equipment.some(
    (e) => e.id !== input.id && e.equipmentCode.toUpperCase() === equipmentCode
  );
  if (codeDuplicate) throw new Error(`Equipment ID "${equipmentCode}" is already in use.`);

  const rfidDuplicate = currentState.equipment.some(
    (e) => e.id !== input.id && normalizeRfidUid(e.rfidUid) === normalizeRfidUid(rfidUid)
  );
  if (rfidDuplicate) throw new Error(`RFID Tag UID "${rfidUid}" is already in use.`);

  const newAvailable = newTotal - existing.issuedQuantity;
  const qtyDiff = newTotal - existing.totalQuantity;
  const now = new Date().toISOString();

  if (!isSupabaseConfigured || !supabase) {
    const updatedEquipment = currentState.equipment.map((e) =>
      e.id === input.id
        ? {
            ...e,
            equipmentCode,
            name,
            category,
            rfidUid,
            totalQuantity: newTotal,
            availableQuantity: newAvailable,
            description,
            updatedAt: now,
          }
        : e
    );

    const newTransactions = [...currentState.transactions];
    if (qtyDiff !== 0) {
      newTransactions.unshift({
        id: generateUuid(),
        type: qtyDiff > 0 ? 'QUANTITY_INCREASED' : 'QUANTITY_DECREASED',
        equipmentId: existing.id,
        equipmentCode,
        equipmentName: name,
        rfidUid,
        quantity: Math.abs(qtyDiff),
        notes: `Stock adjusted via edit (${existing.totalQuantity} → ${newTotal})`,
        createdAt: now,
      });
    }

    const nextState: LabDataState = {
      ...currentState,
      equipment: updatedEquipment,
      transactions: newTransactions,
    };
    saveLocalLabData(nextState);
    return nextState;
  }

  const { error: updateErr } = await supabase
    .from('equipment')
    .update({
      equipment_code: equipmentCode,
      name,
      category,
      rfid_uid: rfidUid,
      total_quantity: newTotal,
      available_quantity: newAvailable,
      description,
      updated_at: now,
    })
    .eq('id', input.id);

  if (updateErr) throw new Error(updateErr.message);

  if (qtyDiff !== 0) {
    const { error: txErr } = await supabase.from('transactions').insert({
      type: qtyDiff > 0 ? 'QUANTITY_INCREASED' : 'QUANTITY_DECREASED',
      equipment_id: existing.id,
      equipment_code: equipmentCode,
      equipment_name: name,
      rfid_uid: rfidUid,
      quantity: Math.abs(qtyDiff),
      notes: `Stock adjusted via edit (${existing.totalQuantity} → ${newTotal})`,
    });
    if (txErr) throw new Error(txErr.message);
  }

  return fetchLabData();
}

export async function adjustEquipmentStock(
  currentState: LabDataState,
  equipmentId: string,
  delta: number
): Promise<LabDataState> {
  const existing = currentState.equipment.find((e) => e.id === equipmentId);
  if (!existing) throw new Error('Equipment item not found.');
  if (delta === 0) return currentState;

  const newTotal = existing.totalQuantity + delta;
  const newAvailable = existing.availableQuantity + delta;

  if (newTotal < 0 || newAvailable < 0) {
    throw new Error('Available quantity cannot drop below zero.');
  }
  if (newTotal < existing.issuedQuantity) {
    throw new Error('Cannot decrease stock below currently issued units.');
  }

  const now = new Date().toISOString();
  const txType = delta > 0 ? 'QUANTITY_INCREASED' : 'QUANTITY_DECREASED';
  const note =
    delta > 0
      ? `Increased stock by ${delta} (${existing.totalQuantity} → ${newTotal})`
      : `Decreased stock by ${Math.abs(delta)} (${existing.totalQuantity} → ${newTotal})`;

  if (!isSupabaseConfigured || !supabase) {
    const nextState: LabDataState = {
      ...currentState,
      equipment: currentState.equipment.map((e) =>
        e.id === equipmentId
          ? {
              ...e,
              totalQuantity: newTotal,
              availableQuantity: newAvailable,
              updatedAt: now,
            }
          : e
      ),
      transactions: [
        {
          id: generateUuid(),
          type: txType,
          equipmentId: existing.id,
          equipmentCode: existing.equipmentCode,
          equipmentName: existing.name,
          rfidUid: existing.rfidUid,
          quantity: Math.abs(delta),
          notes: note,
          createdAt: now,
        },
        ...currentState.transactions,
      ],
    };
    saveLocalLabData(nextState);
    return nextState;
  }

  const { error: updateErr } = await supabase
    .from('equipment')
    .update({
      total_quantity: newTotal,
      available_quantity: newAvailable,
      updated_at: now,
    })
    .eq('id', equipmentId);

  if (updateErr) throw new Error(updateErr.message);

  const { error: txErr } = await supabase.from('transactions').insert({
    type: txType,
    equipment_id: existing.id,
    equipment_code: existing.equipmentCode,
    equipment_name: existing.name,
    rfid_uid: existing.rfidUid,
    quantity: Math.abs(delta),
    notes: note,
  });

  if (txErr) throw new Error(txErr.message);
  return fetchLabData();
}

export async function issueEquipmentTransaction(
  currentState: LabDataState,
  input: IssueEquipmentInput
): Promise<{ state: LabDataState; record: IssueRecord }> {
  const item = currentState.equipment.find((e) => e.id === input.equipmentId);
  if (!item) throw new Error('Selected equipment was not found.');

  const studentName = input.studentName.trim();
  const studentId = input.studentId.trim().toUpperCase();
  const qty = Math.floor(Number(input.quantity));
  const issueDate = input.issueDate || getLocalDateString();
  const dueDate = input.dueDate;
  const notes = input.notes?.trim() ?? '';

  if (!studentName) throw new Error('Student name is required.');
  if (!studentId) throw new Error('Student ID is required.');
  if (!Number.isFinite(qty) || qty <= 0) {
    throw new Error('Issue quantity must be at least 1.');
  }
  if (qty > item.availableQuantity) {
    throw new Error(
      `Cannot issue ${qty} units. Only ${item.availableQuantity} units of ${item.name} are available.`
    );
  }
  if (!dueDate) throw new Error('Expected return date is required.');
  if (dueDate < issueDate) {
    throw new Error('Expected return date cannot be earlier than the issue date.');
  }

  const now = new Date().toISOString();
  const newAvailable = item.availableQuantity - qty;
  const newIssued = item.issuedQuantity + qty;
  const txNotes = [input.viaRfid ? '[RFID Scan]' : '', notes].filter(Boolean).join(' ');

  if (!isSupabaseConfigured || !supabase) {
    const newIssueRecord: IssueRecord = {
      id: generateUuid(),
      equipmentId: item.id,
      equipmentCode: item.equipmentCode,
      equipmentName: item.name,
      rfidUid: item.rfidUid,
      studentName,
      studentId,
      issuedQuantity: qty,
      returnedQuantity: 0,
      remainingQuantity: qty,
      issueDate,
      dueDate,
      status: 'Issued',
      notes: txNotes,
      createdAt: now,
      updatedAt: now,
    };

    const newTx: TransactionRecord = {
      id: generateUuid(),
      type: 'EQUIPMENT_ISSUED',
      equipmentId: item.id,
      equipmentCode: item.equipmentCode,
      equipmentName: item.name,
      rfidUid: item.rfidUid,
      quantity: qty,
      studentName,
      studentId,
      issueRecordId: newIssueRecord.id,
      notes: txNotes || `Issued to ${studentName} (${studentId})`,
      createdAt: now,
    };

    const nextState: LabDataState = {
      ...currentState,
      equipment: currentState.equipment.map((e) =>
        e.id === item.id
          ? {
              ...e,
              availableQuantity: newAvailable,
              issuedQuantity: newIssued,
              updatedAt: now,
            }
          : e
      ),
      issueRecords: [newIssueRecord, ...currentState.issueRecords],
      transactions: [newTx, ...currentState.transactions],
    };
    saveLocalLabData(nextState);
    return { state: nextState, record: newIssueRecord };
  }

  // Supabase execution
  const { error: eqErr } = await supabase
    .from('equipment')
    .update({
      available_quantity: newAvailable,
      issued_quantity: newIssued,
      updated_at: now,
    })
    .eq('id', item.id)
    .gte('available_quantity', qty);

  if (eqErr) throw new Error(eqErr.message);

  const { data: insertedIssue, error: issueErr } = await supabase
    .from('issue_records')
    .insert({
      equipment_id: item.id,
      equipment_code: item.equipmentCode,
      equipment_name: item.name,
      rfid_uid: item.rfidUid,
      student_name: studentName,
      student_id: studentId,
      issued_quantity: qty,
      returned_quantity: 0,
      remaining_quantity: qty,
      issue_date: issueDate,
      due_date: dueDate,
      status: 'Issued',
      notes: txNotes,
    })
    .select()
    .single();

  if (issueErr) throw new Error(issueErr.message);
  const createdIssue = mapIssueRow(insertedIssue as Record<string, unknown>);

  const { error: txErr } = await supabase.from('transactions').insert({
    type: 'EQUIPMENT_ISSUED',
    equipment_id: item.id,
    equipment_code: item.equipmentCode,
    equipment_name: item.name,
    rfid_uid: item.rfidUid,
    quantity: qty,
    student_name: studentName,
    student_id: studentId,
    issue_record_id: createdIssue.id,
    notes: txNotes || `Issued to ${studentName} (${studentId})`,
  });

  if (txErr) throw new Error(txErr.message);
  const refreshed = await fetchLabData();
  return { state: refreshed, record: createdIssue };
}

export async function returnEquipmentTransaction(
  currentState: LabDataState,
  input: ReturnEquipmentInput
): Promise<{ state: LabDataState; updatedRecord: IssueRecord; updatedEquipment: Equipment }> {
  const issueRec = currentState.issueRecords.find((r) => r.id === input.issueRecordId);
  if (!issueRec) throw new Error('Issue record not found.');

  const item = currentState.equipment.find((e) => e.id === issueRec.equipmentId);
  if (!item) throw new Error('Equipment record not found.');

  const qty = Math.floor(Number(input.quantity));
  if (!Number.isFinite(qty) || qty <= 0) {
    throw new Error('Return quantity must be at least 1.');
  }
  if (qty > issueRec.remainingQuantity) {
    throw new Error(
      `Cannot return ${qty} units. Only ${issueRec.remainingQuantity} units remain unreturned.`
    );
  }
  if (qty > item.issuedQuantity) {
    throw new Error('Return quantity exceeds total issued stock for this equipment.');
  }

  const returnDate = input.returnDate || getLocalDateString();
  const now = new Date().toISOString();
  const newReturned = issueRec.returnedQuantity + qty;
  const newRemaining = issueRec.remainingQuantity - qty;
  const isComplete = newRemaining === 0;
  const newIssueStatus: IssueRecord['status'] = isComplete ? 'Returned' : 'Partially Returned';
  const txType = isComplete ? 'COMPLETE_RETURN' : 'PARTIAL_RETURN';

  const newAvailable = item.availableQuantity + qty;
  const newIssued = item.issuedQuantity - qty;
  const noteText = [input.viaRfid ? '[RFID Scan]' : '', input.notes?.trim() ?? '']
    .filter(Boolean)
    .join(' ');

  if (!isSupabaseConfigured || !supabase) {
    const updatedEquipment: Equipment = {
      ...item,
      availableQuantity: newAvailable,
      issuedQuantity: newIssued,
      updatedAt: now,
    };

    const updatedIssue: IssueRecord = {
      ...issueRec,
      returnedQuantity: newReturned,
      remainingQuantity: newRemaining,
      status: newIssueStatus,
      updatedAt: now,
    };

    const newReturnRecord: ReturnRecord = {
      id: generateUuid(),
      issueRecordId: issueRec.id,
      equipmentId: item.id,
      equipmentCode: item.equipmentCode,
      equipmentName: item.name,
      studentName: issueRec.studentName,
      studentId: issueRec.studentId,
      returnedQuantity: qty,
      returnDate,
      notes: noteText,
      createdAt: now,
    };

    const newTx: TransactionRecord = {
      id: generateUuid(),
      type: txType,
      equipmentId: item.id,
      equipmentCode: item.equipmentCode,
      equipmentName: item.name,
      rfidUid: item.rfidUid,
      quantity: qty,
      studentName: issueRec.studentName,
      studentId: issueRec.studentId,
      issueRecordId: issueRec.id,
      notes:
        noteText ||
        (isComplete
          ? `Complete return (${qty} units)`
          : `Partial return (${qty} of ${issueRec.remainingQuantity} remaining)`),
      createdAt: now,
    };

    const nextState: LabDataState = {
      equipment: currentState.equipment.map((e) => (e.id === item.id ? updatedEquipment : e)),
      issueRecords: currentState.issueRecords.map((r) => (r.id === issueRec.id ? updatedIssue : r)),
      returnRecords: [newReturnRecord, ...currentState.returnRecords],
      transactions: [newTx, ...currentState.transactions],
    };
    saveLocalLabData(nextState);
    return { state: nextState, updatedRecord: updatedIssue, updatedEquipment };
  }

  const { data: eqUpdated, error: eqErr } = await supabase
    .from('equipment')
    .update({
      available_quantity: newAvailable,
      issued_quantity: newIssued,
      updated_at: now,
    })
    .eq('id', item.id)
    .select()
    .single();

  if (eqErr) throw new Error(eqErr.message);

  const { data: issueUpdated, error: issueErr } = await supabase
    .from('issue_records')
    .update({
      returned_quantity: newReturned,
      remaining_quantity: newRemaining,
      status: newIssueStatus,
      updated_at: now,
    })
    .eq('id', issueRec.id)
    .select()
    .single();

  if (issueErr) throw new Error(issueErr.message);

  const { error: retErr } = await supabase.from('return_records').insert({
    issue_record_id: issueRec.id,
    equipment_id: item.id,
    equipment_code: item.equipmentCode,
    equipment_name: item.name,
    student_name: issueRec.studentName,
    student_id: issueRec.studentId,
    returned_quantity: qty,
    return_date: returnDate,
    notes: noteText,
  });

  if (retErr) throw new Error(retErr.message);

  const { error: txErr } = await supabase.from('transactions').insert({
    type: txType,
    equipment_id: item.id,
    equipment_code: item.equipmentCode,
    equipment_name: item.name,
    rfid_uid: item.rfidUid,
    quantity: qty,
    student_name: issueRec.studentName,
    student_id: issueRec.studentId,
    issue_record_id: issueRec.id,
    notes:
      noteText ||
      (isComplete
        ? `Complete return (${qty} units)`
        : `Partial return (${qty} of ${issueRec.remainingQuantity} remaining)`),
  });

  if (txErr) throw new Error(txErr.message);

  const refreshed = await fetchLabData();
  return {
    state: refreshed,
    updatedRecord: mapIssueRow(issueUpdated as Record<string, unknown>),
    updatedEquipment: mapEquipmentRow(eqUpdated as Record<string, unknown>),
  };
}

export async function resetDemoInventory(): Promise<LabDataState> {
  if (isSupabaseConfigured) {
    throw new Error('Demo reset is only available in Local Demo Mode.');
  }
  return resetLocalLabData();
}

export async function testSupabaseHealth(): Promise<{ ok: boolean; message: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: false,
      message: 'Supabase environment variables are not configured yet.',
    };
  }
  const { error } = await supabase.from('equipment').select('id').limit(1);
  if (error) {
    return {
      ok: false,
      message: `Connected to Supabase, but table query failed: ${error.message}`,
    };
  }
  return {
    ok: true,
    message: 'Successfully connected to Supabase PostgreSQL and verified the equipment table.',
  };
}
