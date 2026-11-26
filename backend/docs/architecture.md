# Bulkpays architecture
Bulkpay helps business pay workers at once to there different accounts.
## The flow 
user uploads a csv or xlsx containing workers bank details and amount to be paid, the server parses this into a json then each details is verified through the payment gateway, then sends the parsed data to the frontend so user verifies all account details and reconcile failed or unverified details, then the confimed details is sent back to the server then payments starts.

## Database schemas
-- 1. Organizations (Includes the single Admin login & authorization PIN)
CREATE TABLE organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_name VARCHAR(255) NOT NULL,
    admin_name VARCHAR(150) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    transaction_pin_hash TEXT, -- Set before authorizing payouts
    phone_number VARCHAR(30),
    kyc_status VARCHAR(30) DEFAULT 'unverified' NOT NULL, -- unverified, pending, verified
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Wallets (One NGN wallet per organization)
CREATE TABLE wallets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID UNIQUE NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    currency VARCHAR(3) DEFAULT 'NGN' NOT NULL,
    balance NUMERIC(14, 2) DEFAULT 0.00 NOT NULL CHECK (balance >= 0),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Wallet Transactions / Ledger (Deposits, payout debits, refunds, fees)
CREATE TABLE wallet_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    wallet_id UUID NOT NULL REFERENCES wallets(id) ON DELETE CASCADE,
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    type VARCHAR(30) NOT NULL, -- deposit, payout_debit, payout_refund, fee
    amount NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
    balance_before NUMERIC(14, 2) NOT NULL,
    balance_after NUMERIC(14, 2) NOT NULL,
    provider_reference VARCHAR(150) UNIQUE, -- Prevents duplicate webhook credits
    status VARCHAR(30) DEFAULT 'completed' NOT NULL, -- pending, completed, failed
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_wallet_tx_org_created ON wallet_transactions(organization_id, created_at DESC);
