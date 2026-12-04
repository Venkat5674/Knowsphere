-- ============================================================================
-- KnowSphere Flyway Migration V2
-- Creates parameterized cosine similarity search function over document_chunks.
-- Enforces strict authenticated user ownership and optional document scoping.
-- ============================================================================

CREATE OR REPLACE FUNCTION match_document_chunks(
    p_query_embedding vector(768),
    p_user_id         UUID,
    p_document_ids    UUID[] DEFAULT NULL,
    p_match_threshold DOUBLE PRECISION DEFAULT 0.50,
    p_match_count     INTEGER DEFAULT 5
)
RETURNS TABLE (
    chunk_id      UUID,
    document_id   UUID,
    document_name VARCHAR(255),
    chunk_index   INTEGER,
    page_number   INTEGER,
    content       TEXT,
    similarity    DOUBLE PRECISION
)
LANGUAGE sql
STABLE
AS $$
    SELECT
        dc.id                                                AS chunk_id,
        dc.document_id                                       AS document_id,
        d.original_filename                                  AS document_name,
        dc.chunk_index                                       AS chunk_index,
        dc.page_number                                       AS page_number,
        dc.content                                           AS content,
        (1.0 - (dc.embedding <=> p_query_embedding))::DOUBLE PRECISION AS similarity
    FROM document_chunks dc
    INNER JOIN documents d
        ON d.id = dc.document_id
    WHERE dc.user_id = p_user_id
      AND d.user_id = p_user_id
      AND d.status = 'COMPLETED'
      AND (
          p_document_ids IS NULL
          OR cardinality(p_document_ids) = 0
          OR dc.document_id = ANY (p_document_ids)
      )
      AND (1.0 - (dc.embedding <=> p_query_embedding)) >= p_match_threshold
    ORDER BY dc.embedding <=> p_query_embedding ASC
    LIMIT GREATEST(1, LEAST(COALESCE(p_match_count, 5), 50));
$$;
