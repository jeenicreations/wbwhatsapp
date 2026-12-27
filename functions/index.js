/**
 * Multi-Brand Meta Lead Auto-Distribution CRM & WhatsApp Broadcast Platform
 * Firebase Cloud Functions (Node.js 20, firebase-functions v6 / v2 API)
 *
 * Exports:
 *  - metaWebhook (GET verification challenge + POST Leadgen & WhatsApp Cloud API events)
 *  - sendWhatsAppBroadcast (HTTPS Callable — rate-limited multi-brand WhatsApp campaign sender)
 *  - onBroadcastStatusUpdated (Firestore trigger — executes broadcasts scheduled/queued via DB)
 */

const crypto = require('crypto');
const axios = require('axios');
const admin = require('firebase-admin');
const { onRequest, onCall, HttpsError } = require('firebase-functions/v2/https');
const { onDocumentWritten } = require('firebase-functions/v2/firestore');
const logger = require('firebase-functions/logger');

admin.initializeApp();
const db = admin.firestore();

const GRAPH_VERSION = process.env.META_GRAPH_API_VERSION || 'v21.0';
const GRAPH_BASE = `https://graph.facebook.com/${GRAPH_VERSION}`;
const META_ACCESS_TOKEN = process.env.META_ACCESS_TOKEN || '';
const META_VERIFY_TOKEN = process.env.META_VERIFY_TOKEN || '';
const META_APP_SECRET = process.env.META_APP_SECRET || '';
const DEFAULT_WA_PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID || '';
const WELCOME_TEMPLATE = process.env.WHATSAPP_WELCOME_TEMPLATE || 'lead_welcome_template';
const EMPLOYEE_ALERT_TEMPLATE = process.env.WHATSAPP_EMPLOYEE_ALERT_TEMPLATE || 'employee_lead_alert';
const ENABLE_EMPLOYEE_ALERT = process.env.ENABLE_EMPLOYEE_WHATSAPP_ALERT === 'true';

// ---------------------------------------------------------------------------
// Utility Helpers
// ---------------------------------------------------------------------------

/**
 * Strictly normalize any Indian phone number to +91XXXXXXXXXX format.
 * Returns null if fewer than 10 valid digits are found.
 */
function normalizeIndianPhone(raw) {
  if (!raw) return null;
  let digits = String(raw).replace(/\D/g, '');
  if (!digits) return null;

  // Handle international prefix 0091
  if (digits.startsWith('0091') && digits.length >= 14) {
    digits = digits.slice(4);
  }
  // Handle leading country code 91 with 12 digits
  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  }
  // Handle leading trunk 0 with 11 digits
  if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  // Take last 10 digits if extra prefix remains
  if (digits.length > 10) {
    digits = digits.slice(-10);
  }
  if (digits.length !== 10) return null;
  return `+91${digits}`;
}

/**
 * Convert +91XXXXXXXXXX to Meta Graph API recipient format (91XXXXXXXXXX).
 */
function toMetaRecipient(normalizedPhone) {
  return String(normalizedPhone || '').replace(/^\+/, '');
}

/**
 * Verify X-Hub-Signature-256 header from Meta webhooks when META_APP_SECRET is set.
 */
function verifyMetaSignature(req) {
  if (!META_APP_SECRET) return true;
  const sigHeader = req.get('x-hub-signature-256');
  if (!sigHeader || !req.rawBody) return false;
  const expected =
    'sha256=' +
    crypto.createHmac('sha256', META_APP_SECRET).update(req.rawBody).digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(sigHeader), Buffer.from(expected));
  } catch {
    return false;
  }
}

/**
 * Sleep helper for rate-limiting WhatsApp Cloud API batches.
 */
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Extract field value from Meta Leadgen field_data array.
 */
function extractLeadField(fieldData, candidateNames) {
  if (!Array.isArray(fieldData)) return '';
  const lowerCandidates = candidateNames.map((n) => n.toLowerCase());
  const match = fieldData.find((f) =>
    lowerCandidates.includes(String(f.name || '').toLowerCase())
  );
  if (!match || !Array.isArray(match.values) || !match.values.length) return '';
  return String(match.values[0]).trim();
}

