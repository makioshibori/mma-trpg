# ADR-001: Use Redis for Semantic Search Vector Storage

## Context

Need to store and query 1536-dimensional embeddings for semantic market search.

## Decision

Use Redis Stack with vector search capability.

## Consequences

### Positive

- Fast vector similarity search (<10ms)
- Built-in KNN algorithm
- Simple deployment
- Good performance up to 100K vectors

### Negative

- In-memory storage (expensive for large datasets)
- Single point of failure without clustering
- Limited to cosine similarity

### Alternatives Considered

- **PostgreSQL pgvector**: Slower, but persistent storage
- **Pinecone**: Managed service, higher cost
- **Weaviate**: More features, more complex setup

## Status

Accepted

## Date

2025-01-15
