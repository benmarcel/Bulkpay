# BulkPay Backend API Reference

**Base URL:** `http://localhost:5000/api`  
**Content-Type:** `application/json` (unless specified as `multipart/form-data`)  
**Authentication:** `Authorization: Bearer <jwt_token>` on protected routes

---

## Standard Response & Error Format

### Success Response
```json
{
  "success": true,
  "message": "Clear readable message",
  "data": {}
}

```

### Error Response

```json
{
  "status": "error",
  "message": "error message"
}

```

---

## 1. Auth & Organization Setup

### `POST /api/auth/register`

Registers a new business organization + admin account and atomically provisions a zero-balance `NGN` wallet inside a single PostgreSQL transaction.

* **Auth Required:** No
* **Request Body:**

```json
{
  "businessName": "Apex Logistics Ltd",
  "adminName": "Chidi Nwosu",
  "email": "admin@apexlogistics.ng",
  "password": "StrongPassword123!"
}

```

* **Response (`201 Created`):**

```json
{
  "success": true,
  "data": {
    "organization": {
      "id": "592a0a05-2d98-4c24-a3f8-9ab3a201b413",
      "businessName": "Apex Logistics Ltd",
      "adminName": "'Chidi Nwosu",
      "email": "'admin@apexlogistics.ng",
      "phoneNumber": "'+2348012345678",
      "createdA"t: "'2026-11-21T23:16:23.376Z",
      "updatedAt": "'2026-11-21T23:16:23.376Z"
    },
    "wallet": { "balance": "0.00", "currency": "NGN" }
}
}

```

* **Key Error Cases:**
* `400` — Missing or invalid fields (e.g., invalid email or short password)
* `409` — Email already registered



### `POST /api/auth/login`

Authenticates an organization admin and returns the organaization's personal and wallet information.

* **Auth Required:** No
* **Request Body:**

```json
{
  "email": "admin@apexlogistics.ng",
  "password": "StrongPassword123!"
}

```

* **Response (`200 OK`):** Returns:
{
  status: 'success',
  message: 'Organization registered successfully',
  data: {
    organization: {
      id: '69bba9b7-541e-4007-b076-ae2c5979a0cc',
      businessName: 'Apex Logistics Ltd',
      adminName: 'Chidi Nwosu',
      email: 'admin@apexlogistics.ng',
      phoneNumber: '+2348012345678',
      createdAt: '2026-11-23T18:07:19.988Z',
      updatedAt: '2026-11-23T18:07:19.988Z'
    },
    wallet: { balance: '0.00', currency: 'NGN' }
  }
}
* **Key Error Cases:** `400` / `401` on invalid credentials.

---

## 2. Wallet & Funding

### `GET /api/wallet`

Returns the authenticated organization's wallet balance and recent ledger transactions (`wallet_transactions`).

* **Auth Required:** Yes
* **Response (`200 OK`):**

```json
{
  "success": true,
  "data": {
    "wallet": {
      "id": "uuid",
      "currency": "NGN",
      "balance": "2450000.00"
    },
    "transactions": [
      {
        "id": "uuid",
        "type": "deposit",
        "amount": "500000.00",
        "balanceBefore": "1950000.00",
        "balanceAfter": "2450000.00",
        "providerReference": "ps_ref_12345",
        "status": "completed",
        "createdAt": "2026-11-21T10:00:00.000Z"
      }
    ]
  }
}

```

### `POST /api/webhooks/paystack`

Receives Paystack webhook events (`charge.success`, `transfer.success`, `transfer.failed`, `transfer.reversed`). Must verify webhook signature and enforce idempotency via unique references.

* **Auth Required:** Webhook signature header (`x-paystack-signature`)
* **Response (`200 OK`):** `{ "received": true }`
* **Key Notes & Edge Cases:**
* Duplicate `provider_reference` events must not double-credit `wallets.balance`.
* Failed/reversed transfers should update `payout_items` and refund the debited amount if applicable.



---

## 3. Payout Batches (Upload -> Verify -> Authorize -> Status)

### `POST /api/payouts/upload`

Accepts an `.xlsx` or `.csv` payroll file, parses and validates rows, resolves bank account names via Paystack, and creates a `payout_batches` record + `payout_items` rows for preview.

* **Auth Required:** Yes
* **Request Format:** `multipart/form-data` with file field `file`
* **Expected Spreadsheet Columns:** `recipient_name`, `account_number`, `bank_name` (or `bank_code`), `amount`, optional `narration`
* **Response (`201 Created`):**

```json
{
  "success": true,
  "data": {
    "batch": {
      "id": "uuid",
      "reference": "BP-2026-104",
      "status": "draft",
      "totalRows": 25,
      "validRows": 23,
      "flaggedRows": 2,
      "subtotal": "1850000.00",
      "fees": "1250.00",
      "totalRequired": "1851250.00",
      "walletBalance": "2450000.00",
      "hasSufficientBalance": true
    },
    "items": []
  }
}

```

* **Key Error Cases:** `400` on missing file, unsupported extension, or missing required columns.

### `GET /api/payouts/:batchId`

Fetches a single batch and its items for the **Verification & Preview** screen or **Batch Status & Report** screen.

* **Auth Required:** Yes
* **Response (`200 OK`):** Returns updated `batch` summary, wallet balance comparison, and `items` list.

### `PATCH /api/payouts/:batchId/items/:itemId`

Excludes/includes an item or updates an item before authorization, recalculating batch totals and balance sufficiency.

* **Auth Required:** Yes
* **Request Body:** `{ "excluded": true }`
* **Response (`200 OK`):** Returns recalculated `batch` totals and updated `item`.

### `POST /api/payouts/:batchId/authorize`

Verifies the admin's transaction PIN, locks the wallet inside a PostgreSQL transaction, deducts `totalRequired`, records a `payout_debit` ledger entry, and dispatches eligible transfers to Paystack in chunks.

* **Auth Required:** Yes
* **Request Body:**

```json
{
  "transactionPin": "1234"
}

```

* **Response (`200 OK` / `202 Accepted`):**

```json
{
  "success": true,
  "data": {
    "batchId": "uuid",
    "status": "processing",
    "debitedAmount": "1851250.00",
    "remainingWalletBalance": "598750.00"
  }
}

```

* **Key Error Cases:**
* `401` — Invalid transaction PIN
* `409` — Insufficient wallet balance or batch already authorized/processing



### `POST /api/payouts/:batchId/retry-failed`

Re-queues only `failed` items in a batch using fresh unique transfer references.

* **Auth Required:** Yes
* **Response (`200 OK`):** Returns updated batch and retry item count.

```


```