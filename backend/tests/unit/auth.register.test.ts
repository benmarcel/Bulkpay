import { describe, it, expect, vi, beforeEach } from "vitest";
import bcrypt from "bcrypt";
import { registerNewOrganization } from "../../src/Auth/auth.service.js"; 
import { pool } from "../../src/app.js"; 
import  appError  from "../../src/error/index.js"; 

// Mock bcrypt and the PostgreSQL pool
vi.mock("bcrypt");
vi.mock("../../src/app.js", () => ({
  pool: {
    connect: vi.fn(),
  },
}));

describe("registerNewOrganization", () => {
  // Fake database client returned by pool.connect()
  const mockClient = {
    query: vi.fn(),
    release: vi.fn(),
  };

  const sampleInput = {
    businessName: "Bulkpay Technologies",
    adminName: "Major",
    email: "major@bulkpay.ng",
    phoneNumber: "08012345678",
    password: "StrongPassword123!",
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(pool.connect).mockResolvedValue(mockClient as any);
    vi.mocked(bcrypt.hash).mockResolvedValue("hashed_password_123" as never);
  });

  it("should register a new organization, create an NGN wallet, and commit the transaction", async () => {
    const fakeCreatedOrg = {
      id: "org-uuid-1",
      businessName: sampleInput.businessName,
      adminName: sampleInput.adminName,
      email: sampleInput.email,
      phoneNumber: sampleInput.phoneNumber,
      createdAt: new Date("2026-01-01T00:00:00Z"),
      updatedAt: new Date("2026-01-01T00:00:00Z"),
    };

    const fakeCreatedWallet = {
      balance: "0.00",
      currency: "NGN",
    };

    // Queue responses for all 5 queries in exact execution order
    mockClient.query
      .mockResolvedValueOnce({}) // BEGIN
      .mockResolvedValueOnce({ rows: [] }) // SELECT existing org (none found)
      .mockResolvedValueOnce({ rows: [fakeCreatedOrg] }) // INSERT organizations
      .mockResolvedValueOnce({ rows: [fakeCreatedWallet] }) // INSERT wallets
      .mockResolvedValueOnce({}); // COMMIT

    const result = await registerNewOrganization(sampleInput);

    // Verify password hashing
    expect(bcrypt.hash).toHaveBeenCalledWith(sampleInput.password, 10);

    // Verify transaction start & commit
    expect(mockClient.query).toHaveBeenNthCalledWith(1, "BEGIN");
    expect(mockClient.query).toHaveBeenNthCalledWith(5, "COMMIT");

    // Verify parameters passed to INSERT queries
    expect(mockClient.query).toHaveBeenNthCalledWith(
      3,
      expect.stringContaining("INSERT INTO organizations"),
      [
        sampleInput.businessName,
        sampleInput.adminName,
        sampleInput.email,
        sampleInput.phoneNumber,
        "hashed_password_123",
      ]
    );
    expect(mockClient.query).toHaveBeenNthCalledWith(
      4,
      expect.stringContaining("INSERT INTO wallets"),
      [fakeCreatedOrg.id, 0.0, "NGN"]
    );

    // Verify DB client is always released back to pool
    expect(mockClient.release).toHaveBeenCalledTimes(1);

    // Verify final return payload
    expect(result).toEqual({
      organization: fakeCreatedOrg,
      wallet: fakeCreatedWallet,
    });
  });

  it("should throw a 409 appError and rollback if email already exists", async () => {
    mockClient.query
      .mockResolvedValueOnce({}) // BEGIN
      .mockResolvedValueOnce({ rows: [{ id: "existing-org-id" }] }) // SELECT existing org (found!)
      .mockResolvedValueOnce({}); // ROLLBACK

    await expect(registerNewOrganization(sampleInput)).rejects.toThrow(appError);

    // Verify rollback happened and commit did not
    expect(mockClient.query).toHaveBeenCalledWith("ROLLBACK");
    expect(mockClient.query).not.toHaveBeenCalledWith("COMMIT");
    expect(mockClient.release).toHaveBeenCalledTimes(1);
  });

  it("should rollback transaction and release client if inserting organization fails", async () => {
    const dbError = new Error("Database insert failed");

    mockClient.query
      .mockResolvedValueOnce({}) // BEGIN
      .mockResolvedValueOnce({ rows: [] }) // SELECT existing org
      .mockRejectedValueOnce(dbError) // INSERT organizations fails
      .mockResolvedValueOnce({}); // ROLLBACK

    await expect(registerNewOrganization(sampleInput)).rejects.toThrow(
      "Database insert failed"
    );

    expect(mockClient.query).toHaveBeenCalledWith("ROLLBACK");
    expect(mockClient.query).not.toHaveBeenCalledWith("COMMIT");
    expect(mockClient.release).toHaveBeenCalledTimes(1);
  });

  it("should rollback transaction and release client if creating wallet fails", async () => {
    const fakeCreatedOrg = { id: "org-uuid-1" };
    const walletError = new Error("Wallet creation failed");

    mockClient.query
      .mockResolvedValueOnce({}) // BEGIN
      .mockResolvedValueOnce({ rows: [] }) // SELECT existing org
      .mockResolvedValueOnce({ rows: [fakeCreatedOrg] }) // INSERT organizations
      .mockRejectedValueOnce(walletError) // INSERT wallets fails
      .mockResolvedValueOnce({}); // ROLLBACK

    await expect(registerNewOrganization(sampleInput)).rejects.toThrow(
      "Wallet creation failed"
    );

    expect(mockClient.query).toHaveBeenCalledWith("ROLLBACK");
    expect(mockClient.query).not.toHaveBeenCalledWith("COMMIT");
    expect(mockClient.release).toHaveBeenCalledTimes(1);
  });
});
