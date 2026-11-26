import { describe, it, expect } from "vitest";
import request from "supertest";
import { app, pool } from "../../src/app.js";

describe("POST /api/auth/register", () => {

  const payload = {
    businessName: "Apex Logistics Ltd",
    adminName: "Chidi Nwosu",
    email: "admin@apexlogistics.ng",
    phoneNumber: "+2348012345678",
    password: "StrongPassword123!",
  };
  beforeAll(async () => {
    await pool.query("DELETE FROM organizations WHERE email = $1", [payload.email]);
  });

  afterAll(async () => {
    await pool.query("DELETE FROM organizations WHERE email = $1", [payload.email]);
    await pool.end(); // Closes the DB pool so Vitest exits cleanly
  });
    it("should register a new organization and return a success message", async () => {
    const response = await request(app).post("/api/auth/register").send(payload);
    if (response.status ==201   ){
      console.error("Failed to register organization", response.body);
    } 
    expect(response.status).toBe(201)
    expect(response.body).toHaveProperty("message", "Organization registered successfully");
    expect(response.body.data.organization).toMatchObject({
        businessName: "Apex Logistics Ltd",
        adminName: "Chidi Nwosu",
        email: "admin@apexlogistics.ng",
        phoneNumber: "+2348012345678",
    });
    expect(response.body.data.organization).not.toHaveProperty("password");
    expect(response.body.data.wallet).toMatchObject({
        balance: "0.00",
        currency: "NGN",
    })
    }); 

    it("it should return a 409 status code if the email is already registered", async () => {
    const payload = {
      businessName: "Apex Logistics Ltd",
      adminName: "Chidi Nwosu",
      email: "admin@apexlogistics.ng",
      phoneNumber: "+2348012345678",
      password: "StrongPassword123!",
    };
    const response = await request(app).post("/api/auth/register").send(payload);
    expect(response.status).toBe(409);
    })
})