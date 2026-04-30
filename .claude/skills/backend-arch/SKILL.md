---
name: backend-arch
description: Backend architecture — repository/service/controller layers, database optimization (N+1, indexing, caching), middleware, background jobs, error handling. Use when implementing server-side logic, NOT when designing API contracts.
---

# Backend Development Patterns

Backend architecture patterns and best practices for scalable server-side applications.

## When to Activate

- Designing REST or GraphQL API endpoints
- Implementing repository, service, or controller layers
- Optimizing database queries (N+1, indexing, connection pooling)
- Adding caching (Redis, in-memory, HTTP cache headers)
- Setting up background jobs or async processing
- Structuring error handling and validation for APIs
- Building middleware (auth, logging, rate limiting)

## API Design Patterns

### RESTful API Structure

```
# Resource-based URLs
GET    /api/markets                 # List resources
GET    /api/markets/:id             # Get single resource
POST   /api/markets                 # Create resource
PUT    /api/markets/:id             # Replace resource
PATCH  /api/markets/:id             # Update resource
DELETE /api/markets/:id             # Delete resource

# Query parameters for filtering, sorting, pagination
GET /api/markets?status=active&sort=volume&limit=20&offset=0
```

### Repository Pattern

Abstract data access behind an interface so business logic doesn't depend on the database:

- Define an interface with `findAll`, `findById`, `create`, `update`, `delete` methods
- Concrete implementations (SQL, ORM, in-memory) implement this interface
- Enables swapping storage backends and simplifies testing

### Service Layer Pattern

Separate business logic from data access:

- Service classes orchestrate repositories, external APIs, and business rules
- Controllers/handlers call services, not repositories directly
- Services encapsulate complex operations (e.g., vector search + data fetch + sorting)

### Middleware Pattern

Build a request/response processing pipeline for cross-cutting concerns:

- Authentication: verify tokens before handler execution
- Logging: record request metadata
- Rate limiting: check request counts per identifier
- CORS: set cross-origin headers

Chain middleware so each handler only contains business logic.

## Database Patterns

### Query Optimization

- Select only needed columns (not `SELECT *`)
- Add appropriate indexes for frequent queries
- Use `LIMIT` on all user-facing queries
- Monitor slow query logs

### N+1 Query Prevention

```sql
-- BAD: N+1 queries (1 + N database calls)
-- Fetch all markets, then for each market, fetch the creator
SELECT * FROM markets;
SELECT * FROM users WHERE id = ?; -- repeated N times

-- GOOD: Batch fetch (2 database calls)
SELECT * FROM markets;
SELECT * FROM users WHERE id IN (?, ?, ...); -- single query with all creator IDs
```

Build an in-memory map from the batch result, then associate records without additional queries.

### Transaction Pattern

Group related writes in a transaction so they succeed or fail atomically:

```sql
BEGIN;
  INSERT INTO markets (...) VALUES (...);
  INSERT INTO positions (...) VALUES (...);
COMMIT;
-- On error: ROLLBACK
```

Use your ORM/database driver's transaction API to wrap related operations. The database ensures all statements succeed or none do.

## Caching Strategies

### Cache-Aside Pattern

1. Check cache for requested key
2. On cache miss, fetch from database
3. Store result in cache with TTL (e.g., 5 minutes)
4. On write, invalidate the cache entry

Key decisions:

- **TTL**: Balance freshness vs load (5min for reads, shorter for writes)
- **Invalidation**: Delete on write, or write-through
- **Serialization**: Store as JSON or use binary format for large objects
- **Backend**: Redis for distributed, in-memory for single-instance

## Error Handling Patterns

### Centralized Error Handler

Define application-specific error types with status codes:

- **Operational errors** (expected): validation failures, auth errors, not found — return appropriate HTTP status
- **Programmer errors** (unexpected): log full details, return generic 500 response

Never expose stack traces or internal details to clients.

### Retry with Exponential Backoff

For transient failures (network, rate limits):

1. Attempt the operation
2. On failure, wait `2^attempt * 1s` (1s, 2s, 4s, ...)
3. Retry up to a maximum count (typically 3)
4. If all retries fail, propagate the error

## Authentication & Authorization

### JWT Token Validation

1. Extract token from `Authorization: Bearer <token>` header
2. Verify signature with secret key
3. Decode payload (`userId`, `email`, `role`)
4. Reject expired or invalid tokens with 401

### Role-Based Access Control

Define a permission matrix mapping roles to allowed operations:

```
admin:     [read, write, delete, admin]
moderator: [read, write, delete]
user:      [read, write]
```

Wrap handlers with permission checks: verify the authenticated user's role includes the required permission before executing the handler.

## Rate Limiting

Apply rate limiting to protect API endpoints:

- Track requests per identifier (IP, user ID) within a sliding time window
- Return `429 Too Many Requests` when the limit is exceeded
- Use in-memory storage for single-instance deployments, Redis for distributed

Typical limits:

- General API: 100 requests per minute
- Auth endpoints: 5 requests per minute
- Search/heavy operations: 10 requests per minute

## Background Jobs & Queues

For operations that shouldn't block the HTTP response:

1. Accept the request and return immediately (202 Accepted or success with "job queued")
2. Add the job to a queue
3. Process jobs asynchronously with error handling and retry

For production, use a proper job queue (Redis-backed, database-backed, or a managed service).

## Logging & Monitoring

### Structured Logging

Log as JSON with consistent fields:

- `timestamp`, `level`, `message`
- `requestId`, `userId`, `method`, `path`
- On errors: `error.message` and `error.stack` (server-side only)

Never log passwords, tokens, or PII.

## Language-Specific Patterns

For TypeScript/Node.js implementation examples, see skill: `ts-web-patterns`.

Backend patterns enable scalable, maintainable server-side applications. Choose patterns that fit your complexity level.
