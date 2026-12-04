package com.knowsphere.repository;

import com.knowsphere.rag.ChunkEmbeddingRecord;
import com.knowsphere.rag.RetrievedChunk;
import com.pgvector.PGvector;
import java.sql.Array;
import java.sql.PreparedStatement;
import java.sql.SQLException;
import java.sql.Types;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.BatchPreparedStatementSetter;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

/**
 * Parameterized JDBC repository for pgvector chunk storage and cosine similarity search.
 * Uses PGvector parameter binding directly; never concatenates vector values into SQL strings.
 */
@Repository
public class VectorChunkRepository {

    private static final String DELETE_BY_DOCUMENT_SQL =
            "DELETE FROM document_chunks WHERE document_id = ?";

    private static final String INSERT_CHUNK_SQL = """
            INSERT INTO document_chunks (
                id, document_id, user_id, chunk_index, content, page_number, embedding, created_at
            ) VALUES (
                gen_random_uuid(), ?, ?, ?, ?, ?, ?, NOW()
            )
            """;

    private static final String MATCH_CHUNKS_SQL = """
            SELECT chunk_id, document_id, document_name, chunk_index, page_number, content, similarity
            FROM match_document_chunks(?, ?, ?, ?, ?)
            """;

    private final JdbcTemplate jdbcTemplate;

    public VectorChunkRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Transactional
    public void replaceDocumentChunks(UUID documentId, List<ChunkEmbeddingRecord> chunks) {
        jdbcTemplate.update(DELETE_BY_DOCUMENT_SQL, documentId);

        if (chunks == null || chunks.isEmpty()) {
            return;
        }

        jdbcTemplate.batchUpdate(INSERT_CHUNK_SQL, new BatchPreparedStatementSetter() {
            @Override
            public void setValues(PreparedStatement ps, int i) throws SQLException {
                ChunkEmbeddingRecord chunk = chunks.get(i);
                ps.setObject(1, chunk.documentId());
                ps.setObject(2, chunk.userId());
                ps.setInt(3, chunk.chunkIndex());
                ps.setString(4, chunk.content());
                if (chunk.pageNumber() != null) {
                    ps.setInt(5, chunk.pageNumber());
                } else {
                    ps.setNull(5, Types.INTEGER);
                }
                ps.setObject(6, new PGvector(chunk.embedding()));
            }

            @Override
            public int getBatchSize() {
                return chunks.size();
            }
        });
    }

    public List<RetrievedChunk> findSimilarChunks(
            float[] queryEmbedding,
            UUID userId,
            List<UUID> documentIds,
            double similarityThreshold,
            int topK
    ) {
        return jdbcTemplate.query(
                connection -> {
                    PreparedStatement ps = connection.prepareStatement(MATCH_CHUNKS_SQL);
                    ps.setObject(1, new PGvector(queryEmbedding));
                    ps.setObject(2, userId);
                    if (documentIds == null || documentIds.isEmpty()) {
                        ps.setNull(3, Types.ARRAY);
                    } else {
                        Array uuidArray = connection.createArrayOf("uuid", documentIds.toArray(new UUID[0]));
                        ps.setArray(3, uuidArray);
                    }
                    ps.setDouble(4, similarityThreshold);
                    ps.setInt(5, topK);
                    return ps;
                },
                (rs, rowNum) -> new RetrievedChunk(
                        rs.getObject("chunk_id", UUID.class),
                        rs.getObject("document_id", UUID.class),
                        rs.getString("document_name"),
                        rs.getInt("chunk_index"),
                        rs.getObject("page_number", Integer.class),
                        rs.getString("content"),
                        rs.getDouble("similarity")
                )
        );
    }

    public void deleteByDocumentId(UUID documentId) {
        jdbcTemplate.update(DELETE_BY_DOCUMENT_SQL, documentId);
    }
}