/**
 * Resolve brand/company doc by Meta pageId or WhatsApp phoneNumberId.
 */
async function resolveCompany({ pageId, phoneNumberId }) {
  if (pageId) {
    const snap = await db
      .collection('companies')
      .where('pageId', '==', String(pageId))
      .limit(1)
      .get();
    if (!snap.empty) {
      return { id: snap.docs[0].id, ...snap.docs[0].data() };
    }
  }
  if (phoneNumberId) {
    const snap = await db
      .collection('companies')
      .where('whatsappPhoneNumberId', '==', String(phoneNumberId))
      .limit(1)
      .get();
    if (!snap.empty) {
      return { id: snap.docs[0].id, ...snap.docs[0].data() };
    }
  }
  return null;
}

/**
 * Fetch Meta Leadgen form details using Graph API.
 */
async function fetchLeadgenDetails(leadgenId) {
  if (!META_ACCESS_TOKEN) {
    logger.warn('META_ACCESS_TOKEN is missing; cannot fetch leadgen details from Graph API.');
    return null;
  }
  const url = `${GRAPH_BASE}/${leadgenId}`;
  const response = await axios.get(url, {
    params: {
      access_token: META_ACCESS_TOKEN,
      fields: 'id,created_time,field_data,campaign_name,ad_name,adset_name,form_id,platform',
    },
    timeout: 10000,
  });
  return response.data;
}

/**
 * Send a WhatsApp Cloud API template or media message.
 */
async function sendWhatsAppMessage({ phoneNumberId, payload }) {
  const senderId = phoneNumberId || DEFAULT_WA_PHONE_NUMBER_ID;
  if (!META_ACCESS_TOKEN || !senderId) {
    throw new Error('Missing META_ACCESS_TOKEN or WhatsApp phoneNumberId.');
  }
  const url = `${GRAPH_BASE}/${senderId}/messages`;
  const response = await axios.post(url, payload, {
    headers: {
      Authorization: `Bearer ${META_ACCESS_TOKEN}`,
      'Content-Type': 'application/json',
    },
    timeout: 15000,
  });
  return response.data;
}

/**
 * Send approved welcome template to a new lead via WhatsApp Cloud API.
 */
async function sendWelcomeTemplate({ leadName, phone, company }) {
  if (!META_ACCESS_TOKEN) return;
  const companyName = company?.name || 'Our Team';
  const payload = {
    messaging_product: 'whatsapp',
    to: toMetaRecipient(phone),
    type: 'template',
    template: {
      name: WELCOME_TEMPLATE,
      language: { code: 'en' },
      components: [
        {
          type: 'body',
          parameters: [
            { type: 'text', text: leadName || 'Valued Customer' },
            { type: 'text', text: companyName },
          ],
        },
      ],
    },
  };
  await sendWhatsAppMessage({
    phoneNumberId: company?.whatsappPhoneNumberId || DEFAULT_WA_PHONE_NUMBER_ID,
    payload,
  });
}

/**
 * Optionally alert the assigned employee via WhatsApp Cloud API.
 */
async function sendEmployeeAlert({ employee, leadName, leadPhone, companyName, phoneNumberId }) {
  if (!ENABLE_EMPLOYEE_ALERT || !META_ACCESS_TOKEN || !employee?.phone) return;
  const empPhone = normalizeIndianPhone(employee.phone);
  if (!empPhone) return;

  const payload = {
    messaging_product: 'whatsapp',
    to: toMetaRecipient(empPhone),
    type: 'template',
    template: {
      name: EMPLOYEE_ALERT_TEMPLATE,
      language: { code: 'en' },
      components: [
        {
          type: 'body',
          parameters: [
            { type: 'text', text: leadName || 'Valued Customer' },
            { type: 'text', text: leadPhone },
            { type: 'text', text: companyName || 'General Brand' },
          ],
        },
      ],
    },
  };
  await sendWhatsAppMessage({ phoneNumberId, payload });
}

