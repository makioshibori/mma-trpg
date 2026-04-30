---
name: security-review
description: Security review checklist. Use when adding authentication/authorization, handling user input or uploads, working with secrets/credentials, creating API endpoints, implementing payment flows, or any code touching sensitive data.
---

# Security Review Skill

This skill ensures all code follows security best practices and identifies potential vulnerabilities.

## When to Activate

- Implementing authentication or authorization
- Handling user input or file uploads
- Creating new API endpoints
- Working with secrets or credentials
- Implementing payment features
- Storing or transmitting sensitive data
- Integrating third-party APIs

## Security Checklist

### 1. Secrets Management

Never hardcode secrets (API keys, tokens, passwords) in source code. Load all secrets from environment variables and verify they exist at startup.

#### Verification Steps

- [ ] No hardcoded API keys, tokens, or passwords
- [ ] All secrets in environment variables
- [ ] `.env.local` in .gitignore
- [ ] No secrets in git history
- [ ] Production secrets in hosting platform's secret manager

### 2. Input Validation

#### Always Validate User Input

Use a schema validation library (Zod, Joi, Pydantic, etc.) to validate all user input before processing. Define schemas for every API endpoint that accepts data.

#### File Upload Validation

Validate all file uploads:

- **Size**: enforce a maximum file size (e.g., 5MB)
- **MIME type**: whitelist allowed types (`image/jpeg`, `image/png`, etc.)
- **Extension**: whitelist allowed extensions (`.jpg`, `.png`, etc.)

#### Input Validation Verification Steps

- [ ] All user inputs validated with schemas
- [ ] File uploads restricted (size, type, extension)
- [ ] No direct use of user input in queries
- [ ] Whitelist validation (not blacklist)
- [ ] Error messages don't leak sensitive info

### 3. SQL Injection Prevention

#### Never concatenate SQL

```sql
-- DANGEROUS: SQL Injection vulnerability
SELECT * FROM users WHERE email = '${userEmail}';
```

#### Use parameterized queries

```sql
-- Safe: parameterized query
SELECT * FROM users WHERE email = $1;
```

Always use parameterized queries or your ORM/query builder's safe API.

#### SQL Injection Verification Steps

- [ ] All database queries use parameterized queries
- [ ] No string concatenation in SQL
- [ ] ORM/query builder used correctly

### 4. Authentication & Authorization

#### JWT Token Handling

```
# WRONG: localStorage (vulnerable to XSS)
localStorage.setItem("token", token)

# CORRECT: httpOnly cookies
Set-Cookie: token={token}; HttpOnly; Secure; SameSite=Strict; Max-Age=3600
```

#### Authorization Checks

Always verify authorization before performing sensitive operations. Check that the requesting user has the required role/permission before executing deletes, updates, or admin actions.

#### Row Level Security (database-level)

```sql
-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Users can only view their own data
CREATE POLICY "Users view own data"
  ON users FOR SELECT
  USING (auth.uid() = id);

-- Users can only update their own data
CREATE POLICY "Users update own data"
  ON users FOR UPDATE
  USING (auth.uid() = id);
```

#### Auth Verification Steps

- [ ] Tokens stored in httpOnly cookies (not localStorage)
- [ ] Authorization checks before sensitive operations
- [ ] Row Level Security enabled where supported
- [ ] Role-based access control implemented
- [ ] Session management secure

### 5. XSS Prevention

#### Sanitize HTML

Always sanitize user-provided HTML before rendering. Use a sanitization library (DOMPurify, bleach, etc.) with an allowlist of safe tags and attributes. Prefer rendering as plain text over HTML whenever possible.

#### Content Security Policy

Set CSP headers in your web server or framework config:

```
Content-Security-Policy:
  default-src 'self';
  script-src 'self';
  style-src 'self' 'unsafe-inline';
  img-src 'self' data: https:;
  font-src 'self';
  connect-src 'self' https://api.example.com;
```

