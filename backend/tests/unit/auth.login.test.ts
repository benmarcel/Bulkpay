import { describe, it, expect, vi, beforeEach } from "vitest";
import bcrypt from "bcrypt";
import { loginOrganization } from "../../src/Auth/auth.service.js";
import { pool } from "../../src/app.js";
import appError from "../../src/error/index.js";
// Mock bcrypt and the PostgreSQL pool
vi.mock("bcrypt");
vi.mock("../../src/app.js", () => ({
  pool: {
    query: vi.fn(),
  },
}));
describe("loginOrganization", () => {
  const fakeOrgFromDb = {
    id: "org-uuid-1",
    businessName: "Bulkpay Technologies",
    adminName: "Major",
    email: "major@bulkpay.ng",
    phoneNumber: "+2348012345678",
    passwordHash: "$2b$10$hashedpasswordstring",
    createdAt: new Date("2026-01-01T00:00:00Z"),
    updatedAt: new Date("2026-01-01T00:00:00Z"),
    walletId: "wallet-uuid-1",
    balance: "0.00",
    currency: "NGN",
  };
  const sampleCredentials = {
    email: "major@bulkpay.ng",
    password: "StrongPassword123!",
  };
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(bcrypt.compare).mockResolvedValue(true as never);
  });

  it("should login an existing organization and return the organization and wallet details", async () => {
    vi.mocked(pool.query).mockResolvedValue({ rows: [fakeOrgFromDb] } as never);
    const result = await loginOrganization(sampleCredentials);
    expect(pool.query).toHaveBeenCalledTimes(1);
    expect(bcrypt.compare).toHaveBeenCalledWith(
      sampleCredentials.password,
      fakeOrgFromDb.passwordHash,
    );
    expect(result).toEqual({
      organization: {
        id: fakeOrgFromDb.id,
        businessName: fakeOrgFromDb.businessName,
        adminName: fakeOrgFromDb.adminName,
        email: fakeOrgFromDb.email,
        phoneNumber: fakeOrgFromDb.phoneNumber,
        createdAt: fakeOrgFromDb.createdAt,
        updatedAt: fakeOrgFromDb.updatedAt,
      },
      wallet: {
        balance: fakeOrgFromDb.balance,
        currency: fakeOrgFromDb.currency,
      },
    });
  });

  it("should throw an error if the email is invalid", async () => {
    vi.mocked(pool.query).mockResolvedValue({ rows: [] } as never);
    await expect(loginOrganization(sampleCredentials)).rejects.toThrow(
      appError,
    );
    expect(bcrypt.compare).not.toHaveBeenCalled();
  });

  it("should throw an error if the password is invalid", async () => {
    vi.mocked(pool.query).mockResolvedValue({ rows: [fakeOrgFromDb] } as never);
    vi.mocked(bcrypt.compare).mockResolvedValue(false as never);
    await expect(loginOrganization(sampleCredentials)).rejects.toThrow(
      appError,
    );
  });
});