// ---------------------------------------------------------------------------
// Dynamic Round-Robin Assignment & Duplicate Prevention (Transaction-Safe)
// ---------------------------------------------------------------------------

/**
 * Core lead ingestion engine shared by Meta Leadgen and WhatsApp webhooks.
 * - Deduplicates by normalized +91 phone number.
 * - If existing: appends brand via arrayUnion and adds a timestamped note.
 * - If new: assigns next active employee via Firestore transaction round-robin pointer.
 */
async function ingestLead({
  name,
  rawPhone,
  email = '',
  company,
  campaignName = 'Organic / Direct',
  adSource = 'Meta Lead Ad',
  incomingNote = '',
}) {
  const phone = normalizeIndianPhone(rawPhone);
  if (!phone) {
    logger.warn('Skipping lead with invalid phone number:', { rawPhone, adSource });
    return { status: 'skipped_invalid_phone' };
  }

  const cleanName = (name && String(name).trim()) || 'Valued Customer';
  const companyName = company?.name || 'General Inquiry';
  const nowIso = new Date().toISOString();
  const nowTs = admin.firestore.FieldValue.serverTimestamp();

  // 1. Check duplicate by normalized phone
  const existingSnap = await db
    .collection('leads')
    .where('phone', '==', phone)
    .limit(1)
    .get();

  if (!existingSnap.empty) {
    const docRef = existingSnap.docs[0].ref;
    const noteText =
      incomingNote ||
      `Re-inquired for ${companyName} via ${adSource}${campaignName ? ` (${campaignName})` : ''}`;

    await docRef.update({
      interestedBrands: admin.firestore.FieldValue.arrayUnion(companyName),
      notes: admin.firestore.FieldValue.arrayUnion({
        text: noteText,
        addedBy: 'Meta Webhook',
        timestamp: nowIso,
      }),
      updatedAt: nowTs,
    });

    logger.info('Updated existing lead with new brand interest', {
      leadId: docRef.id,
      phone,
      companyName,
    });
    return { status: 'deduplicated_updated', leadId: docRef.id, isNew: false };
  }

  // 2. New lead -> Dynamic Round-Robin assignment inside a Firestore Transaction
  const pointerRef = db.collection('system_settings').doc('round_robin_pointer');
  let assignedEmployee = null;
  let newLeadId = null;

  await db.runTransaction(async (tx) => {
    const pointerDoc = await tx.get(pointerRef);
    const pointerData = pointerDoc.exists ? pointerDoc.data() : { lastEmployeeIndex: -1 };

    const activeEmpSnap = await tx.get(
      db.collection('employees').where('isActive', '==', true)
    );

    const eligibleEmployees = [];
    activeEmpSnap.forEach((doc) => {
      eligibleEmployees.push({ id: doc.id, ...doc.data() });
    });

    // Deterministic order so pointer index stays stable across requests
    eligibleEmployees.sort((a, b) => a.id.localeCompare(b.id));

    // Prefer employees assigned to this brand; fallback to all active employees
    const brandMatched = eligibleEmployees.filter(
      (emp) =>
        Array.isArray(emp.assignedBrands) &&
        emp.assignedBrands.some(
          (b) => b.toLowerCase() === companyName.toLowerCase() || b === '*'
        )
    );
    const pool = brandMatched.length > 0 ? brandMatched : eligibleEmployees;

    let nextIndex = 0;
    if (pool.length > 0) {
      const lastIndex =
        typeof pointerData.lastEmployeeIndex === 'number'
          ? pointerData.lastEmployeeIndex
          : -1;
      nextIndex = (lastIndex + 1) % pool.length;
      assignedEmployee = pool[nextIndex];
    }

    const leadRef = db.collection('leads').doc();
    newLeadId = leadRef.id;

    const notes = [];
    if (incomingNote) {
      notes.push({
        text: incomingNote,
        addedBy: 'Meta Webhook',
        timestamp: nowIso,
      });
    } else {
      notes.push({
        text: `Lead captured via ${adSource}${campaignName ? ` — Campaign: ${campaignName}` : ''}`,
        addedBy: 'System',
        timestamp: nowIso,
      });
    }

    tx.set(leadRef, {
      name: cleanName,
      phone,
      email: email ? String(email).trim() : '',
      interestedBrands: [companyName],
      primaryBrand: companyName,
      campaignName: campaignName || 'Direct',
      adSource,
      assignedEmployeeId: assignedEmployee ? assignedEmployee.id : null,
      assignedEmployeeName: assignedEmployee ? assignedEmployee.name : 'Unassigned',
      status: 'New',
      notes,
      createdAt: nowTs,
      updatedAt: nowTs,
    });

    if (assignedEmployee) {
      const empRef = db.collection('employees').doc(assignedEmployee.id);
      tx.update(empRef, {
        lastAssignedAt: nowTs,
        totalLeadsAssigned: admin.firestore.FieldValue.increment(1),
      });
      tx.set(
        pointerRef,
        {
          lastEmployeeIndex: nextIndex,
          updatedAt: nowTs,
        },
        { merge: true }
      );
    }
  });

  // 3. Fire-and-forget customer welcome message & optional employee alert
  try {
    await sendWelcomeTemplate({ leadName: cleanName, phone, company });
  } catch (err) {
    logger.error('Failed to send WhatsApp welcome template', {
      phone,
      error: err?.response?.data || err.message,
    });
  }

  if (assignedEmployee) {
    try {
      await sendEmployeeAlert({
        employee: assignedEmployee,
        leadName: cleanName,
        leadPhone: phone,
        companyName,
        phoneNumberId: company?.whatsappPhoneNumberId || DEFAULT_WA_PHONE_NUMBER_ID,
      });
    } catch (err) {
      logger.error('Failed to send employee WhatsApp alert', {
        employeeId: assignedEmployee.id,
        error: err?.response?.data || err.message,
      });
    }
  }

  logger.info('Created new lead via Round-Robin', {
    leadId: newLeadId,
    phone,
    companyName,
    assignedEmployeeId: assignedEmployee?.id || null,
  });

  return {
    status: 'created',
    leadId: newLeadId,
    assignedEmployeeId: assignedEmployee?.id || null,
    isNew: true,
  };
}

