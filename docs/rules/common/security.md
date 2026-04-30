# Security Guidelines

## Mandatory Security Checks

Before every commit:

- [ ] No hardcoded secrets (API keys, passwords, tokens)
- [ ] Validate all user input at system boundaries
- [ ] SQL injection prevention (parameterized queries)
- [ ] XSS prevention (sanitized HTML)
- [ ] CSRF protection enabled
- [ ] Authentication/authorization verified
- [ ] Rate limiting on all endpoints
- [ ] Error messages don't leak sensitive data
- [ ] Environment variables or a secret manager for sensitive data
- [ ] Use schema-based validation
- [ ] Never trust external data
- [ ] No console.log / debug output in production code

## Secret Management

- Validate that required secrets are present at startup

## Security Response Protocol

If security issue found:

1. Stop immediately
2. Fix critical issues before continuing
3. Rotate any exposed secrets
4. Review entire codebase for similar issues
