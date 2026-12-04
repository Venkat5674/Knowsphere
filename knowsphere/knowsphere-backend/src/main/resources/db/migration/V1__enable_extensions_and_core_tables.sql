-- ============================================================================
-- KnowSphere Flyway Migration V1
-- Enables PostgreSQL extensions (pgcrypto, vector) and creates core tables,
-- constraints, updated_at triggers, and B-Tree / HNSW indexes.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS vector;

-- Shared trigger function to maintain updated_at timestamps
CREATE OR REPLACE FUNCTION knowsphere_set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 1. users
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name     VARCHAR(150) NOT NULL,
    email         VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role          VARCHAR(32)  NOT NULL DEFAULT 'USER',
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_users_email UNIQUE (email),
    CONSTRAINT chk_users_role CHECK (role IN ('USER', 'ADMIN'))
);

CREATE TRIGGER trg_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION knowsphere_set_updated_at();

-- ----------------------------------------------------------------------------
-- 2. documents
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS documents (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id           UUID         NOT NULL,
    original_filename VARCHAR(255) NOT NULL,
    storage_path      VARCHAR(512) NOT NULL,
    file_type         VARCHAR(16)  NOT NULL,
    file_size         BIGINT       NOT NULL,
    status            VARCHAR(24)  NOT NULL DEFAULT 'UPLOADING',
    total_chunks      INTEGER      NOT NULL DEFAULT 0,
    processing_error  TEXT,
    created_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_documents_user
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT uq_documents_storage_path UNIQUE (storage_path),
    CONSTRAINT chk_documents_file_type CHECK (file_type IN ('PDF', 'DOCX')),
    CONSTRAINT chk_documents_file_size CHECK (file_size > 0),
    CONSTRAINT chk_documents_status CHECK (
        status IN ('UPLOADING', 'UPLOADED', 'PROCESSING', 'COMPLETED', 'FAILED')
    ),
    CONSTRAINT chk_documents_total_chunks CHECK (total_chunks >= 0)
);

CREATE INDEX IF NOT EXISTS idx_documents_user_created
    ON documents (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_documents_user_status
    ON documents (user_id, status);

CREATE TRIGGER trg_documents_updated_at
    BEFORE UPDATE ON documents
    FOR EACH ROW
    EXECUTE FUNCTION knowsphere_set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. document_chunks (pgvector 768-dimension embeddings from gemini-embedding-001)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS document_chunks (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID        NOT NULL,
    user_id     UUID        NOT NULL,
    chunk_index INTEGER     NOT NULL,
    content     TEXT        NOT NULL,
    page_number INTEGER,
    embedding   vector(768) NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_document_chunks_document
        FOREIGN KEY (document_id) REFERENCES documents (id) ON DELETE CASCADE,
    CONSTRAINT fk_document_chunks_user
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT uq_document_chunks_doc_index UNIQUE (document_id, chunk_index),
    CONSTRAINT chk_document_chunks_index CHECK (chunk_index >= 0),
    CONSTRAINT chk_document_chunks_page CHECK (page_number IS NULL OR page_number > 0)
);

CREATE INDEX IF NOT EXISTS idx_document_chunks_user_document
    ON document_chunks (user_id, document_id);

CREATE INDEX IF NOT EXISTS idx_document_chunks_document_id
    ON document_chunks (document_id);

-- HNSW index for fast approximate cosine similarity search without requiring pre-populated rows
CREATE INDEX IF NOT EXISTS idx_document_chunks_embedding_hnsw
    ON document_chunks USING hnsw (embedding vector_cosine_ops)
    WITH (m = 16, ef_construction = 64);

-- ----------------------------------------------------------------------------
-- 4. conversations
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS conversations (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID         NOT NULL,
    title      VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_conversations_user
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_conversations_user_updated
    ON conversations (user_id, updated_at DESC);

CREATE TRIGGER trg_conversations_updated_at
    BEFORE UPDATE ON conversations
    FOR EACH ROW
    EXECUTE FUNCTION knowsphere_set_updated_at();

-- ----------------------------------------------------------------------------
-- 5. messages
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS messages (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID        NOT NULL,
    role            VARCHAR(20) NOT NULL,
    content         TEXT        NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_messages_conversation
        FOREIGN KEY (conversation_id) REFERENCES conversations (id) ON DELETE CASCADE,
    CONSTRAINT chk_messages_role CHECK (role IN ('USER', 'ASSISTANT'))
);

CREATE INDEX IF NOT EXISTS idx_messages_conversation_created
    ON messages (conversation_id, created_at ASC);

-- ----------------------------------------------------------------------------
-- 6. message_sources
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS message_sources (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    message_id      UUID             NOT NULL,
    document_id     UUID             NOT NULL,
    chunk_id        UUID             NOT NULL,
    relevance_score DOUBLE PRECISION NOT NULL,
    page_number     INTEGER,
    source_excerpt  TEXT             NOT NULL,
    created_at      TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_message_sources_message
        FOREIGN KEY (message_id) REFERENCES messages (id) ON DELETE CASCADE,
    CONSTRAINT fk_message_sources_document
        FOREIGN KEY (document_id) REFERENCES documents (id) ON DELETE CASCADE,
    CONSTRAINT fk_message_sources_chunk
        FOREIGN KEY (chunk_id) REFERENCES document_chunks (id) ON DELETE CASCADE,
    CONSTRAINT chk_message_sources_score CHECK (
        relevance_score >= -1.0 AND relevance_score <= 1.0
    )
);

CREATE INDEX IF NOT EXISTS idx_message_sources_message_id
    ON message_sources (message_id);

CREATE INDEX IF NOT EXISTS idx_message_sources_document_id
    ON message_sources (document_id);
