# CODEC DMS — Cloud Document Management System

<div align="center">
  <h3>🔐 Secure · Real-time · Version-controlled</h3>
  <p>Built with Next.js · Node.js · AWS S3 · PostgreSQL</p>
</div>

---

## Features

| Feature | Details |
|---|---|
| 🔐 **Auth** | JWT access tokens (15m) + httpOnly refresh (7d), bcrypt passwords |
| 📄 **Document CRUD** | Upload, list, view, soft-delete — files stored in AWS S3 |
| 🔒 **Encryption** | AES-256-GCM client-side + SSE-S3 server-side at rest |
| 📚 **Version Control** | Every upload creates a new version; restore any previous version |
| 👥 **Permissions** | Share with email, set VIEWER / EDITOR / ADMIN role, revoke |
| ⚡ **Real-time** | Socket.io — live user presence in document rooms |
| 🔍 **Search & Tags** | Full-text search on name/description, filter by tag, date, type |
| 📋 **Audit Logs** | Every action logged (user, IP, resource, time) — admin view |

---

## Project Structure

```
codec-dms/
├── backend/          ← Node.js + Express API (port 5000)
│   ├── prisma/schema.prisma
│   ├── src/
│   │   ├── config/   ← database.js, s3.js, socket.js
│   │   ├── middleware/ ← auth.js, auditLog.js, errorHandler.js
│   │   ├── modules/  ← auth, documents, versions, permissions, search, tags, audit
│   │   ├── utils/    ← encryption.js, s3Utils.js
│   │   └── server.js
│   └── .env.example
└── frontend/         ← Next.js 14 App Router (port 3000)
    ├── app/
    │   ├── login/, register/
    │   ├── dashboard/
    │   ├── documents/[id]/
    │   └── admin/audit-logs/
    ├── components/layout/Sidebar.tsx
    ├── lib/api.ts, auth-context.tsx
    └── .env.local.example
```

---

## Quick Start

### 1. Backend Setup

```bash
cd codec-dms/backend
cp .env.example .env
# Edit .env — fill in your DATABASE_URL, AWS keys, JWT secrets
npm install
npx prisma migrate dev --name init
npm run dev
# ✅ API running on http://localhost:5000
```

### 2. Frontend Setup

```bash
cd codec-dms/frontend
cp .env.local.example .env.local
# Edit .env.local if needed (defaults point to localhost:5000)
npm install
npm run dev
# ✅ App running on http://localhost:3000
```

### 3. AWS S3 Bucket Setup

1. Create an S3 bucket in your AWS console
2. Enable **Server-Side Encryption** (SSE-S3 or SSE-KMS)
3. Set a bucket policy allowing your IAM user `s3:PutObject`, `s3:GetObject`, `s3:DeleteObject`
4. Add credentials to backend `.env`

### 4. First Admin User

After registering, update your user's role to `ADMIN` in the database:

```sql
UPDATE "User" SET role = 'ADMIN' WHERE email = 'your@email.com';
```

---

## API Reference

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register |
| POST | `/api/auth/login` | Login |
| GET | `/api/documents` | List documents |
| POST | `/api/documents/upload` | Upload file |
| GET | `/api/documents/:id` | Get document + presigned URL |
| POST | `/api/documents/:id/version` | Upload new version |
| DELETE | `/api/documents/:id` | Soft delete |
| GET | `/api/versions/:docId` | List versions |
| POST | `/api/versions/:docId/restore/:vId` | Restore version |
| POST | `/api/permissions/:docId/share` | Share with user |
| DELETE | `/api/permissions/:docId/revoke/:uid` | Revoke access |
| GET | `/api/search?q=...&tags=...` | Search documents |
| GET | `/api/audit/logs` | Audit logs (admin) |
