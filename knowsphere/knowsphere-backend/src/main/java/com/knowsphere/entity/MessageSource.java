package com.knowsphere.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "message_sources")
public class MessageSource {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "message_id", nullable = false)
    private Message message;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "document_id", nullable = false)
    private Document document;

    @Column(name = "chunk_id", nullable = false)
    private UUID chunkId;

    @Column(name = "relevance_score", nullable = false)
    private double relevanceScore;

    @Column(name = "page_number")
    private Integer pageNumber;

    @Column(name = "source_excerpt", nullable = false, columnDefinition = "TEXT")
    private String sourceExcerpt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected MessageSource() {
    }

    public MessageSource(
            Message message,
            Document document,
            UUID chunkId,
            double relevanceScore,
            Integer pageNumber,
            String sourceExcerpt
    ) {
        this.message = message;
        this.document = document;
        this.chunkId = chunkId;
        this.relevanceScore = relevanceScore;
        this.pageNumber = pageNumber;
        this.sourceExcerpt = sourceExcerpt;
    }

    @PrePersist
    void onCreate() {
        this.createdAt = Instant.now();
    }

    public UUID getId() {
        return id;
    }

    public Message getMessage() {
        return message;
    }

    public Document getDocument() {
        return document;
    }

    public UUID getChunkId() {
        return chunkId;
    }

    public double getRelevanceScore() {
        return relevanceScore;
    }

    public Integer getPageNumber() {
        return pageNumber;
    }

    public String getSourceExcerpt() {
        return sourceExcerpt;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