// ---------------------------------------------------------------------------
// A. metaWebhook (HTTP GET verification + POST real-time ingestion)
// ---------------------------------------------------------------------------

exports.metaWebhook = onRequest(
  {
    region: 'asia-south1',
    timeoutSeconds: 60,
    memory: '256MiB',
  },
  async (req, res) => {
    // GET: Meta Webhook Verification Handshake
    if (req.method === 'GET') {
      const mode = req.query['hub.mode'];
      const token = req.query['hub.verify_token'];
      const challenge = req.query['hub.challenge'];

      let expectedToken = META_VERIFY_TOKEN;
      if (!expectedToken) {
        const settingDoc = await db
          .collection('system_settings')
          .doc('round_robin_pointer')
          .get();
        if (settingDoc.exists) {
          expectedToken = settingDoc.data().metaVerifyToken || '';
        }
      }

      if (mode === 'subscribe' && token && token === expectedToken) {
        logger.info('Meta Webhook verified successfully.');
        return res.status(200).send(challenge);
      }

      logger.warn('Meta Webhook verification failed.', { mode, hasToken: Boolean(token) });
      return res.sendStatus(403);
    }

    // POST: Incoming Meta Leadgen & WhatsApp Cloud API Events
    if (req.method === 'POST') {
      if (!verifyMetaSignature(req)) {
        logger.warn('Rejected webhook with invalid X-Hub-Signature-256');
        return res.sendStatus(401);
      }

      const body = req.body || {};
      const entries = Array.isArray(body.entry) ? body.entry : [];

      try {
        for (const entry of entries) {
          const entryId = entry.id; // Page ID (Lead Ads) or WABA ID (WhatsApp)
          const changes = Array.isArray(entry.changes) ? entry.changes : [];

          for (const change of changes) {
            const field = change.field;
            const value = change.value || {};

            // ---- 1. Facebook / Instagram Lead Ads (`leadgen`) ----
            if (field === 'leadgen' && value.leadgen_id) {
              const pageId = value.page_id || entryId;
              const company = await resolveCompany({ pageId });
              const leadDetails = await fetchLeadgenDetails(value.leadgen_id);
              const fieldData = leadDetails?.field_data || [];

              const fullName =
                extractLeadField(fieldData, ['full_name', 'name']) ||
                [
                  extractLeadField(fieldData, ['first_name']),
                  extractLeadField(fieldData, ['last_name']),
                ]
                  .filter(Boolean)
                  .join(' ') ||
                'Valued Customer';

              const rawPhone = extractLeadField(fieldData, [
                'phone_number',
                'phone',
                'mobile_number',
                'mobile',
                'whatsapp_number',
              ]);
              const email = extractLeadField(fieldData, ['email', 'email_address']);
              const campaignName =
                leadDetails?.campaign_name || leadDetails?.ad_name || 'Meta Lead Form';

              await ingestLead({
                name: fullName,
                rawPhone,
                email,
                company,
                campaignName,
                adSource: 'Meta Lead Ad',
              });
            }

            // ---- 2. WhatsApp Cloud API Incoming Messages (`messages`) ----
            if (field === 'messages' && Array.isArray(value.messages)) {
              const phoneNumberId = value.metadata?.phone_number_id || DEFAULT_WA_PHONE_NUMBER_ID;
              const company = await resolveCompany({ phoneNumberId });
              const contacts = Array.isArray(value.contacts) ? value.contacts : [];

              for (const msg of value.messages) {
                const senderPhone = msg.from;
                const contact = contacts.find((c) => c.wa_id === senderPhone);
                const profileName = contact?.profile?.name || 'Valued Customer';
                const messageText =
                  msg.type === 'text'
                    ? msg.text?.body || ''
                    : msg.type === 'button'
                    ? msg.button?.text || ''
                    : `[${msg.type} message]`;

                const campaignName =
                  msg.referral?.headline || msg.referral?.source_type || 'Click-to-WhatsApp';

                await ingestLead({
                  name: profileName,
                  rawPhone: senderPhone,
                  company,
                  campaignName,
                  adSource: 'WhatsApp',
                  incomingNote: messageText
                    ? `WhatsApp message: "${messageText.slice(0, 280)}"`
                    : '',
                });
              }
            }
          }
        }

        return res.status(200).send('EVENT_RECEIVED');
      } catch (err) {
        logger.error('Error processing metaWebhook event', {
          error: err?.response?.data || err.message,
          stack: err.stack,
        });
        // Always return 200 to Meta after logging to prevent infinite retry storms
        return res.status(200).send('EVENT_ERROR_LOGGED');
      }
    }

    return res.status(405).send('Method Not Allowed');
  }
);

