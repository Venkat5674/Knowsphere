# KnowSphere — AI-Powered Document Intelligence & RAG Platform

**KnowSphere** is a full-stack Retrieval-Augmented Generation (RAG) platform that lets users upload PDF and DOCX documents, store originals in Supabase Storage, index 768-dimension semantic embeddings in Supabase PostgreSQL (`pgvector`), and converse with their documents using Google Gemini with verifiable source citations.

--- 

## Features

- **Secure Authentication**: Registration, login, logout, BCrypt password hashing, and HttpOnly JWT cookie sessions with CSRF origin/header checks.
- **Document Management**: Drag-and-drop PDF & DOCX uploads with extension, MIME, and file-signature validation, upload progress indicator, live processing status polling (`UPLOADING`, `UPLOADED`, `PROCESSING`, `COMPLETED`, `FAILED`), search, retry failed jobs, and cascade deletion.
- **Document Processing Pipeline**: Apache PDFBox (page-preserving PDF extraction) and Apache POI (DOCX paragraphs & tables), token-aware overlapping chunking (~1,000 tokens / ~150 overlap), batched `gemini-embedding-001` (768d) embeddings with retries, and transactional idempotent storage in `pgvector`.
- **Grounded RAG AI Chat**: Scoped retrieval across all processed documents, a single document, or multiple selected documents; cosine similarity search strictly filtered by the authenticated user's ID; `gemini-2.5-flash` primary generation with automatic failover to `gemini-2.5-flash-lite`; strict refusal (`"I couldn't find sufficient information about this in your uploaded documents."`) when context is insufficient.
- **Source Citations & Conversation History**: Expandable citation cards displaying document filename, page number (when available), relevance score, and exact source excerpt; persistent multi-conversation history, copy answer, regenerate response, clear chat, and delete conversation.
- **Modern SaaS Interface**: Light and dark themes, responsive sidebar workspace, Overview Dashboard, Chat History, and Settings built purely in React JavaScript (`.jsx`).

---

## Architecture

```text
React 19 SPA (.jsx / Vite / Tailwind v4)
   │  Axios (HttpOnly JWT Cookie + X-Requested-With)
   ▼
Spring Boot 3.4.5 REST API (Java 21 + Spring Security + Bucket4j)
   ├── Supabase Storage REST API ────► Private Bucket ("documents")
   ├── Apache PDFBox / POI ──────────► Page-aware Text Extraction & Chunking
   ├── Spring AI 1.1.0 (Google GenAI)
   │      ├── gemini-embedding-001 (768d) ──► Query & Chunk Embeddings
   │      └── gemini-2.5-flash / flash-lite ► Grounded Answer Synthesis
   └── Supabase PostgreSQL + pgvector
          ├── Flyway Migrations (V1 Schema + HNSW Index, V2 match_document_chunks)
          └── Strict per-user ownership isolation on all tables & queries
```

---

## Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19 (JavaScript `.jsx` only), Vite, React Router DOM, Axios, Tailwind CSS v4, Lucide React, React Markdown |
| Backend | Java 21, Spring Boot 3.4.5, Spring Web, Spring Data JPA, Spring Security, Spring AI 1.1.0, Maven |
| AI Models | Google Gemini API — `gemini-2.5-flash` (primary), `gemini-2.5-flash-lite` (backup), `gemini-embedding-001` (768 dims) |
| Database & Vector Store | Supabase PostgreSQL, `pgvector` (`vector(768)` + HNSW cosine index), Flyway migrations |
| Object Storage | Supabase Storage |
| Document Parsing | Apache PDFBox 3.0.4 (PDF), Apache POI 5.4.0 (DOCX) |
| Testing | JUnit 5, Mockito, Spring Boot Test, Vitest, React Testing Library |

---

## System Requirements & Prerequisites

- **Java Development Kit (JDK) 21** (`java -version`)
- **Apache Maven 3.9+** (`mvn -version`)
- **Node.js 20+** and **npm 10+** (`node -v`, `npm -v`)
- **Google Gemini API Key** (from Google AI Studio)
- **Supabase Project** (PostgreSQL database + Storage bucket)

---

## Step 1: Google Gemini API Key Setup

