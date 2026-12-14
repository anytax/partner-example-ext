# White-Label Integration Guide

Send a user from your product into their AnyTax white-label tax filing — already signed
in, with a return open and pre-filled from the data you hold. Your user never sees a
second login screen and never types data you already have.

This guide is self-contained. The repository around it is a working reference
implementation: every step described here is implemented in
[`lib/whitelabel/anytax.ts`](../lib/whitelabel/anytax.ts) and
[`app/actions/whitelabel.ts`](../app/actions/whitelabel.ts), and you can run it against
your own credentials.

> Keeping the whole filing UI **inside your own product**, driven by the Partner API,
> is the other integration model — see [API_INTEGRATION.md](API_INTEGRATION.md).

---

## 1. What you get, in five steps

| # | Step | Endpoint | Where it runs |
|---|------|----------|---------------|
| 1 | Authenticate the user as your partner account | `POST /api/v1/partner/users/login` (or `…/register`) | your backend |
| 2 | Pick the tax year | `GET /api/v1/scenarios` | your backend |
| 3 | Open (or reuse) the return | `POST /api/v1/filing` | your backend |
| 4 | Pre-fill it with what you know | `POST /api/v1/answer/{filingUUID}/prefill` | your backend |
| 5 | Mint a one-time SSO code and redirect the browser | `POST /api/v1/partner/sso/token` → `302` | your backend → user's browser |

The user lands on `https://{your-slug}.anytax.io`, authenticated, on their pre-filled
return.

**The one rule that is not negotiable:** steps 1–5 run on **your backend**. The
`clientSecret` must never reach a browser, a mobile app binary, or a public repository.
The only thing that ever travels through the user's browser is the opaque, single-use,
60-second SSO code.

## 2. Before you start

AnyTax issues these during onboarding:

| You need | Example | Notes |
|----------|---------|-------|
| Partner `slug` | `acme` | Identifies your partner account; also your subdomain |
| `clientSecret` | `q1w2…` | Server-side only. Rotatable on request or via the partner dashboard |
| API base URL | `https://api.anytax.io` | Environment-specific; sandbox URL provided for testing |
| White-label host | `https://acme.anytax.io` | AnyTax serves it for your account, themed to your brand |

Users created through your partner account are **scoped to it**: the same email can
exist independently under different partners, and your API calls can only ever see your
own users.

## 3. The whole path at a glance

```mermaid
sequenceDiagram
    participant B as User's browser
    participant P as Your backend
    participant A as AnyTax API
    participant W as {slug}.anytax.io

    B->>P: clicks "File my taxes"
    P->>A: 1. POST /partner/users/login {slug, clientSecret, email}
    alt user not seen before (404)
        P->>A: POST /partner/users/register {…, name, surname}
    end
    A-->>P: accessToken (JWT, 1 h) + user.id
    P->>A: 2. GET /scenarios (Bearer)
    A-->>P: years + existing filings per year
    alt no filing for the chosen year
        P->>A: 3. POST /filing {scenarioUUID}
    else filing exists
        Note over P: reuse its uuid — creating again fails
    end
    P->>A: 4. POST /answer/{filingUUID}/prefill {personal…}
    A-->>P: applied count + warnings
    P->>A: 5. POST /partner/sso/token {slug, clientSecret, userId, returnPath}
    A-->>P: ssoCode (60 s, single use)
    P-->>B: 302 → https://{slug}.anytax.io/auth/sso?code=…
    B->>W: GET /auth/sso?code=…
    W->>A: exchange code (browser-driven)
    A-->>B: session cookie + 302 → returnPath
    Note over B,W: user is in, on the pre-filled return
```

---

## 4. The steps in detail

### Step 1 — Authenticate the user as your partner

Try login first; register only on 404. This order makes the flow idempotent — you never
need to track on your side whether a user has been provisioned.

```bash
curl -X POST "$API/api/v1/partner/users/login" \
  -H 'Content-Type: application/json' \
  -d '{"slug":"acme","clientSecret":"…","email":"max@example.com"}'
```

**Branches:**

| Response | Meaning | What to do |
|----------|---------|------------|
| `200` | User exists under your partner | Keep `data.accessToken` and `data.user.id` |
| `404` `User not found for this partner` | First visit | Call `register` (below) |
| `401` `Invalid credentials` | Wrong slug/secret pair | Fix configuration — do **not** retry in a loop |
| `429` | Rate limited | Back off and retry |

```bash
curl -X POST "$API/api/v1/partner/users/register" \
  -H 'Content-Type: application/json' \
  -d '{"slug":"acme","clientSecret":"…","email":"max@example.com","name":"Max","surname":"Mustermann"}'
```

