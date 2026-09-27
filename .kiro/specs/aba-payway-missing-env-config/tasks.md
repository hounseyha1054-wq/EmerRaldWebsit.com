# Implementation Plan

- [ ] 1. Write bug condition exploration test
  - **Property 1: Bug Condition** - Missing PayWay Env Vars Cause 503
  - **CRITICAL**: This test MUST FAIL on unfixed code — failure confirms the bug exists
  - **DO NOT attempt to fix the test or the code when it fails**
  - **NOTE**: This test encodes the expected behavior — it will validate the fix when it passes after implementation
  - **GOAL**: Surface counterexamples that demonstrate the bug exists
  - **Scoped PBT Approach**: Scope the property to concrete failing cases — server started with no PayWay keys, valid cart payload POSTed to `/api/payment/create`
  - Using the current `back-end/.env` (no PayWay keys), POST `/api/payment/create` with a valid items array and customer object
  - The test asserts `isBugCondition(process.env)` is true (at least one of `PAYWAY_MERCHANT_ID`, `PAYWAY_API_KEY`, `PAYWAY_RETURN_URL`, `FRONTEND_URL` is absent or empty)
  - The test asserts the response status is **503** and the message contains `"ABA PayWay is not configured"`
  - Also test partial-key scenarios: set only `PAYWAY_MERCHANT_ID`, omit the other two required keys — `payWayConfig()` must still throw
  - Run test on UNFIXED code
  - **EXPECTED OUTCOME**: Test FAILS on the assertion that env vars are present — **this is correct, it proves the bug exists**
  - Document counterexamples found (e.g., `"POST /api/payment/create → HTTP 503: ABA PayWay is not configured. Set PAYWAY_MERCHANT_ID, PAYWAY_API_KEY, and PAYWAY_RETURN_URL."`)
  - Mark task complete when test is written, run, and the failure (503 response) is documented
  - _Requirements: 1.1, 1.2_

- [ ] 2. Write preservation property tests (BEFORE implementing fix)
  - **Property 2: Preservation** - Cart Validation, Auth Guards, and Non-Payment Routes Unchanged
  - **IMPORTANT**: Follow observation-first methodology
  - Observe: POST `/api/payment/create` with `items: []` on unfixed code → HTTP 400, `"Your cart contains an invalid item or quantity."`
  - Observe: POST `/api/payment/create` with a non-ObjectId `productId` on unfixed code → HTTP 400
  - Observe: POST `/api/payment/create` with `quantity: 0` or `quantity: 21` on unfixed code → HTTP 400
  - Observe: GET `/api/product` on unfixed code → HTTP 200 with product list
  - Observe: POST `/api/user/login` on unfixed code → HTTP 200/401 (auth flow unaffected)
  - Write property-based test: for all cart payloads where `validCart(items)` returns false, `/api/payment/create` always returns HTTP 400 regardless of env state (from Preservation Requirements in design)
  - Write property-based test: for all non-payment routes, responses are identical before and after the fix
  - Verify all preservation tests PASS on UNFIXED code
  - **EXPECTED OUTCOME**: Tests PASS (this confirms baseline behavior to preserve)
  - Mark task complete when tests are written, run, and passing on unfixed code
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_