#### XSS Verification Steps

- [ ] User-provided HTML sanitized
- [ ] CSP headers configured
- [ ] No unvalidated dynamic content rendering
- [ ] Framework's built-in XSS protection used

### 6. CSRF Protection

#### CSRF Tokens

Validate a CSRF token (from headers or hidden form fields) on all state-changing requests. Return 403 if the token is missing or invalid.

#### SameSite Cookies

```
Set-Cookie: session={sessionId}; HttpOnly; Secure; SameSite=Strict
```

#### CSRF Verification Steps

- [ ] CSRF tokens on state-changing operations
- [ ] SameSite=Strict on all cookies
- [ ] Double-submit cookie pattern implemented

### 7. Rate Limiting

Apply rate limiting to all API endpoints:

| Endpoint pattern      | Limit                   |
| --------------------- | ----------------------- |
| General API (`/api/`) | 100 requests per 15 min |
| Search endpoints      | 10 requests per minute  |
| Auth endpoints        | 5 requests per minute   |

#### Rate Limiting Verification Steps

- [ ] Rate limiting on all API endpoints
- [ ] Stricter limits on expensive operations
- [ ] IP-based rate limiting
- [ ] User-based rate limiting (authenticated)

### 8. Sensitive Data Exposure

#### Logging

Never log passwords, tokens, credit card numbers, or PII. Log only non-sensitive identifiers (userId, email, last4 digits).

#### Error Messages

Return generic error messages to clients. Log detailed errors (including stack traces) server-side only.

#### Data Exposure Verification Steps

- [ ] No passwords, tokens, or secrets in logs
- [ ] Error messages generic for users
- [ ] Detailed errors only in server logs
- [ ] No stack traces exposed to users

### 9. Dependency Security

#### Regular Updates

```bash
# Check for vulnerabilities (use your package manager's audit command)
# e.g., pnpm audit, npm audit, pip audit, cargo audit, go vuln check

# Use lock files for reproducible builds
# Commit lock files to version control
```

#### Dependency Verification Steps

- [ ] Dependencies up to date
- [ ] No known vulnerabilities (audit clean)
- [ ] Lock files committed
- [ ] Automated dependency update alerts enabled
- [ ] Regular security updates

## Security Testing

Write automated tests for security-critical behaviors:

- **Authentication**: unauthenticated requests return 401
- **Authorization**: unauthorized role returns 403
- **Input validation**: malformed input returns 400
- **Rate limiting**: excessive requests return 429
- **SQL injection**: parameterized queries reject injection attempts

## Pre-Deployment Security Checklist

Before every production deployment:

- [ ] **Secrets**: No hardcoded secrets, all in env vars
- [ ] **Input Validation**: All user inputs validated
- [ ] **SQL Injection**: All queries parameterized
- [ ] **XSS**: User content sanitized
- [ ] **CSRF**: Protection enabled
- [ ] **Authentication**: Proper token handling
- [ ] **Authorization**: Role checks in place
- [ ] **Rate Limiting**: Enabled on all endpoints
- [ ] **HTTPS**: Enforced in production
- [ ] **Security Headers**: CSP, X-Frame-Options configured
- [ ] **Error Handling**: No sensitive data in errors
- [ ] **Logging**: No sensitive data logged
- [ ] **Dependencies**: Up to date, no vulnerabilities
- [ ] **CORS**: Properly configured
- [ ] **File Uploads**: Validated (size, type)

## Domain-Specific Extensions

### Blockchain Security

When working with blockchain/wallet integrations:

- Verify wallet signatures before trusting ownership claims
- Validate transaction details (recipient, amount, balance)
- Never allow blind transaction signing
- Check balances before transactions

## Resources

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Web Security Academy](https://portswigger.net/web-security)

For TypeScript/Node.js security patterns (Zod, bcrypt, DOMPurify, CSP in Next.js), see skill: `ts-web-patterns`.