| Response | Meaning | What to do |
|----------|---------|------------|
| `201` | Created | Keep `accessToken` + `user.id` |
| `409` | Already exists (race, or you skipped login) | Call `login` |

Both return the same shape: a user-scoped JWT (`accessToken`, ~1 hour) for steps 2–4,
and the numeric `user.id` you will need for the SSO mint in step 5. There is a refresh
endpoint, but for this flow it is simpler to treat the token as disposable: it is minted
fresh on every handoff.

> A subtlety worth knowing: `email` is unique **per partner**, not globally. If your
> user also has a personal AnyTax account, those are two different accounts with
> separate data. Your integration only ever touches the one under your slug.

### Step 2 — Pick the tax year

```bash
curl "$API/api/v1/scenarios" -H "Authorization: Bearer $TOKEN"
```

Each scenario is one return for one tax year. The response also nests the current
user's existing `filings` per scenario, so this single call tells you both *what can be
filed* and *what is already in progress*:

```jsonc
{
  "success": true,
  "data": [
    {
      "uuid": "a1b2c3d4-…",
      "year": 2025,
      "formType": "ESt",           // ESt = income tax | EUER = the EÜR on its own
      "status": "active",          // active | review | inactive
      "filings": [                  // this user's returns for this year
        { "uuid": "f1e2d3c4-…", "status": "inProgress", "progress": 45 }
      ]
    }
  ]
}
```

**Branches:**

- Only `status: "active"` scenarios accept new filings. `review` and `inactive` ones
  may still carry the user's old filings — show them read-only if you list history.
- Multiple years can be active at once (e.g. 2024 and 2025). Let the user choose, or
  default to the newest.
- `formType` says which return the scenario files: `ESt` is the income-tax return
  (which can include an Anlage EÜR), `EUER` is the EÜR on its own. A year can carry
  both, so pick by `formType` as well as by `year`.
- `filings` non-empty → skip step 3 and reuse that filing's `uuid`. This is the
  "continue where you left off" path.

### Step 3 — Open the return (or reuse the existing one)

```bash
curl -X POST "$API/api/v1/filing" \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"scenarioUUID":"a1b2c3d4-…"}'
```

| Response | Meaning | What to do |
|----------|---------|------------|
| `201` | Created | Keep `data.uuid` |
| `4xx` `Filing already exists for scenario …` | One return per user per scenario | Reuse the uuid from step 2's `filings` — this is normal, not an error |
| `400` `SCENARIO_INACTIVE` | Year closed between steps 2 and 3 | Re-fetch scenarios |
| `404` | Unknown scenario uuid | Re-fetch scenarios |

Design your flow so "already exists" never surprises you: check step 2's nested
`filings` first and only create when the list is empty. The reference implementation
does exactly this (`findOrCreateFiling` in `lib/whitelabel/anytax.ts`).

### Step 4 — Pre-fill

```bash
curl -X POST "$API/api/v1/answer/$FILING_UUID/prefill" \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{
    "personal": {
      "firstName": "Max",
      "lastName": "Mustermann",
      "dateOfBirth": "1990-05-15",
      "taxId": 12345678901,
      "iban": "DE89370400440532013000",
      "address": {
        "street": "Chausseestraße", "houseNumber": "37",
        "zipCode": "10115", "city": "Berlin",
        "state": "Berlin", "country": "Germany"
      }
    }
  }'
```

The body is grouped (`personal`, `eur`, `crypto` — see the API reference for
every field; this repository's demo sends all three groups, so you can see each one
arrive in the return). **Everything is optional — send only what you have.** Two rules matter:

- `address` subfields travel together: if you send `address` at all, `street`,
  `houseNumber`, `zipCode`, `city`, `state`, `country` are all required.
- `taxId` is the 11-digit German Steuer-IdNr, digits only, as a number.

**The `eur` group — the Anlage EÜR from your bookkeeping.** Business income goes into
`eur`: business details, the VAT status, annual `amounts` keyed by EÜR category code,
the year-end allowances, assets and trips.

```json
{
  "eur": {
    "business": {
      "name": "Mustermann Design", "activity": "Grafikdesign", "kind": "freelancer",
      "owner": "person_a", "closed": "no", "propertyWithdrawn": false,
      "address": { "street": "Chausseestraße", "houseNumber": "37", "zipCode": "10115", "city": "Berlin" }
    },
    "kleinunternehmer": false,
    "amounts": { "se_revenue_vat_taxable": 62000, "se_vat_collected": 11780, "exp_telecom": 600 },
    "commute": { "declaredNone": true },
    "homeOffice": { "answer": "no" },
    "goodsTaken": { "answer": "no" }
  }
}
```

It follows its own rules — the full field tables are in the API reference:

