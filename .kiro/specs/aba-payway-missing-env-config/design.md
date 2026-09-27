# ABA PayWay Missing Env Config Bugfix Design

## Overview

The ABA PayWay payment integration fails silently because five required environment variables are absent from `back-end/.env`. When a user clicks "PAY WITH ABA PAYWAY", the backend's `payWayConfig()` reads `undefined` for `PAYWAY_MERCHANT_ID`, `PAYWAY_API_KEY`, and `PAYWAY_RETURN_URL`, throws a configuration error, and returns HTTP 503. The frontend displays a toast error and never submits the PayWay checkout form.

A secondary effect: `FRONTEND_URL` being absent causes the CORS allowed-origins array to contain `undefined` (filtered to nothing by `.filter(Boolean)`), which may independently block the preflight request before it reaches the controller in deployed environments.

The fix is entirely configuration-level: populate `back-end/.env` with the five keys already documented in `.env.example`, and optionally add a startup validation guard in `back-end/api/index.js` that logs a clear warning on missing keys so future deployments surface the problem immediately. No logic changes are needed in `paymentController.js` or `CartDrawer.jsx`.

## Glossary

- **Bug_Condition (C)**: The condition that triggers the bug — one or more of `PAYWAY_MERCHANT_ID`, `PAYWAY_API_KEY`, `PAYWAY_RETURN_URL`, or `FRONTEND_URL` is absent from `back-end/.env` at server startup.
- **Property (P)**: The desired behavior when the Pay button is clicked and the environment is correctly configured — `payWayConfig()` resolves without throwing, an order is created, and a signed PayWay form is returned to the browser.
- **Preservation**: Existing cart validation, auth checks, non-payment API routes, and the ABA PayWay callback handler must remain unchanged by this fix.
- **payWayConfig()**: The function in `back-end/controller/paymentController.js` that reads the five env vars and throws if any of the three payment-critical ones are missing.
- **CORS allowed-origins array**: The list built in `back-end/api/index.js` that includes `process.env.FRONTEND_URL`; if that variable is undefined the entry is removed by `.filter(Boolean)`, potentially blocking cross-origin requests.
- **`.env.example`**: The template file at `back-end/.env.example` that already contains the correct keys and sandbox placeholder values.

## Bug Details

### Bug Condition

The bug manifests when the backend process starts without the five ABA PayWay / CORS environment variables set. `payWayConfig()` performs a guard check and throws immediately if any of the three payment-critical variables are undefined, which surfaces as HTTP 503 on every `/api/payment/create` call.

**Formal Specification:**
```
FUNCTION isBugCondition(envVars)
  INPUT: envVars — the process.env object at server startup
  OUTPUT: boolean

  RETURN (envVars.PAYWAY_MERCHANT_ID  IS undefined OR IS empty string)
      OR (envVars.PAYWAY_API_KEY      IS undefined OR IS empty string)
      OR (envVars.PAYWAY_RETURN_URL   IS undefined OR IS empty string)
      OR (envVars.FRONTEND_URL        IS undefined OR IS empty string)
END FUNCTION
```

### Examples

- **Reproduction**: Server starts with the current `back-end/.env` (no PayWay keys). User adds an item to the cart, clicks "PAY WITH ABA PAYWAY". Expected: browser redirects to ABA PayWay sandbox checkout. Actual: toast error "ABA PayWay is not configured. Set PAYWAY_MERCHANT_ID, PAYWAY_API_KEY, and PAYWAY_RETURN_URL."
- **CORS secondary effect**: In a deployed environment where the frontend origin differs from `localhost:5173`, `FRONTEND_URL` being absent means the CORS list only contains the two hardcoded localhost origins. The browser's preflight for `https://emerald-bistro.vercel.app/api/payment/create` is blocked with a CORS error before `payWayConfig()` is even reached.
- **Empty cart guard (unaffected)**: User clicks Pay with an empty cart. Expected and actual: warning toast, no API call made. Bug condition does not apply.
- **Unauthenticated guard (unaffected)**: Logged-out user clicks Pay. Expected and actual: "Please sign in" toast, no API call made. Bug condition does not apply.

## Expected Behavior

### Preservation Requirements

**Unchanged Behaviors:**
- Clicking "PAY WITH ABA PAYWAY" with an empty cart must continue to show a warning toast and not call `/api/payment/create`.
- Clicking "PAY WITH ABA PAYWAY" while not logged in must continue to show "Please sign in" toast and not call `/api/payment/create`.
- The `/api/payment/callback` endpoint must continue to verify the PayWay HMAC signature and update order status on valid callbacks.
- All non-payment API routes (`/api/user`, `/api/product`, `/api/reservation`) must continue to operate without disruption.
- Existing `back-end/.env` variables (`MONGODB_URL`, `CLOUDINARY_*`, `JWT_SECRET_KEY`, etc.) must not be modified or removed.

