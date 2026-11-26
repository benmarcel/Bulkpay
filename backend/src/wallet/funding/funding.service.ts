import type { FundingInput, InitializePaystackResponse } from "./funding.types.js";
import appError from "../../error/index.js";
import {pool} from "../../app.js";
export const getOrgWalletId = async (orgId: string): Promise<string> => {
    const query = "SELECT id FROM wallets WHERE organization_id = $1";
    const { rows } = await pool.query(query, [orgId]);
    if (rows.length === 0) {
        throw new appError("Organization wallet not found.", 404);
    }
    return rows[0].id;
};
export const initializeFunding = async (fundingData: FundingInput): Promise<InitializePaystackResponse["data"]> => {
const { email, amount, reference, metadata } = fundingData;

const paymentSecretKey = process.env.PAYMENT_GATEWAY_API_KEY as string;
if (!paymentSecretKey) {
    throw new appError("Payment gateway API key is not set in environment variables.", 500);
}
if (!email || amount === undefined || amount === null || !reference) {
    throw new appError("Missing required funding data: email, amount, or reference.", 400);
}
if (amount <= 0) {
    throw new appError("Amount must be greater than zero.", 400);}

const amountInKobo = Math.round(amount * 100);

const paystackResponse = await fetch("https://api.paystack.co/transaction/initialize", {
    method: "POST",
    headers:{
        Authorization: `Bearer ${paymentSecretKey}`,
        "Content-Type": "application/json",
    },
    body: JSON.stringify({
        email,
        amount: amountInKobo,
        reference,
        metadata,
    })
})

const responseData= (await paystackResponse.json()) as InitializePaystackResponse;
if (!paystackResponse.ok || !responseData.status) {
    throw new appError("Failed to initialize funding.", 500);
}

return responseData.data;

}

