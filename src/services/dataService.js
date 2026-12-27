/**
 * Unified Data Service
 * Automatically uses live Firebase Firestore / Storage / Cloud Functions when configured,
 * and seamlessly falls back to a localStorage-backed reactive store in Demo Mode.
 */
import {
  collection,
  doc,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  onSnapshot,
  query,
  where,
  orderBy,
  serverTimestamp,
  arrayUnion,
  runTransaction,
  increment,
} from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { httpsCallable } from 'firebase/functions';
import { db, storage, functions, isFirebaseConfigured } from '../lib/firebase';
import { normalizeIndianPhone } from '../lib/phone';
import {
  INITIAL_COMPANIES,
  INITIAL_EMPLOYEES,
  INITIAL_LEADS,
  INITIAL_BROADCASTS,
} from '../lib/seedData';

const DEMO_KEYS = {
  companies: 'nexuslead_demo_companies_v1',
  employees: 'nexuslead_demo_employees_v1',
  leads: 'nexuslead_demo_leads_v1',
  broadcasts: 'nexuslead_demo_broadcasts_v1',
  settings: 'nexuslead_demo_settings_v1',
};

const listeners = {
  companies: new Set(),
  employees: new Set(),
  leads: new Set(),
  broadcasts: new Set(),
  settings: new Set(),
};

function readDemo(key, fallback) {
  try {
    const raw = localStorage.getItem(DEMO_KEYS[key]);
    if (!raw) {
      localStorage.setItem(DEMO_KEYS[key], JSON.stringify(fallback));
      return structuredClone(fallback);
    }
    return JSON.parse(raw);
  } catch {
    return structuredClone(fallback);
  }
}

function writeDemo(key, data) {
  localStorage.setItem(DEMO_KEYS[key], JSON.stringify(data));
  listeners[key].forEach((cb) => cb(structuredClone(data)));
}