// ---------------------------------------------------------------------------
// B. Broadcast Execution Engine
// ---------------------------------------------------------------------------

/**
 * Build a WhatsApp Cloud API message payload supporting:
 * - text | image | video | document header
 * - Dynamic body variables: {{1}} Lead Name, {{2}} Company Name, {{3}} Today's Price
 */
function buildBroadcastPayload({ recipientPhone, lead, broadcast }) {
  const to = toMetaRecipient(recipientPhone);
  const leadName = lead.name || 'Valued Customer';
  const companyName = lead.primaryBrand || (lead.interestedBrands && lead.interestedBrands[0]) || 'Our Brand';
  const todayPrice = broadcast.variables?.todayPrice || 'Best Offer';
  const offerLink = broadcast.variables?.offerLink || '';

  const templateName = (broadcast.templateName || '').trim();

  // Preferred production mode: Approved Meta WhatsApp Template
  if (templateName) {
    const components = [];

    if (
      broadcast.mediaUrl &&
      ['image', 'video', 'document'].includes(broadcast.messageType)
    ) {
      const mediaObject = { link: broadcast.mediaUrl };
      if (broadcast.messageType === 'document') {
        mediaObject.filename = `${(broadcast.title || 'offer').replace(/\s+/g, '_')}.pdf`;
      }
      components.push({
        type: 'header',
        parameters: [
          {
            type: broadcast.messageType,
            [broadcast.messageType]: mediaObject,
          },
        ],
      });
    }

    components.push({
      type: 'body',
      parameters: [
        { type: 'text', text: leadName },
        { type: 'text', text: companyName },
        { type: 'text', text: String(todayPrice) },
      ],
    });

    return {
      messaging_product: 'whatsapp',
      to,
      type: 'template',
      template: {
        name: templateName,
        language: { code: 'en' },
        components,
      },
    };
  }

  // Fallback for 24h customer-service window direct messages
  const renderedBody = String(broadcast.bodyText || '')
    .replace(/\{\{1\}\}|\{\{Lead_Name\}\}/gi, leadName)
    .replace(/\{\{2\}\}|\{\{Company_Name\}\}/gi, companyName)
    .replace(/\{\{3\}\}|\{\{Today_Price\}\}/gi, String(todayPrice))
    .replace(/\{\{Offer_Link\}\}/gi, offerLink);

  if (broadcast.messageType === 'image' && broadcast.mediaUrl) {
    return {
      messaging_product: 'whatsapp',
      to,
      type: 'image',
      image: { link: broadcast.mediaUrl, caption: renderedBody },
    };
  }
  if (broadcast.messageType === 'video' && broadcast.mediaUrl) {
    return {
      messaging_product: 'whatsapp',
      to,
      type: 'video',
      video: { link: broadcast.mediaUrl, caption: renderedBody },
    };
  }
  if (broadcast.messageType === 'document' && broadcast.mediaUrl) {
    return {
      messaging_product: 'whatsapp',
      to,
      type: 'document',
      document: {
        link: broadcast.mediaUrl,
        caption: renderedBody,
        filename: `${(broadcast.title || 'brochure').replace(/\s+/g, '_')}.pdf`,
      },
    };
  }

  return {
    messaging_product: 'whatsapp',
    to,
    type: 'text',
    text: { body: renderedBody, preview_url: true },
  };
}