**Scope:**
All inputs that do NOT involve the five missing environment variables (i.e., all non-payment flows, and any payment flow once the env is correctly populated) should be completely unaffected by this fix. The change is additive — new key-value pairs are appended to `.env`.

## Hypothesized Root Cause

Based on the bug description and code analysis, the root cause chain is:

1. **Missing `.env` entries**: The five variables were never added to `back-end/.env` when the PayWay integration was first wired up. The `.env.example` template exists but was not applied to the actual `.env` file.
   - `PAYWAY_MERCHANT_ID`, `PAYWAY_API_KEY`, `PAYWAY_RETURN_URL` — required by `payWayConfig()` guard
   - `PAYWAY_SANDBOX` — controls sandbox vs production base URL (defaults to `true` if absent, so not strictly fatal, but should be explicit)
   - `FRONTEND_URL` — required for CORS list completeness and for `getFrontendUrl()` fallback resolution in deployed environments

2. **No startup validation**: `back-end/api/index.js` starts the server without any check for required env vars. Missing configuration is only discovered at request time when `payWayConfig()` throws, producing a 503 that is cryptic to operators.

3. **Silent CORS gap**: The `.filter(Boolean)` on the CORS origins array correctly prevents `undefined` from being added, but this means a missing `FRONTEND_URL` silently narrows the allowed-origins list without any log warning.

## Correctness Properties

Property 1: Bug Condition — Environment Variables Present and Payment Proceeds

_For any_ server startup where `isBugCondition(process.env)` returns true (one or more PayWay env vars are missing), the system SHALL — after the fix is applied — have `isBugCondition(process.env)` return false, allowing `payWayConfig()` to resolve without throwing, the `/api/payment/create` endpoint to return HTTP 201 with a signed PayWay form, and the browser to be redirected to the ABA PayWay sandbox checkout page.

**Validates: Requirements 2.1, 2.2**

Property 2: Preservation — Non-Payment and Guard Behaviors Unchanged

_For any_ input where the bug condition does NOT hold (empty cart, unauthenticated user, non-payment API calls, PayWay callback processing), the fixed configuration SHALL produce exactly the same behavior as before the fix, preserving all existing validation, authentication, and routing logic.

**Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5**

## Fix Implementation

### Changes Required

**File 1**: `back-end/.env`

**Operation**: Append the five missing key-value pairs (additive, no existing keys touched).

**Specific Changes**:
1. **Add `PAYWAY_MERCHANT_ID`**: Set to the sandbox merchant ID from `.env.example` (`ec478625`).
2. **Add `PAYWAY_API_KEY`**: Set to the sandbox API key from `.env.example`.
3. **Add `PAYWAY_RETURN_URL`**: Set to the sandbox callback URL from `.env.example` (`https://back-endemerald-bistro-com-1.onrender.com/api/payment/callback`). This must be an HTTPS URL whitelisted in the PayWay merchant profile.
4. **Add `PAYWAY_SANDBOX`**: Set to `true` to route through the sandbox base URL.
5. **Add `FRONTEND_URL`**: Set to the deployed frontend origin (`https://emerald-bistro.vercel.app`) so it appears in the CORS allowed-origins list and in `getFrontendUrl()` for success/cancel redirect URLs.

---

**File 2** *(optional)*: `back-end/api/index.js`

**Operation**: Add a startup validation function that checks required env vars and logs a structured warning if any are absent. The server still starts (to avoid breaking other routes), but the warning makes missing configuration visible in logs at deploy time.

**Specific Changes**:
1. **Add `validateEnv()` function**: Checks a list of required variable names against `process.env` and logs a `[CONFIG WARNING]` for each missing one.
2. **Call `validateEnv()` at startup**: Place the call immediately after `dotenv/config` is loaded, before `ConnectDb()` and `CloudinaryConfig()`.

```javascript
// Suggested implementation for back-end/api/index.js
const requiredEnvVars = [
  'MONGODB_URL',
  'JWT_SECRET_KEY',
  'CLOUDINARY_CLOUD_NAME',
  'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET',
  'PAYWAY_MERCHANT_ID',
  'PAYWAY_API_KEY',
  'PAYWAY_RETURN_URL',
  'FRONTEND_URL',
];

const validateEnv = () => {
  const missing = requiredEnvVars.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    console.warn(
      `[CONFIG WARNING] Missing required environment variables: ${missing.join(', ')}. ` +
      'Some features may be unavailable.'
    );
  }
};
```