function makeId(prefix = 'id') {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

// ---------------------------------------------------------------------------
// Real-Time Subscriptions
// ---------------------------------------------------------------------------

export function subscribeCompanies(cb) {
  if (isFirebaseConfigured) {
    const q = query(collection(db, 'companies'), orderBy('name', 'asc'));
    return onSnapshot(q, (snap) => {
      cb(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
  }
  cb(readDemo('companies', INITIAL_COMPANIES));
  listeners.companies.add(cb);
  return () => listeners.companies.delete(cb);
}

export function subscribeEmployees(cb) {
  if (isFirebaseConfigured) {
    const q = query(collection(db, 'employees'), orderBy('name', 'asc'));
    return onSnapshot(q, (snap) => {
      cb(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
  }
  cb(readDemo('employees', INITIAL_EMPLOYEES));
  listeners.employees.add(cb);
  return () => listeners.employees.delete(cb);
}

export function subscribeLeads(cb, { employeeId = null } = {}) {
  if (isFirebaseConfigured) {
    const q = employeeId
      ? query(
          collection(db, 'leads'),
          where('assignedEmployeeId', '==', employeeId),
          orderBy('createdAt', 'desc')
        )
      : query(collection(db, 'leads'), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snap) => {
      cb(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
  }
  const emit = (all) => {
    const filtered = employeeId
      ? all.filter((l) => l.assignedEmployeeId === employeeId)
      : all;
    const sorted = [...filtered].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    cb(sorted);
  };
  emit(readDemo('leads', INITIAL_LEADS));
  listeners.leads.add(emit);
  return () => listeners.leads.delete(emit);
}

export function subscribeBroadcasts(cb) {
  if (isFirebaseConfigured) {
    const q = query(collection(db, 'broadcasts'), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snap) => {
      cb(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
  }
  cb(readDemo('broadcasts', INITIAL_BROADCASTS));
  listeners.broadcasts.add(cb);
  return () => listeners.broadcasts.delete(cb);
}

export function subscribeSystemSettings(cb) {
  const defaultSettings = { id: 'round_robin_pointer', lastEmployeeIndex: 0, metaVerifyToken: 'nexuslead_verify_2026' };
  if (isFirebaseConfigured) {
    return onSnapshot(doc(db, 'system_settings', 'round_robin_pointer'), (snap) => {
      cb(snap.exists() ? { id: snap.id, ...snap.data() } : defaultSettings);
    });
  }
  cb(readDemo('settings', defaultSettings));
  listeners.settings.add(cb);
  return () => listeners.settings.delete(cb);
}

// ---------------------------------------------------------------------------
// Companies CRUD
// ---------------------------------------------------------------------------

export async function saveCompany(company) {
  if (isFirebaseConfigured) {
    if (company.id) {
      const { id, ...rest } = company;
      await updateDoc(doc(db, 'companies', id), rest);
      return id;
    }
    const res = await addDoc(collection(db, 'companies'), {
      ...company,
      isActive: company.isActive ?? true,
      createdAt: serverTimestamp(),
    });
    return res.id;
  }

  const all = readDemo('companies', INITIAL_COMPANIES);
  if (company.id) {
    const updated = all.map((c) => (c.id === company.id ? { ...c, ...company } : c));
    writeDemo('companies', updated);
    return company.id;
  }
  const newItem = {
    ...company,
    id: makeId('c'),
    isActive: company.isActive ?? true,
    createdAt: new Date().toISOString(),
  };
  writeDemo('companies', [newItem, ...all]);
  return newItem.id;
}

export async function deleteCompany(companyId) {
  if (isFirebaseConfigured) {
    await deleteDoc(doc(db, 'companies', companyId));
    return;
  }
  const all = readDemo('companies', INITIAL_COMPANIES).filter((c) => c.id !== companyId);
  writeDemo('companies', all);
}

// ---------------------------------------------------------------------------
// Employees CRUD
// ---------------------------------------------------------------------------

export async function saveEmployee(employee) {
  const normalizedPhone = normalizeIndianPhone(employee.phone) || employee.phone || '';
  if (isFirebaseConfigured) {
    if (employee.id) {
      const { id, ...rest } = employee;
      await updateDoc(doc(db, 'employees', id), { ...rest, phone: normalizedPhone });
      return id;
    }
    const res = await addDoc(collection(db, 'employees'), {
      ...employee,
      phone: normalizedPhone,
      role: employee.role || 'employee',
      assignedBrands: employee.assignedBrands || ['*'],
      isActive: employee.isActive ?? true,
      lastAssignedAt: null,
      totalLeadsAssigned: 0,
    });
    return res.id;
  }

  const all = readDemo('employees', INITIAL_EMPLOYEES);
  if (employee.id) {
    const updated = all.map((e) =>
      e.id === employee.id ? { ...e, ...employee, phone: normalizedPhone } : e
    );
    writeDemo('employees', updated);
    return employee.id;
  }
  const newItem = {
    ...employee,
    id: makeId('emp'),
    phone: normalizedPhone,
    role: employee.role || 'employee',
    assignedBrands: employee.assignedBrands?.length ? employee.assignedBrands : ['*'],
    isActive: employee.isActive ?? true,
    lastAssignedAt: null,
    totalLeadsAssigned: 0,
  };
  writeDemo('employees', [...all, newItem]);
  return newItem.id;
}

export async function toggleEmployeeActive(employeeId, nextActive) {
  if (isFirebaseConfigured) {
    await updateDoc(doc(db, 'employees', employeeId), { isActive: nextActive });
    return;
  }
  const all = readDemo('employees', INITIAL_EMPLOYEES).map((e) =>
    e.id === employeeId ? { ...e, isActive: nextActive } : e
  );
  writeDemo('employees', all);
}

export async function deleteEmployee(employeeId) {
  if (isFirebaseConfigured) {
    await deleteDoc(doc(db, 'employees', employeeId));
    return;
  }
  const all = readDemo('employees', INITIAL_EMPLOYEES).filter((e) => e.id !== employeeId);
  writeDemo('employees', all);
}

export async function bulkImportEmployees(rows) {
  let added = 0;
  for (const r of rows) {
    const name = (r.name || '').trim();
    const email = (r.email || '').trim();
    if (!name || !email) continue;
    const brands = r.assignedbrands
      ? r.assignedbrands.split(/[|,]/).map((b) => b.trim()).filter(Boolean)
      : ['*'];
    await saveEmployee({
      name,
      email,
      phone: r.phone || '',
      role: (r.role || 'employee').toLowerCase() === 'admin' ? 'admin' : 'employee',
      assignedBrands: brands.length ? brands : ['*'],
      isActive: true,
    });
    added += 1;
  }
  return added;
}

// ---------------------------------------------------------------------------
// Leads CRUD + Duplicate Prevention + Round-Robin Engine
// ---------------------------------------------------------------------------

export async function addLeadWithRoundRobin({
  name,
  phone,
  email = '',
  primaryBrand,
  campaignName = 'Manual Entry',
  adSource = 'Manual',
  addedBy = 'Admin',
}) {
  const normalizedPhone = normalizeIndianPhone(phone);
  if (!normalizedPhone) {
    throw new Error('Please enter a valid 10-digit Indian mobile number.');
  }
  const cleanName = (name || '').trim() || 'Valued Customer';
  const brand = primaryBrand || 'General Inquiry';
  const nowIso = new Date().toISOString();

  if (isFirebaseConfigured) {
    // 1. Duplicate check by normalized phone
    const existingSnap = await getDocs(
      query(collection(db, 'leads'), where('phone', '==', normalizedPhone))
    );
    if (!existingSnap.empty) {
      const refDoc = existingSnap.docs[0].ref;
      await updateDoc(refDoc, {
        interestedBrands: arrayUnion(brand),
        notes: arrayUnion({
          text: `Re-inquired for ${brand} via ${adSource}`,
          addedBy,
          timestamp: nowIso,
        }),
        updatedAt: serverTimestamp(),
      });
      return { id: refDoc.id, deduplicated: true };
    }

    // 2. Round-Robin assignment inside Firestore transaction
    const pointerRef = doc(db, 'system_settings', 'round_robin_pointer');
    let assignedEmp = null;
    let leadId = null;

    await runTransaction(db, async (tx) => {
      const pointerDoc = await tx.get(pointerRef);
      const lastIndex = pointerDoc.exists()
        ? pointerDoc.data().lastEmployeeIndex ?? -1
        : -1;

      const empSnap = await getDocs(
        query(collection(db, 'employees'), where('isActive', '==', true))
      );
      const activeEmps = empSnap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => a.id.localeCompare(b.id));

      const matched = activeEmps.filter(
        (e) =>
          Array.isArray(e.assignedBrands) &&
          e.assignedBrands.some((b) => b === '*' || b.toLowerCase() === brand.toLowerCase())
      );
      const pool = matched.length ? matched : activeEmps;
      const nextIndex = pool.length ? (lastIndex + 1) % pool.length : 0;
      assignedEmp = pool.length ? pool[nextIndex] : null;

      const newRef = doc(collection(db, 'leads'));
      leadId = newRef.id;
      tx.set(newRef, {
        name: cleanName,
        phone: normalizedPhone,
        email: email.trim(),
        interestedBrands: [brand],
        primaryBrand: brand,
        campaignName,
        adSource,
        assignedEmployeeId: assignedEmp?.id || null,
        assignedEmployeeName: assignedEmp?.name || 'Unassigned',
        status: 'New',
        notes: [
          {
            text: `Lead added via ${adSource}${campaignName ? ` (${campaignName})` : ''}`,
            addedBy,
            timestamp: nowIso,
          },
        ],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (assignedEmp) {
        tx.update(doc(db, 'employees', assignedEmp.id), {
          lastAssignedAt: serverTimestamp(),
          totalLeadsAssigned: increment(1),
        });
        tx.set(pointerRef, { lastEmployeeIndex: nextIndex }, { merge: true });
      }
    });

    return { id: leadId, deduplicated: false, assignedEmployeeName: assignedEmp?.name || 'Unassigned' };
  }

  // Demo Mode: Deduplicate + Round-Robin
  const leads = readDemo('leads', INITIAL_LEADS);
  const existing = leads.find((l) => l.phone === normalizedPhone);
  if (existing) {
    const updatedBrands = Array.from(new Set([...(existing.interestedBrands || []), brand]));
    const updatedLeads = leads.map((l) =>
      l.id === existing.id
        ? {
            ...l,
            interestedBrands: updatedBrands,
            notes: [
              ...(l.notes || []),
              { text: `Re-inquired for ${brand} via ${adSource}`, addedBy, timestamp: nowIso },
            ],
            updatedAt: nowIso,
          }
        : l
    );
    writeDemo('leads', updatedLeads);
    return { id: existing.id, deduplicated: true, assignedEmployeeName: existing.assignedEmployeeName };
  }

  const employees = readDemo('employees', INITIAL_EMPLOYEES);
  const settings = readDemo('settings', { id: 'round_robin_pointer', lastEmployeeIndex: 0 });
  const activeEmps = employees
    .filter((e) => e.isActive && e.role !== 'admin')
    .sort((a, b) => a.id.localeCompare(b.id));
  const brandMatched = activeEmps.filter(
    (e) =>
      Array.isArray(e.assignedBrands) &&
      e.assignedBrands.some((b) => b === '*' || b.toLowerCase() === brand.toLowerCase())
  );
  const pool = brandMatched.length ? brandMatched : activeEmps;
  const nextIndex = pool.length ? ((settings.lastEmployeeIndex ?? -1) + 1) % pool.length : 0;
  const assignedEmp = pool.length ? pool[nextIndex] : null;

  const newLead = {
    id: makeId('l'),
    name: cleanName,
    phone: normalizedPhone,
    email: email.trim(),
    interestedBrands: [brand],
    primaryBrand: brand,
    campaignName,
    adSource,
    assignedEmployeeId: assignedEmp?.id || null,
    assignedEmployeeName: assignedEmp?.name || 'Unassigned',
    status: 'New',
    notes: [
      {
        text: `Lead captured via ${adSource}${campaignName ? ` (${campaignName})` : ''}`,
        addedBy,
        timestamp: nowIso,
      },
    ],
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  writeDemo('leads', [newLead, ...leads]);

  if (assignedEmp) {
    const updatedEmps = employees.map((e) =>
      e.id === assignedEmp.id
        ? {
            ...e,
            lastAssignedAt: nowIso,
            totalLeadsAssigned: (e.totalLeadsAssigned || 0) + 1,
          }
        : e
    );
    writeDemo('employees', updatedEmps);
    writeDemo('settings', { ...settings, lastEmployeeIndex: nextIndex });
  }

  return {
    id: newLead.id,
    deduplicated: false,
    assignedEmployeeName: assignedEmp?.name || 'Unassigned',
  };
}

export async function bulkImportLeads(rows, fallbackBrand = 'World Building', addedBy = 'CSV Import') {
  let created = 0;
  let deduplicated = 0;
  let skipped = 0;

  for (const row of rows) {
    const rawPhone = row.phone || row.mobile || row['phone number'] || row.whatsapp || '';
    if (!normalizeIndianPhone(rawPhone)) {
      skipped += 1;
      continue;
    }
    const res = await addLeadWithRoundRobin({
      name: row.name || row['full name'] || 'Valued Customer',
      phone: rawPhone,
      email: row.email || '',
      primaryBrand: row.brand || row.company || fallbackBrand,
      campaignName: row.campaign || 'CSV Bulk Upload',
      adSource: row.adsource || row.source || 'Manual',
      addedBy,
    });
    if (res.deduplicated) deduplicated += 1;
    else created += 1;
  }
  return { created, deduplicated, skipped };
}

export async function updateLeadStatus(leadId, status) {
  if (isFirebaseConfigured) {
    await updateDoc(doc(db, 'leads', leadId), {
      status,
      updatedAt: serverTimestamp(),
    });
    return;
  }
  const all = readDemo('leads', INITIAL_LEADS).map((l) =>
    l.id === leadId ? { ...l, status, updatedAt: new Date().toISOString() } : l
  );
  writeDemo('leads', all);
}

export async function addLeadNote(leadId, text, addedBy) {
  const cleanText = String(text || '').trim();
  if (!cleanText) return;
  const noteObj = {
    text: cleanText,
    addedBy: addedBy || 'Team Member',
    timestamp: new Date().toISOString(),
  };

  if (isFirebaseConfigured) {
    await updateDoc(doc(db, 'leads', leadId), {
      notes: arrayUnion(noteObj),
      updatedAt: serverTimestamp(),
    });
    return;
  }
  const all = readDemo('leads', INITIAL_LEADS).map((l) =>
    l.id === leadId
      ? { ...l, notes: [...(l.notes || []), noteObj], updatedAt: noteObj.timestamp }
      : l
  );
  writeDemo('leads', all);
}

export async function reassignLead(leadId, employee) {
  if (isFirebaseConfigured) {
    await updateDoc(doc(db, 'leads', leadId), {
      assignedEmployeeId: employee?.id || null,
      assignedEmployeeName: employee?.name || 'Unassigned',
      updatedAt: serverTimestamp(),
    });
    return;
  }
  const all = readDemo('leads', INITIAL_LEADS).map((l) =>
    l.id === leadId
      ? {
          ...l,
          assignedEmployeeId: employee?.id || null,
          assignedEmployeeName: employee?.name || 'Unassigned',
          updatedAt: new Date().toISOString(),
        }
      : l
  );
  writeDemo('leads', all);
}

export async function updateMetaVerifyToken(token) {
  if (isFirebaseConfigured) {
    await setDoc(
      doc(db, 'system_settings', 'round_robin_pointer'),
      { metaVerifyToken: token },
      { merge: true }
    );
    return;
  }
  const settings = readDemo('settings', { id: 'round_robin_pointer', lastEmployeeIndex: 0 });
  writeDemo('settings', { ...settings, metaVerifyToken: token });
}

// ---------------------------------------------------------------------------
// Broadcast Media Upload & Execution
// ---------------------------------------------------------------------------

export async function uploadBroadcastMedia(file, onProgress) {
  if (!file) return '';
  if (isFirebaseConfigured) {
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storageRef = ref(storage, `broadcast-media/${Date.now()}_${safeName}`);
    return new Promise((resolve, reject) => {
      const task = uploadBytesResumable(storageRef, file);
      task.on(
        'state_changed',
        (snap) => {
          if (onProgress) {
            onProgress(Math.round((snap.bytesTransferred / snap.totalBytes) * 100));
          }
        },
        reject,
        async () => {
          const url = await getDownloadURL(task.snapshot.ref);
          resolve(url);
        }
      );
    });
  }

  // Demo Mode: local preview URL
  if (onProgress) onProgress(100);
  return URL.createObjectURL(file);
}

export async function createAndSendBroadcast(broadcastData, recipientCount) {
  const isScheduled = Boolean(broadcastData.scheduledAt);
  const initialDoc = {
    ...broadcastData,
    status: isScheduled ? 'Draft' : 'Sending',
    stats: {
      total: recipientCount,
      sent: 0,
      delivered: 0,
      read: 0,
      failed: 0,
    },
    createdAt: isFirebaseConfigured ? serverTimestamp() : new Date().toISOString(),
  };

  if (isFirebaseConfigured) {
    const docRef = await addDoc(collection(db, 'broadcasts'), initialDoc);
    if (!isScheduled) {
      const sendFn = httpsCallable(functions, 'sendWhatsAppBroadcast');
      await sendFn({ broadcastId: docRef.id });
    }
    return docRef.id;
  }

  // Demo Mode: save + simulate progressive sending updates
  const id = makeId('bc');
  const newBc = { ...initialDoc, id, createdAt: new Date().toISOString() };
  const all = readDemo('broadcasts', INITIAL_BROADCASTS);
  writeDemo('broadcasts', [newBc, ...all]);

  if (!isScheduled) {
    setTimeout(() => {
      const sent = Math.max(0, recipientCount - Math.floor(recipientCount * 0.01));
      const delivered = Math.max(0, sent - Math.floor(sent * 0.03));
      const read = Math.max(0, Math.floor(delivered * 0.72));
      const failed = recipientCount - sent;
      const latest = readDemo('broadcasts', INITIAL_BROADCASTS).map((b) =>
        b.id === id
          ? {
              ...b,
              status: 'Completed',
              stats: { total: recipientCount, sent, delivered, read, failed },
            }
          : b
      );
      writeDemo('broadcasts', latest);
    }, 1800);
  }
  return id;
}

export function resetDemoData() {
  Object.values(DEMO_KEYS).forEach((k) => localStorage.removeItem(k));
  listeners.companies.forEach((cb) => cb(readDemo('companies', INITIAL_COMPANIES)));
  listeners.employees.forEach((cb) => cb(readDemo('employees', INITIAL_EMPLOYEES)));
  listeners.leads.forEach((cb) => cb(readDemo('leads', INITIAL_LEADS)));
  listeners.broadcasts.forEach((cb) => cb(readDemo('broadcasts', INITIAL_BROADCASTS)));
}
