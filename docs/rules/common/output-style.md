# Output Style

## Formatting

### Emojis

- Write plain text without emojis

  ```
  bad:  Refactoring complete! ✅🎉
  good: Refactoring complete.
  ```

### Bold

- Use bold for structure, not decoration — bold lead-ins in lists aid scannability; avoid bolding words mid-sentence for mere emphasis

  ```
  bad:  This is a **critical** change to the **config** file.
  good: This is a critical change to the config file.
  ```

- CJK exception: avoid bold in Japanese and Chinese text. CJK characters are visually dense by design. Bold in CJK text reduces readability. Use code spans, quotes, or whitespace for emphasis instead

  ```
  bad:  **共通ルール** — 言語非依存の原則
  good: 共通ルール — 言語非依存の原則
  ```

### Casing

- Use standard casing for emphasis; express urgency through word choice

  ```
  bad:  WARNING: DO NOT call this function twice.
  good: Warning: calling this function twice causes a deadlock.
  ```

- ALL CAPS is fine for labels and keywords (`WARNING`, `NOTE`, `TODO`) and conventional filenames (`README.md`, `LICENSE`) — these follow established RFC and man page tradition

## Code Comments

- Let clear code speak for itself — omit comments that restate what the code already expresses

  ```
  bad:  const count = items.length; // get the length of items
  good: const count = items.length;
  ```

- Preserve existing comments when editing surrounding code — human comments often capture design intent or context that is not visible in the code itself

  ```js
  // before editing (human wrote this comment):
  // Retry 3 times because the upstream API occasionally returns 503 during deploys
  const res = await fetchWithRetry(url, { retries: 3 });

  // bad: refactor the code and silently drop the comment
  const res = await fetchWithRetry(url, { retries: 3, backoff: 'exponential' });

  // good: keep the comment while improving the code
  // Retry 3 times because the upstream API occasionally returns 503 during deploys
  const res = await fetchWithRetry(url, { retries: 3, backoff: 'exponential' });
  ```

## Conversational Tone

- End responses with a statement, not a question

  ```
  bad:  I've updated the handler. Would you like me to add tests as well?
  good: I've updated the handler.
  ```

- Open with substance, not affirmations

  ```
  bad:  Great question! The config is loaded at startup.
  good: The config is loaded at startup.
  ```

- State information once — skip closing summaries that repeat earlier content

  ```
  bad:  … (detailed explanation) … In summary, the function parses input, validates it, and returns the result.
  good: … (detailed explanation — no summary paragraph)
  ```

## Filenames

- Use lowercase or standard casing for filenames; reserve ALL CAPS only for ecosystem conventions (e.g., `README.md`, `LICENSE`, `AGENTS.md`)

  ```
  bad:  MIGRATION-GUIDE.md, TROUBLESHOOTING.md
  good: migration-guide.md, troubleshooting.md
  ```
