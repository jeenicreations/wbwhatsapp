/**
 * Live Firebase Data Service
 * Connects directly to Firestore, Storage, and Cloud Functions.
 * Zero mock/sample data — starts completely empty until real data arrives.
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
import { db, storage, functions } from '../lib/firebase';
import { normalizeIndianPhone } from '../lib/phone';

function requireDb() {
  if (!db) {
    throw new Error('Firebase Firestore is not configured. Check your .env file.');
  }
  return db;
}

// ---------------------------------------------------------------------------
// Real-Time Firestore Subscriptions
// ---------------------------------------------------------------------------

export function subscribeCompanies(cb, onError) {
  if (!db) {
    cb([]);
    return () => {};
  }
  const q = query(collection(db, 'companies'), orderBy('name', 'asc'));
  return onSnapshot(
    q,
    (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    (err) => {
      console.error('companies subscription error:', err);
      cb([]);
      if (onError) onError(err);
    }
  );
}

export function subscribeEmployees(cb, onError) {
  if (!db) {
    cb([]);
    return () => {};
  }
  const q = query(collection(db, 'employees'), orderBy('name', 'asc'));
  return onSnapshot(
    q,
    (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    (err) => {
      console.error('employees subscription error:', err);
      cb([]);
      if (onError) onError(err);
    }
  );
}

export function subscribeLeads(cb, { employeeId = null, onError = null } = {}) {
  if (!db) {
    cb([]);
    return () => {};
  }
  const q = employeeId
    ? query(
        collection(db, 'leads'),
        where('assignedEmployeeId', '==', employeeId),
        orderBy('createdAt', 'desc')
      )
    : query(collection(db, 'leads'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    (err) => {
      console.error('leads subscription error:', err);
      cb([]);
      if (onError) onError(err);
    }
  );
}

export function subscribeBroadcasts(cb, onError) {
  if (!db) {
    cb([]);
    return () => {};
  }
  const q = query(collection(db, 'broadcasts'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
    (err) => {
      console.error('broadcasts subscription error:', err);
      cb([]);
      if (onError) onError(err);
    }
  );
}

export function subscribeSystemSettings(cb, onError) {
  const emptySettings = { id: 'round_robin_pointer', lastEmployeeIndex: 0, metaVerifyToken: '' };
  if (!db) {
    cb(emptySettings);
    return () => {};
  }
  return onSnapshot(
    doc(db, 'system_settings', 'round_robin_pointer'),
    (snap) => {
      cb(snap.exists() ? { id: snap.id, ...snap.data() } : emptySettings);
    },
    (err) => {
      console.error('system_settings subscription error:', err);
      cb(emptySettings);
      if (onError) onError(err);
    }
  );
}

// ---------------------------------------------------------------------------
// Companies CRUD
// ---------------------------------------------------------------------------

export async function saveCompany(company) {
  const database = requireDb();
  if (company.id) {
    const { id, ...rest } = company;
    await updateDoc(doc(database, 'companies', id), rest);
    return id;
  }
  const res = await addDoc(collection(database, 'companies'), {
    ...company,
    isActive: company.isActive ?? true,
    createdAt: serverTimestamp(),
  });
  return res.id;
}

export async function deleteCompany(companyId) {
  const database = requireDb();
  await deleteDoc(doc(database, 'companies', companyId));
}

// ---------------------------------------------------------------------------
// Employees CRUD
// ---------------------------------------------------------------------------

export async function saveEmployee(employee) {
  const database = requireDb();
  const normalizedPhone = normalizeIndianPhone(employee.phone) || employee.phone || '';
  if (employee.id) {
    const { id, ...rest } = employee;
    await updateDoc(doc(database, 'employees', id), { ...rest, phone: normalizedPhone });
    return id;
  }
  const res = await addDoc(collection(database, 'employees'), {
    ...employee,
    phone: normalizedPhone,
    role: employee.role || 'employee',
    assignedBrands: employee.assignedBrands?.length ? employee.assignedBrands : ['*'],
    isActive: employee.isActive ?? true,
    lastAssignedAt: null,
    totalLeadsAssigned: 0,
  });
  return res.id;
}

export async function toggleEmployeeActive(employeeId, nextActive) {
  const database = requireDb();
  await updateDoc(doc(database, 'employees', employeeId), { isActive: nextActive });
}

export async function deleteEmployee(employeeId) {
  const database = requireDb();
  await deleteDoc(doc(database, 'employees', employeeId));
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
  const database = requireDb();
  const normalizedPhone = normalizeIndianPhone(phone);
  if (!normalizedPhone) {
    throw new Error('Please enter a valid 10-digit Indian mobile number.');
  }
  const cleanName = (name || '').trim() || 'Valued Customer';
  const brand = (primaryBrand || '').trim() || 'General Inquiry';
  const nowIso = new Date().toISOString();

  // 1. Duplicate check by normalized phone
  const existingSnap = await getDocs(
    query(collection(database, 'leads'), where('phone', '==', normalizedPhone))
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
  const pointerRef = doc(database, 'system_settings', 'round_robin_pointer');
  let assignedEmp = null;
  let leadId = null;

  const empSnap = await getDocs(
    query(collection(database, 'employees'), where('isActive', '==', true))
  );
  const activeEmps = empSnap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .filter((e) => e.role !== 'admin')
    .sort((a, b) => a.id.localeCompare(b.id));

  await runTransaction(database, async (tx) => {
    const pointerDoc = await tx.get(pointerRef);
    const lastIndex = pointerDoc.exists()
      ? pointerDoc.data().lastEmployeeIndex ?? -1
      : -1;

    const matched = activeEmps.filter(
      (e) =>
        Array.isArray(e.assignedBrands) &&
        e.assignedBrands.some((b) => b === '*' || b.toLowerCase() === brand.toLowerCase())
    );
    const pool = matched.length ? matched : activeEmps;
    const nextIndex = pool.length ? (lastIndex + 1) % pool.length : 0;
    assignedEmp = pool.length ? pool[nextIndex] : null;

    const newRef = doc(collection(database, 'leads'));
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
      tx.update(doc(database, 'employees', assignedEmp.id), {
        lastAssignedAt: serverTimestamp(),
        totalLeadsAssigned: increment(1),
      });
      tx.set(pointerRef, { lastEmployeeIndex: nextIndex }, { merge: true });
    }
  });

  return {
    id: leadId,
    deduplicated: false,
    assignedEmployeeName: assignedEmp?.name || 'Unassigned',
  };
}

export async function bulkImportLeads(rows, fallbackBrand = 'General Inquiry', addedBy = 'CSV Import') {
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
  const database = requireDb();
  await updateDoc(doc(database, 'leads', leadId), {
    status,
    updatedAt: serverTimestamp(),
  });
}

export async function addLeadNote(leadId, text, addedBy) {
  const database = requireDb();
  const cleanText = String(text || '').trim();
  if (!cleanText) return;
  const noteObj = {
    text: cleanText,
    addedBy: addedBy || 'Team Member',
    timestamp: new Date().toISOString(),
  };
  await updateDoc(doc(database, 'leads', leadId), {
    notes: arrayUnion(noteObj),
    updatedAt: serverTimestamp(),
  });
}

export async function reassignLead(leadId, employee) {
  const database = requireDb();
  await updateDoc(doc(database, 'leads', leadId), {
    assignedEmployeeId: employee?.id || null,
    assignedEmployeeName: employee?.name || 'Unassigned',
    updatedAt: serverTimestamp(),
  });
}

export async function updateMetaVerifyToken(token) {
  const database = requireDb();
  await setDoc(
    doc(database, 'system_settings', 'round_robin_pointer'),
    { metaVerifyToken: token },
    { merge: true }
  );
}

// ---------------------------------------------------------------------------
// Broadcast Media Upload & Execution
// ---------------------------------------------------------------------------

export async function uploadBroadcastMedia(file, onProgress) {
  if (!file) return '';
  if (!storage) {
    throw new Error('Firebase Storage is not configured.');
  }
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

export async function createAndSendBroadcast(broadcastData, recipientCount) {
  const database = requireDb();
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
    createdAt: serverTimestamp(),
  };

  const docRef = await addDoc(collection(database, 'broadcasts'), initialDoc);
  if (!isScheduled && functions) {
    const sendFn = httpsCallable(functions, 'sendWhatsAppBroadcast');
    await sendFn({ broadcastId: docRef.id });
  }
  return docRef.id;
}