- [ ] 3. Fix for missing ABA PayWay environment variables

  - [ ] 3.1 Populate `back-end/.env` with the five missing PayWay keys
    - Open `back-end/.env` and append the following key-value pairs (do NOT modify any existing keys)
    - Add `PAYWAY_MERCHANT_ID="ec478625"` (sandbox merchant ID from `.env.example`)
    - Add `PAYWAY_API_KEY="2D28661E5C15B505B4EAE19DD3CB0F41070C8296"` (sandbox API key from `.env.example`)
    - Add `PAYWAY_RETURN_URL="https://back-endemerald-bistro-com-1.onrender.com/api/payment/callback"` (must be HTTPS and whitelisted in PayWay merchant profile)
    - Add `PAYWAY_SANDBOX=true` (routes all requests through the sandbox base URL)
    - Add `FRONTEND_URL="https://emerald-bistro.vercel.app"` (adds the deployed frontend origin to the CORS allowed-origins list and supplies the value for `getFrontendUrl()` success/cancel redirect URLs)
    - Confirm no existing keys (`MONGODB_URL`, `CLOUDINARY_*`, `JWT_SECRET_KEY`, etc.) are altered or removed
    - _Bug_Condition: isBugCondition(process.env) where at least one of PAYWAY_MERCHANT_ID, PAYWAY_API_KEY, PAYWAY_RETURN_URL, FRONTEND_URL is undefined or empty string_
    - _Expected_Behavior: After appending these keys, isBugCondition(process.env) returns false; payWayConfig() resolves without throwing; /api/payment/create returns HTTP 201 with a signed PayWay form_
    - _Preservation: Existing back-end/.env entries are not modified; all non-payment features continue to work without disruption_
    - _Requirements: 2.1, 2.2, 2.3, 3.5_

  - [ ] 3.2 Add `validateEnv()` startup guard to `back-end/api/index.js`
    - After the `import 'dotenv/config'` line, define the `requiredEnvVars` array containing: `'MONGODB_URL'`, `'JWT_SECRET_KEY'`, `'CLOUDINARY_CLOUD_NAME'`, `'CLOUDINARY_API_KEY'`, `'CLOUDINARY_API_SECRET'`, `'PAYWAY_MERCHANT_ID'`, `'PAYWAY_API_KEY'`, `'PAYWAY_RETURN_URL'`, `'FRONTEND_URL'`
    - Define `validateEnv()` that filters `requiredEnvVars` for any key where `!process.env[key]` and logs a single `[CONFIG WARNING]` line listing all missing keys
    - Call `validateEnv()` immediately before `ConnectDb()` so missing configuration is surfaced in logs at deploy time, not at the first payment request
    - The server must still start even if warnings are logged (do not throw — other routes must remain operational)
    - _Bug_Condition: isBugCondition(process.env) — missing vars are now caught at startup instead of silently failing at request time_
    - _Expected_Behavior: On a correctly configured server validateEnv() logs nothing; on a misconfigured server it logs a clear [CONFIG WARNING] listing the missing keys_
    - _Preservation: ConnectDb(), CloudinaryConfig(), all route registrations, and the app.listen() call are unchanged_
    - _Requirements: 2.1, 3.5_

  - [ ] 3.3 Verify bug condition exploration test now passes
    - **Property 1: Expected Behavior** - Missing PayWay Env Vars Cause 503
    - **IMPORTANT**: Re-run the SAME test from task 1 — do NOT write a new test
    - Restart the backend server so the newly populated `.env` is loaded by `dotenv/config`
    - Re-run the exploration test from step 1 against the now-configured server
    - **EXPECTED OUTCOME**: Test PASSES — `isBugCondition(process.env)` is now false, `/api/payment/create` returns HTTP 201 with `success: true`, `payment.url` contains the sandbox base URL, and `payment.fields.hash` is a non-empty base64 string
    - _Requirements: 2.1, 2.2_

  - [ ] 3.4 Verify preservation tests still pass
    - **Property 2: Preservation** - Cart Validation, Auth Guards, and Non-Payment Routes Unchanged
    - **IMPORTANT**: Re-run the SAME tests from task 2 — do NOT write new tests
    - Run all preservation property tests from step 2 against the fixed server
    - **EXPECTED OUTCOME**: Tests PASS — empty-cart 400, invalid-cart 400, non-payment route responses are identical to the baseline observed in step 2
    - Confirm no regressions in callback HMAC verification, user auth, product listing, or reservation endpoints

- [ ] 4. Checkpoint — Ensure all tests pass
  - Run the full test suite and confirm every test from tasks 1–3.4 passes
  - Confirm `validateEnv()` logs no warnings when the server starts with the fully populated `.env`
  - Confirm `validateEnv()` logs a clear `[CONFIG WARNING]` when any key is temporarily removed (smoke test)
  - Ensure all tests pass; ask the user if any questions arise