1. Open [Google AI Studio](https://aistudio.google.com/apikey) and create an API key.
2. Save the key securely; you will place it in `knowsphere-backend/.env` as `GEMINI_API_KEY`.
3. Never place `GEMINI_API_KEY` in `knowsphere-frontend/.env`.

---

## Step 2: Supabase Setup (PostgreSQL, pgvector, and Storage)

### 1. Enable `pgvector`
In your Supabase Dashboard, open **SQL Editor** and run:
```sql
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS vector;
```
*(Flyway migration `V1` also runs these statements automatically if your DB role has extension privileges.)*

### 2. Create the Private Storage Bucket
1. Open **Storage → Buckets → New bucket**.
2. Name the bucket **`documents`**.
3. Keep **Public bucket** unchecked (**Private**). The backend accesses objects using `SUPABASE_SERVICE_ROLE_KEY`.

### 3. Gather Connection Credentials
- **Supabase URL**: Project Settings → API → Project URL (`https://<project-ref>.supabase.co`)
- **Service Role Key**: Project Settings → API → `service_role` secret key
- **Database JDBC URL**: Project Settings → Database → Connection string (Direct or Session Pooler):
  `jdbc:postgresql://db.<project-ref>.supabase.co:5432/postgres?sslmode=require`

---

## Step 3: Environment Variable Configuration

### Backend (`knowsphere/knowsphere-backend/.env`)

**Windows PowerShell:**
```powershell
cd knowsphere\knowsphere-backend
Copy-Item .env.example .env
```

**Windows CMD:**
```cmd
cd knowsphere\knowsphere-backend
copy .env.example .env
```

Edit `.env` with your real values:
```env
GEMINI_API_KEY=your_gemini_api_key
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
SUPABASE_DB_URL=jdbc:postgresql://db.your-project-ref.supabase.co:5432/postgres?sslmode=require
SUPABASE_DB_USERNAME=postgres
SUPABASE_DB_PASSWORD=your_database_password
JWT_SECRET=replace-with-a-random-secret-at-least-32-characters-long
SUPABASE_STORAGE_BUCKET=documents
CORS_ALLOWED_ORIGINS=http://localhost:5173
```

Generate a strong 64-character `JWT_SECRET` in PowerShell:
```powershell
-join ((48..57) + (65..90) + (97..122) | Get-Random -Count 64 | ForEach-Object {[char]$_})
```

### Frontend (`knowsphere/knowsphere-frontend/.env`)

**Windows PowerShell:**
```powershell
cd knowsphere\knowsphere-frontend
Copy-Item .env.example .env
```

**Windows CMD:**
```cmd
cd knowsphere\knowsphere-frontend
copy .env.example .env
```

Verify `.env` contains:
```env
VITE_API_BASE_URL=http://localhost:8080/api
```

---

## Step 4: Database Migrations & Backend Execution

Flyway automatically runs `V1__enable_extensions_and_core_tables.sql` and `V2__create_vector_search_function.sql` when Spring Boot starts (`spring.flyway.enabled=true`, `spring.jpa.hibernate.ddl-auto=validate`).

**Windows PowerShell / CMD:**
```powershell
cd knowsphere\knowsphere-backend
mvn clean test
mvn spring-boot:run
```

Verify health endpoint:
```powershell
Invoke-RestMethod http://localhost:8080/api/health
```

---

## Step 5: Frontend Setup & Execution

**Windows PowerShell / CMD:**
```powershell
cd knowsphere\knowsphere-frontend
npm install
npm test
npm run dev
```

Open **`http://localhost:5173`** in your browser.

---

## API Documentation

All endpoints return a consistent JSON envelope (`{ success, message, data, timestamp }`).

### Health
| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Full DB, `pgvector`, and integration readiness status |
| `GET` | `/api/health/live` | Liveness probe |
| `GET` | `/api/health/ready` | Readiness probe |

### Authentication
| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Create user account and set HttpOnly JWT cookie |
| `POST` | `/api/auth/login` | Authenticate credentials and set HttpOnly JWT cookie |
| `POST` | `/api/auth/logout` | Clear authentication cookie |
| `GET` | `/api/auth/me` | Fetch authenticated user profile |

### Documents
| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/documents/upload` | Multipart PDF/DOCX upload → Supabase Storage → async RAG ingestion |
| `GET` | `/api/documents?search=` | List user's documents with optional filename search |
| `GET` | `/api/documents/{documentId}` | Fetch single document metadata & status |
| `DELETE` | `/api/documents/{documentId}` | Delete document, vector chunks, and Supabase Storage object |
| `POST` | `/api/documents/{documentId}/retry` | Retry failed document extraction/embedding |

### Conversations & Chat
| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/conversations` | Create new conversation |
| `GET` | `/api/conversations` | List user's conversations |
| `GET` | `/api/conversations/{conversationId}` | Get conversation metadata |
| `DELETE` | `/api/conversations/{conversationId}` | Delete conversation and messages |
| `POST` | `/api/chat/{conversationId}/messages` | Ask a grounded RAG question (`{ question, documentIds }`) |
| `GET` | `/api/chat/{conversationId}/messages` | List messages with persisted citations |
| `DELETE` | `/api/chat/{conversationId}/messages` | Clear messages in conversation |

### Dashboard
| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/dashboard/stats` | Document & conversation counts |
| `GET` | `/api/dashboard/recent-documents` | Recent uploaded documents |
| `GET` | `/api/dashboard/recent-conversations` | Recent conversations |

---

## Troubleshooting

- **Flyway fails on `CREATE EXTENSION vector`**: Enable the `vector` extension once in the Supabase SQL Editor as the database owner, then restart Spring Boot.
- **Prepared statement errors with Supabase Pooler**: `application.yml` sets `prepareThreshold: 0` on HikariCP for PgBouncer compatibility. Prefer the Direct or Session Pooler connection string on port `5432`.
- **401 Unauthorized after login on localhost**: Ensure `CORS_ALLOWED_ORIGINS=http://localhost:5173` matches your Vite URL and `JWT_COOKIE_SECURE=false` in `dev` profile when running over HTTP.
- **Scanned image-only PDFs**: KnowSphere extracts embedded selectable text via Apache PDFBox and does not run OCR; scanned image PDFs are marked `FAILED` with a clear explanation.

---

## Screenshots

- `[Placeholder: Landing Page — Light & Dark Theme]`
- `[Placeholder: Overview Dashboard & Recent Activity]`
- `[Placeholder: Document Management & Live Processing Pipeline]`
- `[Placeholder: AI Chat Interface with Multi-Document Scope & Expandable Source Citations]`