- **Income-tax returns of 2024 and 2025 only.** Create the filing on an `ESt` scenario
  of one of those years; on any other filing the block comes back as an `UNKNOWN_KEY`
  warning keyed `eur`.
- **Replaced as a whole.** Unlike the other groups, each call replaces the previous
  EÜR prefill, so always send the complete block. It counts once in `applied`,
  however many fields it holds.
- **The user's own EÜR wins.** Once the user has saved the EÜR in the app, later `eur`
  blocks are skipped with the warning `ALREADY_EDITED`.
- **Never send calculated amounts** (depreciation, allowances, private use): they come
  back as `CALCULATED_VALUE` warnings. Send the inputs — assets, trips, the commute.
- **Stored as a draft.** The user checks the figures and completes the EÜR in the app;
  whatever you leave out, they enter. `POST /api/v1/eur/{filingUUID}/preview`
  calculates a block without saving it and lists what is still open — send the
  block with `"type": "eur"` and `"status": "draft"` added.

The demo's full block lives in [`lib/prefill-demo.ts`](../lib/prefill-demo.ts).

**One header you should not skip:** send `X-Partner-Slug: {your-slug}` on your
API calls. The "Pre-filled from {your brand}" attribution is resolved from the request's
subdomain or this header — not from the JWT — so when you call a fixed API origin
without it, prefill still works but the values show up unattributed.

```
-H "X-Partner-Slug: acme"
```

**Semantics — this is the part people get wrong:**

- **Best-effort, field by field.** Valid fields are written; invalid ones come back as
  per-key `warnings`. There is no all-or-nothing failure, so always log the response:
  `{"prefill": {"applied": 6, "warnings": []}}`.
- **Defaults, not answers.** Pre-filled values are stored *unconfirmed*: the user sees
  them as editable defaults labelled "Pre-filled from {your brand}", and the filing's
  progress stays at 0% until they confirm each one. The label disappears once the user
  confirms or edits the value.
- **Upsert.** Re-sending a field overwrites the previous *unconfirmed* value. Running
  prefill on every handoff is therefore safe and keeps your data fresh.
- **Read it back, take it back.** `GET /api/v1/answer/{filingUUID}/prefill` returns what
  is still prefilled and unconfirmed, in the same shape; sending `{"clear": true}`
  removes it again. Values the user has confirmed or edited stay.

| Response | Meaning | What to do |
|----------|---------|------------|
| `200` | Applied (check `applied` / `warnings`) | Proceed |
| `409` `FILING_READ_ONLY` | Filing is `inReview` / `submitted` | Skip prefill; still fine to SSO into it |
| `410` | Filing deleted | Create a new one (step 3) |

### Step 5 — Mint the SSO code and redirect

Mint **immediately before** the redirect — the code lives **60 seconds** and dies on
first use. Never pre-generate, cache, or reuse one.

```bash
curl -X POST "$API/api/v1/partner/sso/token" \
  -H 'Content-Type: application/json' \
  -d '{"slug":"acme","clientSecret":"…","userId":42,"returnPath":"/filing"}'
# → { "success": true, "data": { "ssoCode": "…", "expiresIn": 60 } }
```

- `userId` — the numeric id from step 1. `404` if that user does not belong to your
  partner account; `401` if the credentials are wrong or the user is inactive.
- `returnPath` — where the user lands after login. It is validated server-side:
  anything that is not a rooted, same-origin path (absolute URLs, `//host`,
  whitespace, backslashes, control characters, embedded schemes, length > 512) is
  silently replaced with the default `/filing`. You cannot redirect off-site — by
  design.

Then build the URL yourself and send the browser there with a `302` (URL-encode the
code):

```
https://{your-slug}.anytax.io/auth/sso?code={ssoCode}
```

That is the entire handoff. **You never call the exchange endpoint** — the landing page
drives the exchange from the browser, the API sets the session cookie and forwards the
user to your `returnPath`.

**What the user can see on landing — plan for all three:**

| Landing state | When | What happens |
|---------------|------|--------------|
| Signed in → `returnPath` | Normal case | Seamless |
| "Couldn't sign you in" screen | Code missing, expired (>60 s), or already used — e.g. the user refreshed the exchange page | Screen links to normal login; your "File my taxes" button simply mints a fresh code on the next click |
| Account-switch confirmation | A **different** AnyTax account is already signed in on that browser | The user must explicitly confirm the switch; sessions are never swapped silently. If they decline, they keep their current session |

### Choosing a good `returnPath`

