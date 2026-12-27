# wbwhatsapp — Multi-Brand Meta Lead Auto-Distribution CRM & WhatsApp Broadcast Platform

Production-ready, mobile-responsive CRM & WhatsApp Cloud API platform built with **React (Vite)**, **Tailwind CSS**, and **Firebase** (Firestore, Auth, Storage, Cloud Functions).

## Features
- **Multi-Brand Lead Capture**: Meta Lead Ads (`leadgen`) & Click-to-WhatsApp (`messages`) webhooks with strict `+91XXXXXXXXXX` normalization and duplicate prevention (`interestedBrands` arrayUnion).
- **Transaction-Safe Round-Robin Engine**: Automatically distributes new leads across active telecallers with brand affinity and pause/resume toggles.
- **Admin Master CRM (`/admin`)**: Real-time KPIs, multi-brand/employee/status/date filters, manual lead creation, CSV import/export, and inline reassignment.
- **Companies & Team Manager (`/admin/settings`)**: Manage 20+ AI companies, Meta Page IDs, WhatsApp Phone Number IDs, and unlimited employees.
- **WhatsApp Broadcast Studio (`/admin/broadcasts`)**: Target specific brands & statuses, live unique recipient count, media uploader, dynamic `{{1}}`/`{{2}}`/`{{3}}` variables, and Live WhatsApp Mobile Preview.
- **Employee Mobile Portal (`/employee`)**: Mobile-first calling desk with one-tap `Call Now` (`tel:`), `WhatsApp Chat` (`wa.me`), status pills, and follow-up notes.

## Quick Start
```bash
npm install
npm run dev
```

See [`DEPLOYMENT_GUIDE.md`](./DEPLOYMENT_GUIDE.md) for Firebase & Meta Cloud API setup instructions.