## Testing Strategy

### Validation Approach

The testing strategy follows a two-phase approach: first, confirm the bug manifests on the unfixed environment, then verify the fix resolves it and leaves all preserved behaviors intact.

### Exploratory Bug Condition Checking

**Goal**: Surface counterexamples that demonstrate the bug BEFORE applying the fix. Confirm that the root cause is purely the missing env vars and not a code defect in `paymentController.js`.

**Test Plan**: With the current `back-end/.env` (no PayWay keys), make a direct HTTP POST to `/api/payment/create` with a valid cart payload and observe the response.

**Test Cases**:
1. **Missing all PayWay keys**: POST `/api/payment/create` with valid items and customer — expect HTTP 503 and `"ABA PayWay is not configured"` message (will occur on unfixed env).
2. **CORS preflight from deployed origin**: Send an `OPTIONS` preflight from `https://emerald-bistro.vercel.app` — expect a 403/missing `Access-Control-Allow-Origin` header (will occur on unfixed env without `FRONTEND_URL`).
3. **Empty cart guard**: POST `/api/payment/create` with `items: []` — expect HTTP 400 validation error regardless of env state (unaffected by the fix).
4. **Partial keys present**: Set only `PAYWAY_MERCHANT_ID`, omit the other two required keys — expect `payWayConfig()` still throws (confirms the guard checks all three).

**Expected Counterexamples**:
- HTTP 503 with the exact message `"ABA PayWay is not configured. Set PAYWAY_MERCHANT_ID, PAYWAY_API_KEY, and PAYWAY_RETURN_URL."`
- Possible cause confirmed: missing `.env` entries, not a logic bug.

### Fix Checking

**Goal**: Verify that after the five keys are added to `.env`, `isBugCondition(process.env)` returns false and payment creation succeeds.

**Pseudocode:**
```
FOR ALL envState WHERE isBugCondition(envState) WAS true BEFORE fix DO
  restart server with populated .env
  result := POST /api/payment/create (valid cart, valid customer)
  ASSERT result.status === 201
  ASSERT result.body.success === true
  ASSERT result.body.payment.url contains sandboxBaseUrl
  ASSERT result.body.payment.fields.hash is a non-empty base64 string
END FOR
```

### Preservation Checking

**Goal**: Verify that for all inputs where the bug condition does NOT hold, behavior is identical before and after the fix.

**Pseudocode:**
```
FOR ALL input WHERE NOT isBugCondition(input) DO
  ASSERT originalBehavior(input) === fixedBehavior(input)
END FOR
```

**Testing Approach**: Property-based testing is recommended for preservation checking because it generates many combinations of cart contents and customer data across the full valid input domain, catching regressions that targeted unit tests might miss.

**Test Cases**:
1. **Empty cart preservation**: POST with `items: []` — must still return HTTP 400 after the fix, identical to before.
2. **Invalid productId preservation**: POST with a non-ObjectId string — must still return HTTP 400 after the fix.
3. **Quantity out of range**: POST with `quantity: 0` or `quantity: 21` — must still return HTTP 400 after the fix.
4. **Callback HMAC preservation**: POST to `/api/payment/callback` with a valid or invalid signature — must behave identically to before the fix.
5. **Non-payment routes**: GET `/api/product`, POST `/api/user/login`, etc. — must respond identically to before the fix.

### Unit Tests

- Test that `payWayConfig()` throws the correct error message when each of the three required vars is individually absent.
- Test that `payWayConfig()` resolves successfully when all required vars are present.
- Test that `validCart()` rejects empty arrays, arrays longer than 50, invalid ObjectIds, and out-of-range quantities.
- Test that `getFrontendUrl()` falls back correctly when `FRONTEND_URL` is unset but a valid `req.headers.origin` is provided.

### Property-Based Tests

- Generate random valid cart payloads (1–50 items, valid ObjectIds, quantities 1–20) and verify that once the env is populated, `createPayment` always returns HTTP 201 with a hash field present.
- Generate random invalid cart payloads and verify `createPayment` always returns HTTP 400 regardless of env state.
- Generate random non-payment request inputs and verify none of them cause the startup validation guard to produce a false positive.

### Integration Tests

- Full flow test: populate `.env`, start server, POST to `/api/payment/create`, follow the returned URL to the ABA PayWay sandbox, verify the checkout page loads with the correct merchant ID and amount.
- CORS integration test: send a request from the configured `FRONTEND_URL` origin and verify `Access-Control-Allow-Origin` is present and matches.
- Callback flow test: simulate a PayWay callback POST with a valid HMAC signature and verify the order status is updated to `"paid"`.