| Goal | returnPath |
|------|-----------|
| Filing overview (default, always safe) | `/filing` |
| Filing overview with one return selected | `/filing?filingUUID={filingUUID}` |
| Land inside a specific return, on the current question | `/filing/{year}/{filingUUID}/{sectionUuid}/{subsectionUuid}/{questionUuid}` |
| Supporting documents of a submitted return (enabled for your account on request) | `/filing/{year}/{filingUUID}/documents` |

There is no page at `/filing/{filingUUID}` — the in-return route needs all five
segments. To build the deep link, resolve the current question and the section that
contains it:

1. `GET /api/v1/question/{filingUUID}/current` → the question's `uuid`
2. `GET /api/v1/navigation/sections/{filingUUID}` → section tree (`uuid`, `enabled`, `subsections`)
3. `GET /api/v1/question/{filingUUID}/section/{sectionUuid}` → which node contains that question

The reference implementation (`buildFilingReturnPath`) probes the nodes in parallel and
falls back to `/filing` if anything fails to resolve — a valid landing page always beats
a broken deep link. If deep-linking sounds like more than you need, just use `/filing`.

### After the filing — closing the loop

**Bringing the user back.** Set a return URL in the AnyTax partner dashboard under
**Settings** (an absolute `https` URL). The white-label app then shows a
**"Back to {your name}"** button: it ends the user's AnyTax session and redirects the
browser to your URL with three query parameters appended — any you already had are kept:

| Parameter | Description |
|-----------|-------------|
| `userId` | The AnyTax user id — the `user.id` from step 1 |
| `filingUUID` | The return the user was working on |
| `status` | That return's status at that moment |

```
https://portal.example.com/tax/done?userId=42&filingUUID=550e8400-…&status=inProgress
```

The parameters travel through the browser, so use them to find the return, not as
proof of its state — read that from the API. Because the session has ended, the
user's next visit needs a fresh SSO handoff (step 5). The reference implementation's
landing page is [`app/wl/done`](../app/wl/done/page.tsx).

**Showing filing state in your product** (a "your tax return" widget, status badges):
poll with the partner API from your backend. Repeat step 1 to get a token, then read
`status` (`inProgress` → `prepared` → `identityVerified` → `inReview` → `submitted`)
from `GET /api/v1/filing`, or `status` and `progress` from the `filings` nested in
`GET /api/v1/scenarios`. The reference implementation's dashboard does the latter on
every page view.

---

## 5. Error handling reference

| Status | Code / message | Where | Recovery |
|--------|----------------|-------|----------|
| `401` | `Invalid credentials` | any partner-auth call | Configuration problem: wrong slug/secret pair, or secret from another environment. Do not retry blindly |
| `404` | `User not found for this partner` | `users/login` | Expected on first contact → `register` |
| `409` | user already exists | `users/register` | Expected race → `login` |
| `4xx` | `Filing already exists for scenario …` | `POST /filing` | Expected → reuse the existing filing |
| `400` | `SCENARIO_INACTIVE` | `POST /filing` | Year closed → re-fetch scenarios |
| `409` | `FILING_READ_ONLY` | prefill | Filing under review/submitted → skip prefill |
| `200` | warning `ALREADY_EDITED` | prefill | The user has their own EÜR → keep it, your `eur` block was skipped |
| `410` | gone | prefill | Filing deleted → create a new one |
| `401`/`404` | — | `sso/token` | Bad credentials / user not yours / user inactive |
| `429` | rate limited | anywhere (SSO mint: 30/min) | Exponential backoff |

Every error response carries a `requestId` — include it when contacting AnyTax support,
it lets us find the exact request in our logs.

## 6. Security checklist

- [ ] `clientSecret` lives only in server-side configuration (env var / secret manager) — never in client code, mobile builds, or git
- [ ] All five steps run server-side; the browser only ever sees the SSO code
- [ ] SSO code minted immediately before the `302`, never stored or reused
- [ ] The redirect goes to `/auth/sso` on your white-label host, never to the API host
- [ ] The code is URL-encoded in the redirect URL
- [ ] Secret rotation planned: rotating invalidates outstanding partner JWTs, so re-login on `401` rather than caching tokens long-term
- [ ] Your logs never print the `clientSecret` or a minted `ssoCode`

## 7. Trying it with this repository

This repo is runnable proof of everything above. `SETUP.md` covers installation; the
short version — no database required:

```bash
cp .env.example .env      # fill in the credentials AnyTax gave you
npm install
npm run dev
```

Open `/wl/dashboard`, sign in with the demo credentials (from `.env`; defaults
`demo.user@example.com` / `password123`), confirm **which email to test with** — that
email is the identity the whole flow acts as — and press the button. You should land
inside AnyTax on a pre-filled return. The dashboard shows each step's outcome
(including the prefill's `applied` count), and every failure names the step that broke,
which makes it a convenient probe for validating your own credentials before you write
a line of integration code.
