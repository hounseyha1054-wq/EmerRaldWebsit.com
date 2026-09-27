# Bugfix Requirements Document

## Introduction

The ABA PayWay payment integration is non-functional because the required environment variables (`PAYWAY_MERCHANT_ID`, `PAYWAY_API_KEY`, `PAYWAY_RETURN_URL`, `PAYWAY_SANDBOX`, and `FRONTEND_URL`) are absent from `back-end/.env`. When a logged-in user clicks "PAY WITH ABA PAYWAY" in the cart drawer, the backend's `payWayConfig()` function throws a configuration error, the `/api/payment/create` endpoint returns a 503, and the PayWay hosted checkout page is never reached. Additionally, `FRONTEND_URL` being unset causes the CORS allowed-origins list to be incomplete, which can independently block the request before it reaches the controller.

## Bug Analysis

### Current Behavior (Defect)

1.1 WHEN the user clicks the Pay button and `PAYWAY_MERCHANT_ID`, `PAYWAY_API_KEY`, or `PAYWAY_RETURN_URL` are not set in `back-end/.env` THEN the system throws a configuration error and returns a 503 response from `/api/payment/create`

1.2 WHEN the backend returns a 503 THEN the system displays a toast error in the frontend and does not submit the PayWay checkout form

1.3 WHEN `FRONTEND_URL` is not set in `back-end/.env` THEN the system omits the frontend origin from the CORS allowed-origins list, which may cause the browser to block the `/api/payment/create` request before it reaches the controller

### Expected Behavior (Correct)

2.1 WHEN `PAYWAY_MERCHANT_ID`, `PAYWAY_API_KEY`, `PAYWAY_RETURN_URL`, `PAYWAY_SANDBOX`, and `FRONTEND_URL` are present in `back-end/.env` THEN the system SHALL allow `payWayConfig()` to resolve successfully without throwing a configuration error

2.2 WHEN the Pay button is clicked with a valid cart and the environment is correctly configured THEN the system SHALL create an order in the database, build a signed PayWay form, and redirect the browser to the ABA PayWay sandbox checkout page

2.3 WHEN `FRONTEND_URL` is set in `back-end/.env` THEN the system SHALL include the frontend origin in the CORS allowed-origins list so that cross-origin requests from the frontend are not blocked

### Unchanged Behavior (Regression Prevention)

3.1 WHEN the cart is empty and the user attempts to check out THEN the system SHALL CONTINUE TO display a warning toast and not submit any payment request

3.2 WHEN the user is not logged in and attempts to check out THEN the system SHALL CONTINUE TO display a "Please sign in" toast and not submit any payment request

3.3 WHEN the cart contains invalid items or quantities THEN the system SHALL CONTINUE TO return a 400 validation error from `/api/payment/create`

3.4 WHEN the ABA PayWay sandbox sends a callback to `/api/payment/callback` after a completed transaction THEN the system SHALL CONTINUE TO verify the HMAC signature and update the order status accordingly

3.5 WHEN other backend environment variables (`MONGODB_URL`, `CLOUDINARY_*`, `JWT_SECRET_KEY`, etc.) are already set THEN the system SHALL CONTINUE TO operate all non-payment features without disruption
