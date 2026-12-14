# API-Only Integration Guide

Render the entire tax filing inside **your own product** — your screens, your design,
your navigation — with AnyTax as the engine behind it. The user answers questions in
your UI; every question, answer, validation, calculation and status comes from the
Partner API. The user never sees AnyTax.

This guide is self-contained. The repository around it is a working reference
implementation: the "FinanceApp" demo implements every call described here
([`lib/anytax/api.ts`](../lib/anytax/api.ts) is the typed client, [`app/tax/*`](../app/tax)
the UI that drives it), and you can run it against your own credentials.

> Sending the user to a **partner-branded AnyTax app** instead, with a single sign-on
> handoff, is the other integration model — see
> [WHITE_LABEL_INTEGRATION.md](WHITE_LABEL_INTEGRATION.md).

---

## 1. What you build, in seven steps

| # | Step | Endpoint(s) | When |
|---|------|-------------|------|
| 1 | Authenticate the user as your partner account | `POST /api/v1/partner/users/login` (or `…/register`) | session start |
| 2 | Pick the tax year | `GET /api/v1/scenarios` | once |
| 3 | Open (or reuse) the return | `POST /api/v1/filing` | once per year |
| 4 | Pre-fill it with data you hold | `POST /api/v1/answer/{filingUUID}/prefill` | optional, any time before review |
| 5 | **The question loop** — fetch a question, render it, submit the answer, repeat | `GET /api/v1/question/…` + `PUT /api/v1/answer/…` | the user's whole session |
| 6 | Show the live refund estimate | `GET /api/v1/filing/{filingUUID}/calculation` | after any answer |
| 7 | Verify identity, confirm, track the submission | `…/identity-verification/…`, `…/confirm`, `GET /api/v1/filing` | the finish line |

**The one rule that is not negotiable:** partner credentials (`slug` + `clientSecret`)
live on **your backend** only. The user-scoped JWT from step 1 can either stay
server-side (your backend proxies every call — what this repo demonstrates) or be
handed to the browser for direct API calls; the *partner secret* never can.

## 2. Before you start

AnyTax issues these during onboarding:

| You need | Example | Notes |
|----------|---------|-------|
| Partner `slug` | `acme` | Identifies your partner account |
| `clientSecret` | `q1w2…` | Server-side only. Rotatable |
| API base URL | `https://api.anytax.io` | Environment-specific; sandbox URL provided for testing |

Two things worth wiring from day one:

- **`X-Partner-Slug: {your-slug}` on every call.** Prefill attribution ("Pre-filled
  from {your brand}" labels) is resolved from this header — not from the JWT.
- The user JWT lives ~1 hour. For a server-proxied integration the simplest policy is
  to re-run step 1 whenever you get a `401` — login is idempotent and cheap.

## 3. The whole path at a glance

```mermaid
sequenceDiagram
    participant B as User's browser (your UI)
    participant P as Your backend
    participant A as AnyTax API

    B->>P: opens "File my taxes"
    P->>A: 1. POST /partner/users/login {slug, clientSecret, email}
    alt user not seen before (404)
        P->>A: POST /partner/users/register {…, name, surname}
    end
    A-->>P: accessToken (JWT, ~1 h) + user.id
    P->>A: 2. GET /scenarios
    A-->>P: years + existing filings per year
    alt no filing for the chosen year
        P->>A: 3. POST /filing {scenarioUUID}
    end
    P->>A: 4. POST /answer/{f}/prefill (optional)

    loop 5. until every section is complete
        P->>A: GET /question/{f}/current | /next | /back
        A-->>P: question (type, options, validation, status)
        B->>P: user answers in YOUR UI
        P->>A: PUT /answer/{f}/{q}?includeNext=true {value, answered}
        A-->>P: saved question + next question
        P->>A: 6. GET /filing/{f}/calculation
        A-->>P: running refund estimate
    end

    P->>A: 7. POST /user/me/identity-verification/link
    A-->>B: user completes KYC at the returned link
    P->>A: POST /filing/{f}/confirm
    P->>A: GET /filing (poll status)
    Note over P,A: inProgress → prepared → identityVerified → inReview → submitted → processed
```

---

## 4. The steps in detail

### Step 1 — Authenticate the user as your partner

Identical to the white-label flow: try `login` first, `register` on `404`, and the
order makes it idempotent.

```bash
curl -X POST "$API/api/v1/partner/users/login" \
  -H 'Content-Type: application/json' \
  -d '{"slug":"acme","clientSecret":"…","email":"max@example.com"}'
```

| Response | Meaning | What to do |
|----------|---------|------------|
| `200` | User exists under your partner | Keep `data.accessToken` |
| `404` `User not found for this partner` | First visit | `POST …/register` with `name` + `surname` → `201` |
| `409` on register | Race — user appeared meanwhile | Call `login` |
| `401` `Invalid credentials` | Wrong slug/secret pair or wrong environment | Fix configuration; do not retry in a loop |

Every call below carries `Authorization: Bearer {accessToken}` and, ideally,
`X-Partner-Slug`.

### Step 2 — Pick the tax year

`GET /api/v1/scenarios` (optionally `?year=2025`) returns every scenario with its
`year`, `status` (`active` | `review` | `inactive`) and the user's existing `filings`
nested per scenario — one call tells you what can be filed and what is already in
progress. Only `active` scenarios accept new filings.

`formType` says which return a scenario files: `ESt` is the income-tax return, which
can include an Anlage EÜR; `EUER` is the EÜR on its own. A year can carry both, so
pick by `formType` as well as by `year`.

### Step 3 — Open the return

```bash
curl -X POST "$API/api/v1/filing" \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"scenarioUUID":"a1b2c3d4-…"}'
```

One return per user per scenario: on "Filing already exists" reuse the uuid from
step 2's nested `filings` instead. Skip soft-deleted entries (`status: "deleted"`)
when you reuse — `GET /api/v1/filing` lists them too, and every call against a
deleted filing answers `410 Gone`. `DELETE /api/v1/filing/{uuid}` (→ `204`) deletes.

### Step 4 — Pre-fill (optional, recommended)

`POST /api/v1/answer/{filingUUID}/prefill` with `personal` / `eur` /
`crypto` groups. Best-effort with per-key `warnings`; values arrive as *unconfirmed
defaults* labelled with your brand and get confirmed as the user walks the questions.
The semantics, field tables and branches are covered in
[WHITE_LABEL_INTEGRATION.md § Step 4](WHITE_LABEL_INTEGRATION.md#step-4--pre-fill) —
they are identical in both models.

A prefilled `eur` block reaches the user as one question of type `eur` (see step 5),
holding your figures as a draft for them to check and complete.

### Step 5 — The question loop (the heart of the integration)

Three ways to get a question, all returning the same shape:

| Call | Returns |
|------|---------|
| `GET /api/v1/question/{f}/current` | Where the user should continue |
| `GET /api/v1/question/{f}/next?currentQuestionUUID={q}` | The question after `q` — `204` when `q` was the last one |
| `GET /api/v1/question/{f}/back?currentQuestionUUID={q}` | The question before `q` |
| `GET /api/v1/question/{f}/{questionUUID}` | A specific question (deep links, review screens) |

For navigation chrome: `GET /api/v1/navigation/sections/{f}` returns the section →
subsection tree with per-node `enabled`, `progress` and `completed`, and
`GET /api/v1/question/{f}/section/{sectionUuid}` lists a section's questions with
answers and statuses — enough to build a sidebar and per-section review exactly like
the demo's.

**What a question looks like.** Each question carries translated copy (`display.text`,
`display.subtitle` and `display.tooltip`, each in `en`/`de`), an `input` describing what
to render, the current `answer`, a `status`, and optional `validation` messages.
`input.type` is one of:

```
text · number · amount · binary · choice · dropdown · multiSelect · date ·
dateRange · address · distanceGeo · instances · addAnother · info ·
capitalIncome · wageTax · eur
```

`answer.type` matches `input.type`, or is `empty` while nothing has been entered.

Your UI needs a component per type — the demo implements all of them
([`app/tax/[filingUUID]/inputs`](../app/tax/%5BfilingUUID%5D)), and each `input`
carries its own options, bounds and validation rules, so the components stay dumb.

Three `status` fields matter beyond `answered`/`complete`:
`status.prefilledFromPartner` (your slug), `status.prefilledFromYear` and
`status.prefilledFromElster` — while set, show a "Pre-filled from …" hint; they clear
when the user confirms or edits the value.

**The `eur` question.** The Anlage EÜR is the one input that is a whole document
rather than a field: business details, amounts by EÜR category code, year-end
allowances, assets and optional sections, all in one answer with a `status` of
`draft` or `complete`. Send the complete object on every save. A `draft` is stored
but leaves the question unanswered; the section only completes with `complete`.
`POST /api/v1/eur/{f}/preview` calculates an answer without saving it and returns the
`totals`, the `blockers` that still stand in the way and `canComplete` — call it
before you offer "complete". The demo keeps the EÜR as editable JSON with a "Check"
button ([`inputs/EurInput.tsx`](../app/tax/%5BfilingUUID%5D/inputs/EurInput.tsx)); your
product renders its own form over the same fields.

**Submitting an answer:**

```bash
curl -X PUT "$API/api/v1/answer/$FILING/$QUESTION?includeNext=true" \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"value": {"type": "amount", "number": 42000}, "answered": true}'
```

`value` always carries its `type`, the same as the question's `input.type`.

`includeNext=true` returns `{question, nextQuestion}` in one round trip — the saved
question (re-render it: answering can change validation or downstream visibility)
plus the next one to show. Skip the extra `GET`.

| Response | Meaning | What to do |
|----------|---------|------------|
| `200` | Saved | Render `nextQuestion`; `null` → section boundary, consult navigation |
| `400` | Value failed validation (`ANSWER_VALIDATION_FAILED` and related codes; `EUR_ANSWER_INVALID` for the EÜR) | Show `error.details` — messages in `en`/`de`, or the list of reasons for the EÜR |
| `409` `FILING_READ_ONLY` | Filing is in review / submitted | Stop editing; `error.details.messages` carries user-facing copy in both languages |
| `410` | Filing deleted | Back to step 3 |

Repeatable groups (e.g. several employers) end in an `addAnother` question. On
"yes", call `POST /api/v1/answer/{f}/{questionUUID}/one-more` — it returns the first
question of the new entry; on "no", save `{"type": "addAnother", "added": false}` like
any other answer. The demo's question player shows the pattern.

### Step 6 — The live estimate

`GET /api/v1/filing/{f}/calculation` → `total`, the current refund estimate in euros
(negative when tax is due), next to the income and tax figures it is made of; add
`?breakdown=true` for the detailed lines. With an EÜR in the filing, its profit is
part of the estimate. Cheap enough to call after every saved answer — the running
number is one of the strongest UX elements of the flow, use it.

### Step 7 — Finish: verify identity, confirm, track

When every section reports complete, the filing moves to `prepared` on its own (and
back to `inProgress` if an answer changes).

1. **Identity verification** (KYC, required before confirming):
   `POST /api/v1/user/me/identity-verification/link` → `{ link }` — send the user
   there (returns `403` if already verified, which is fine to treat as done).
   Poll `GET /api/v1/user/me/identity-verification/status` →
   `unverified | pending | verified | rejected`. Once verified, the user's
   `prepared` filings move to `identityVerified`.
2. **Confirm** — `POST /api/v1/filing/{f}/confirm` sends the filing for review: it
   moves to `inReview` and its answers become read-only. A filing that is not
   `identityVerified` yet answers `400` `INVALID_STATE_TRANSITION`; a check across
   several entries that fails answers `400` `CROSS_VALIDATION_AGGREGATE_FAILED` with
   `messages` to show the user.
3. **Track** — from here AnyTax reviews and submits to the tax office. Poll
   `GET /api/v1/filing` and reflect `status` in your UI:

```
inProgress ↔ prepared → identityVerified → inReview → submitted → processed
```

`submitted` = filed with the Finanzamt; `processed` = the tax assessment arrived.

## 5. Error handling reference

| Status | Code / message | Where | Recovery |
|--------|----------------|-------|----------|
| `401` | `Invalid credentials` | partner auth | Wrong slug/secret pair or environment — fix config |
| `401` | token expired | any user call | Re-run step 1, retry once |
| `401` | `ACCOUNT_DEACTIVATED` / `ACCOUNT_REVOKED` | any user call | The account was closed — stop, do not retry |
| `404` | `User not found for this partner` | `users/login` | Expected on first contact → `register` |
| `4xx` | `Filing already exists for scenario …` | `POST /filing` | Reuse the existing (non-deleted) filing |
| `400` | `ANSWER_VALIDATION_FAILED`, `EUR_ANSWER_INVALID` | `PUT /answer/…` | Show `error.details` next to the field |
| `400` | `INVALID_STATE_TRANSITION` | `…/confirm` | Identity not verified yet — finish step 7.1 first |
| `409` | `FILING_READ_ONLY` | answer / prefill | Filing under review — render read-only |
| `410` | gone | anything on a deleted filing | Create a new filing |
| `204` | (no content) | `question/next` | Last question of the flow — check navigation for open sections |
| `429` | rate limited | anywhere | Exponential backoff |

Every error response carries a `requestId` — include it when contacting AnyTax
support, it lets us find the exact request in our logs.

## 6. Security checklist

- [ ] `clientSecret` only in server-side configuration — never in client code, mobile builds, or git
- [ ] The user JWT is either kept server-side (proxy pattern, as in this repo) or, if handed to the browser, never stored anywhere the partner secret lives
- [ ] `X-Partner-Slug` sent on API calls so prefill attribution works
- [ ] `401` triggers re-login, not a retry loop with cached credentials
- [ ] Your logs never print the `clientSecret` or user JWTs

## 7. Trying it with this repository

`SETUP.md` covers installation; the short version — no database required:

```bash
cp .env.example .env      # fill in the credentials AnyTax gave you
npm install
npm run dev
```

Open `/dashboard`, sign in with the demo credentials (from `.env`; defaults
`demo.user@example.com` / `password123`), confirm **which email to test with** — that
email is the identity every call acts as — and walk the filing at `/tax`. Everything
you see (questions, inputs, sidebar, estimate, confirmation, identity verification)
is rendered by this app from the API responses, which makes it a working blueprint
for your own UI.