/**
 * Execute a broadcast document in rate-limited batches with live progress updates.
 */
async function executeBroadcast(broadcastId) {
  const broadcastRef = db.collection('broadcasts').doc(broadcastId);
  const broadcastSnap = await broadcastRef.get();

  if (!broadcastSnap.exists) {
    throw new HttpsError('not-found', `Broadcast ${broadcastId} does not exist.`);
  }

  const broadcast = broadcastSnap.data();
  if (broadcast.status === 'Completed') {
    return { broadcastId, alreadyCompleted: true, stats: broadcast.stats };
  }

  const targetBrands = Array.isArray(broadcast.targetBrands) ? broadcast.targetBrands : [];
  const targetStatuses = Array.isArray(broadcast.targetStatuses)
    ? broadcast.targetStatuses
    : [];

  // Fetch matching leads and deduplicate by normalized phone
  const leadsSnap = await db.collection('leads').get();
  const uniqueByPhone = new Map();

  leadsSnap.forEach((doc) => {
    const lead = { id: doc.id, ...doc.data() };
    const phone = normalizeIndianPhone(lead.phone);
    if (!phone) return;

    const brandMatch =
      targetBrands.length === 0 ||
      targetBrands.includes('ALL') ||
      (Array.isArray(lead.interestedBrands) &&
        lead.interestedBrands.some((b) => targetBrands.includes(b))) ||
      targetBrands.includes(lead.primaryBrand);

    const statusMatch =
      targetStatuses.length === 0 ||
      targetStatuses.includes('ALL') ||
      targetStatuses.includes(lead.status);

    if (brandMatch && statusMatch && !uniqueByPhone.has(phone)) {
      uniqueByPhone.set(phone, { ...lead, phone });
    }
  });

  // Resolve sender phone number ID map by company name
  const companiesSnap = await db.collection('companies').get();
  const companyPhoneIdMap = new Map();
  companiesSnap.forEach((doc) => {
    const data = doc.data();
    if (data.name && data.whatsappPhoneNumberId) {
      companyPhoneIdMap.set(data.name.toLowerCase(), data.whatsappPhoneNumberId);
    }
  });

  const recipients = Array.from(uniqueByPhone.values());
  const total = recipients.length;

  await broadcastRef.update({
    status: 'Sending',
    startedAt: admin.firestore.FieldValue.serverTimestamp(),
    'stats.total': total,
    'stats.sent': 0,
    'stats.failed': 0,
  });

  const BATCH_SIZE = 20;
  const BATCH_DELAY_MS = 1000; // Rate limit to stay well inside Meta tier quotas
  let sent = 0;
  let failed = 0;

  for (let i = 0; i < recipients.length; i += BATCH_SIZE) {
    const batch = recipients.slice(i, i + BATCH_SIZE);

    const results = await Promise.allSettled(
      batch.map((lead) => {
        const payload = buildBroadcastPayload({
          recipientPhone: lead.phone,
          lead,
          broadcast,
        });
        const companyKey = String(lead.primaryBrand || '').toLowerCase();
        const phoneNumberId =
          companyPhoneIdMap.get(companyKey) || DEFAULT_WA_PHONE_NUMBER_ID;

        return sendWhatsAppMessage({ phoneNumberId, payload });
      })
    );

    results.forEach((res) => {
      if (res.status === 'fulfilled') {
        sent += 1;
      } else {
        failed += 1;
        logger.warn('Broadcast send failure for recipient', {
          broadcastId,
          reason: res.reason?.response?.data || res.reason?.message,
        });
      }
    });

    await broadcastRef.update({
      'stats.sent': sent,
      'stats.failed': failed,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    if (i + BATCH_SIZE < recipients.length) {
      await sleep(BATCH_DELAY_MS);
    }
  }

  await broadcastRef.update({
    status: 'Completed',
    completedAt: admin.firestore.FieldValue.serverTimestamp(),
    'stats.total': total,
    'stats.sent': sent,
    'stats.failed': failed,
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  return { broadcastId, total, sent, failed };
}

/**
 * HTTPS Callable function invoked by Admin Broadcast Studio.
 */
exports.sendWhatsAppBroadcast = onCall(
  {
    region: 'asia-south1',
    timeoutSeconds: 540,
    memory: '512MiB',
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Authentication required.');
    }

    // Verify admin role
    const empDoc = await db.collection('employees').doc(request.auth.uid).get();
    const isAdmin =
      request.auth.token.role === 'admin' ||
      (empDoc.exists && empDoc.data().role === 'admin');

    if (!isAdmin) {
      throw new HttpsError('permission-denied', 'Only Admins can send broadcasts.');
    }

    const { broadcastId } = request.data || {};
    if (!broadcastId || typeof broadcastId !== 'string') {
      throw new HttpsError('invalid-argument', 'broadcastId is required.');
    }

    return executeBroadcast(broadcastId);
  }
);

/**
 * Optional Firestore Trigger: automatically sends broadcasts if created/updated
 * with status === 'Queued'.
 */
exports.onBroadcastQueued = onDocumentWritten(
  {
    document: 'broadcasts/{broadcastId}',
    region: 'asia-south1',
    timeoutSeconds: 540,
    memory: '512MiB',
  },
  async (event) => {
    const after = event.data?.after?.data();
    const before = event.data?.before?.data();
    if (!after) return;
    if (after.status === 'Queued' && before?.status !== 'Queued') {
      await executeBroadcast(event.params.broadcastId);
    }
  }
);
