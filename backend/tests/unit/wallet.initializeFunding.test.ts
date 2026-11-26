import { describe, it, expect, vi, beforeEach } from "vitest";
import { initializeFunding } from "../../src/wallet/funding/funding.service.js";

describe("initializeFunding", () => {
  const sampleFuningData = {
    email: "test@example.com",
    amount: 1000,
    reference: "ref_123456",
    metadata: { organizationId: "org-uuid-1", walletId: "wallet-uuid-1" },
  };

  it("should initialize funding successfully and return the expected response", async () => {
    const mockPaystackResponse = {
      status: true,
      message: "Authorization URL created",
      data: {
        authorization_url: "https://checkout.paystack.com/access_code_123",
        access_code: "access_code_123",
        reference: "ref_123456",
      },
    };
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue({
      ok: true,
      json: async () => mockPaystackResponse,
    } as Response);

    global.fetch = fetchMock;

    const result = await initializeFunding(sampleFuningData);

    expect(result).toMatchObject({
      authorization_url: "https://checkout.paystack.com/access_code_123",
      access_code: "access_code_123",
      reference: "ref_123456",
    });
  });

  it("should throw an error if the funding data is missing required fields", async () => {
    const incompleteFundingData = {
      email: "test@example.com",
      amount: 1000,
      reference: "",
      metadata: { organizationId: "org-uuid-1", walletId: "wallet-uuid-1" },
    };

    await expect(initializeFunding(incompleteFundingData)).rejects.toThrow(
      "Missing required funding data: email, amount, or reference.",
    );
  });

  it("should throw an error if the amount is less than or equal to zero", async () => {
    const fundingDataWithInvalidAmount = {
      email: "test@example.com",
      amount: 0,
      reference: "ref_123456",
      metadata: { organizationId: "org-uuid-1", walletId: "wallet-uuid-1" },
    };
    await expect(initializeFunding(fundingDataWithInvalidAmount)).rejects.toThrow(
      "Amount must be greater than zero.",
    );
  })
});
