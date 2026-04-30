---
name: ts-web-patterns
description: TypeScript web patterns — React hooks, Next.js server/client boundary, Playwright E2E commands, Express middleware. Use when implementing or reviewing TypeScript web application code.
---

# TypeScript Web Development Patterns

TypeScript-specific patterns for reviewing, securing, and testing web applications.

## When to Activate

- Reviewing TypeScript/React/Next.js code changes
- Writing or reviewing Node.js/Express backend code
- Running Playwright E2E tests in TypeScript projects
- Checking TypeScript-specific security patterns

## React/Next.js Review Patterns

When reviewing React/Next.js code, check:

- **Missing dependency arrays** — `useEffect`/`useMemo`/`useCallback` with incomplete deps
- **State updates in render** — Calling setState during render causes infinite loops
- **Missing keys in lists** — Using array index as key when items can reorder
- **Prop drilling** — Props passed through 3+ levels (use context or composition)
- **Unnecessary re-renders** — Missing memoization for expensive computations
- **Client/server boundary** — Using `useState`/`useEffect` in Server Components
- **Missing loading/error states** — Data fetching without fallback UI
- **Stale closures** — Event handlers capturing stale state values

```tsx
// BAD: Missing dependency, stale closure
useEffect(() => {
  fetchData(userId);
}, []); // userId missing from deps

// GOOD: Complete dependencies
useEffect(() => {
  fetchData(userId);
}, [userId]);
```

```tsx
// BAD: Using index as key with reorderable list
{
  items.map((item, i) => <ListItem key={i} item={item} />);
}

// GOOD: Stable unique key
{
  items.map((item) => <ListItem key={item.id} item={item} />);
}
```

### Performance

- **React.memo** — Wrap components receiving stable props but re-rendering due to parent
- **useMemo/useCallback** — Memoize expensive computations and callbacks
- **Large bundle sizes** — Import specific modules, not entire libraries
- **Lazy loading** — Use `React.lazy` + `Suspense` for heavy components

## Node.js/Backend Review Patterns

When reviewing backend code:

- **Unvalidated input** — Request body/params used without schema validation
- **Missing rate limiting** — Public endpoints without throttling
- **Unbounded queries** — `SELECT *` or queries without LIMIT on user-facing endpoints
- **N+1 queries** — Fetching related data in a loop instead of a join/batch
- **Missing timeouts** — External HTTP calls without timeout configuration
- **Error message leakage** — Sending internal error details to clients
- **Missing CORS configuration** — APIs accessible from unintended origins

```typescript
// BAD: N+1 query pattern
const users = await db.query('SELECT * FROM users');
for (const user of users) {
  user.posts = await db.query('SELECT * FROM posts WHERE user_id = $1', [
    user.id,
  ]);
}

// GOOD: Single query with JOIN or batch
const usersWithPosts = await db.query(`
  SELECT u.*, json_agg(p.*) as posts
  FROM users u
  LEFT JOIN posts p ON p.user_id = u.id
  GROUP BY u.id
`);
```

## TypeScript Security Patterns

### Secrets Management

```typescript
// BAD: Hardcoded secret
const apiKey = 'sk-proj-xxxxx';

// GOOD: Environment variables with validation
const apiKey = process.env.OPENAI_API_KEY;
if (!apiKey) {
  throw new Error('OPENAI_API_KEY not configured');
}
```

### Input Validation with Zod

```typescript
import { z } from 'zod';

const CreateUserSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1).max(100),
});

export async function POST(request: Request) {
  const body = await request.json();
  const validated = CreateUserSchema.parse(body);
  // Proceed with validated data
}
```

### Rate Limiting

```typescript
import rateLimit from 'express-rate-limit';

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  message: 'Too many requests',
});

app.use('/api/', limiter);
```

### Password Hashing

```typescript
import bcrypt from 'bcrypt';

// Hashing
const hash = await bcrypt.hash(password, 12);

// Comparison (constant-time)
const isValid = await bcrypt.compare(password, hash);
```

### XSS Prevention

```typescript
import DOMPurify from 'isomorphic-dompurify';

const clean = DOMPurify.sanitize(userHtml, {
  ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'p'],
  ALLOWED_ATTR: [],
});
```

### Content Security Policy (Next.js)

```typescript
// next.config.js
const securityHeaders = [
  {
    key: 'Content-Security-Policy',
    value: `
      default-src 'self';
      script-src 'self' 'unsafe-eval' 'unsafe-inline';
      style-src 'self' 'unsafe-inline';
      img-src 'self' data: https:;
      connect-src 'self' https://api.example.com;
    `
      .replace(/\s{2,}/g, ' ')
      .trim(),
  },
];
```

## Playwright E2E Testing

### Setup and Commands

```bash
pnpm add -D @playwright/test
pnpm exec playwright install

# Run tests
pnpm exec playwright test
pnpm exec playwright test tests/auth.spec.ts     # Specific file
pnpm exec playwright test --headed               # See browser
pnpm exec playwright test --debug                # Debug with inspector
pnpm exec playwright test --trace on             # Run with trace
pnpm exec playwright show-report                 # View HTML report
```

### Flaky Test Quarantine

```typescript
test('flaky: market search', async ({ page }) => {
  test.fixme(true, 'Flaky - Issue #123');
});

// Identify flakiness
// pnpm exec playwright test --repeat-each=10
```

### Page Object Model

```typescript
class LoginPage {
  constructor(private page: Page) {}

  async login(email: string, password: string) {
    await this.page.getByTestId('email').fill(email);
    await this.page.getByTestId('password').fill(password);
    await this.page.getByTestId('submit').click();
  }
}
```
