# NexusLead CRM — Production Deployment & Meta Cloud API Guide

Complete step-by-step instructions to deploy the **Multi-Brand Meta Lead Auto-Distribution CRM & WhatsApp Broadcast Platform** with Firebase and connect it to Meta Lead Ads + WhatsApp Cloud API.

---

## 1. Prerequisites
- Node.js 20+ installed
- Firebase CLI installed: `npm install -g firebase-tools`
- A Firebase Project on the **Blaze (Pay-as-you-go)** plan (required for outbound HTTP calls from Cloud Functions to Meta Graph API)
- A Meta Business Portfolio with:
  - A Meta App (Business type)
  - Lead Ads access on your 20+ Facebook/Instagram Pages
  - WhatsApp Business Account (WABA) + Phone Number ID

---

## 2. Configure Firebase Services
1. In the Firebase Console, enable:
   - **Authentication** → Email/Password provider
   - **Cloud Firestore** → Production mode (`asia-south1` recommended for India)
   - **Cloud Storage** → Default bucket
   - **Cloud Functions**
2. Copy `.env.example` to `.env` in the project root and fill in your Firebase Web App keys:
   ```bash
   cp .env.example .env
   ```
3. Copy `functions/.env.example` to `functions/.env` and fill in your Meta secrets:
   ```bash
   cp functions/.env.example functions/.env
   ```
   Required keys:
   - `META_ACCESS_TOKEN`: Permanent System User Token with `leads_retrieval`, `pages_show_list`, `pages_read_engagement`, `whatsapp_business_messaging`, `whatsapp_business_management`.
   - `META_VERIFY_TOKEN`: Any strong secret string (must match what you enter in Meta Webhook setup).
   - `META_APP_SECRET`: From **Meta App Dashboard → Settings → Basic → App Secret** (used for `X-Hub-Signature-256` verification).
   - `WHATSAPP_PHONE_NUMBER_ID`: Default sender Phone Number ID from **WhatsApp → API Setup**.

---

## 3. Install & Deploy Backend + Rules + Hosting
```bash
# Login & select your Firebase project
firebase login
firebase use --add

# Install frontend & functions dependencies
npm install
cd functions && npm install && cd ..

# Deploy Firestore rules, indexes, Storage rules, and Cloud Functions
firebase deploy --only firestore:rules,firestore:indexes,storage,functions

# Build and deploy the React frontend
npm run build
firebase deploy --only hosting
```

After deploying functions, copy the printed URL for `metaWebhook`:
```
https://asia-south1-<YOUR_PROJECT_ID>.cloudfunctions.net/metaWebhook
```

---

## 4. Seed Your First Admin Account
1. In **Firebase Console → Authentication → Users**, create your admin user (e.g., `admin@yourdomain.com`). Copy the **User UID**.
2. In **Firestore → `employees` collection**, create a document with **Document ID = `<User UID>`**:
   ```json
   {
     "name": "Admin User",
     "email": "admin@yourdomain.com",
     "phone": "+919820000001",
     "role": "admin",
     "assignedBrands": ["*"],
     "isActive": true,
     "lastAssignedAt": null,
     "totalLeadsAssigned": 0
   }
   ```
3. Log into the deployed app and add your 20+ AI companies under **Companies & Team** with each brand's exact **Meta Page ID** and **WhatsApp Phone Number ID**.

---

## 5. Configure Meta Webhook (`leadgen` & `messages`)
1. Go to [Meta for Developers](https://developers.facebook.com/) → Your App.
2. **For Facebook / Instagram Lead Ads**:
   - Add the **Webhooks** product.
   - Select object **Page** → click **Subscribe to this object**.
   - **Callback URL**: `https://asia-south1-<YOUR_PROJECT_ID>.cloudfunctions.net/metaWebhook`
   - **Verify Token**: exact value of `META_VERIFY_TOKEN`
   - Click **Verify and Save**.
   - Subscribe to the **`leadgen`** field.
   - Ensure your App/System User subscribes each of your 20+ Pages to the app webhook.
3. **For Click-to-WhatsApp Ads & Incoming Messages**:
   - In **WhatsApp → Configuration → Webhook**, enter the same Callback URL and Verify Token.
   - Subscribe to the **`messages`** field.

---

## 6. Create Approved WhatsApp Message Templates
In **WhatsApp Manager → Message Templates**, create and submit these templates for approval:

### A. Welcome Template (`lead_welcome_template`)
- **Category**: Utility / Marketing
- **Language**: English (`en`)
- **Body**:
  ```
  Hi {{1}}! Thank you for contacting {{2}}. Our specialist has received your inquiry and will call you shortly with today's best offer.
  ```
  - `{{1}}` = Lead Name
  - `{{2}}` = Company / Brand Name

### B. Broadcast Price/Offer Template (`daily_price_offer_v2`)
- **Category**: Marketing
- **Language**: English (`en`)
- **Header** (optional): Image / Video / Document
- **Body**:
  ```
  Hi {{1}}! Today's exclusive price for {{2}} is just {{3}}. Limited slots open till midnight — reply YES or click below to lock your offer!
  ```
  - `{{1}}` = Lead Name
  - `{{2}}` = Company / Brand Name
  - `{{3}}` = Today's Price (₹)

### C. Optional Employee Alert Template (`employee_lead_alert`)
- **Category**: Utility
- **Body**:
  ```
  New Lead Assigned! Name: {{1}}, Phone: {{2}}, Brand: {{3}}. Please call within 5 minutes.
  ```
  Set `ENABLE_EMPLOYEE_WHATSAPP_ALERT=true` in `functions/.env` to activate.

---

## 7. Security Verification Checklist
- [x] `firestore.rules` restricts employees to reading/updating only leads where `assignedEmployeeId == request.auth.uid`.
- [x] `metaWebhook` validates `X-Hub-Signature-256` using `META_APP_SECRET`.
- [x] Phone numbers are strictly normalized to `+91XXXXXXXXXX` to guarantee zero duplicate leads across Meta Lead Ads and WhatsApp.
- [x] Round-Robin runs inside a Firestore Transaction to prevent race conditions during high ad-traffic spikes.
- [x] Broadcasts send in rate-limited batches of 20 with live `sent` / `failed` progress updates.
