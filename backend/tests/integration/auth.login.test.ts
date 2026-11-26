import { describe, it, expect } from "vitest";
import request from "supertest";
import { app, pool } from "../../src/app.js";

describe("POST/api/auth/login", ()=>{
    const testOrg = {
        businessName: "Apex Logistics Ltd",
        adminName: "Chidi Nwosu",
        email: "chidi@apexlogistics.com",
        phoneNumber: "+2348012345678",
        password: "StrongPassword123!",
    };

    beforeAll(async ()=>{
        await pool.query("DELETE FROM organizations WHERE email = $1", [testOrg.email]);
        const testRes = await request(app).post("/api/auth/register").send(testOrg);
        expect(testRes.status).toBe(201);    
    })
    afterAll(async ()=>{
        await pool.query("DELETE FROM organizations WHERE email = $1", [testOrg.email]);
        await pool.end();
    })

    it("should login an existing organization and return the organization and wallet details", async ()=>{
        const loginPayload = {
            email: "chidi@apexlogistics.com",
            password: "StrongPassword123!"
        };
        const loginRes = await request(app).post("/api/auth/login").send(loginPayload);
        expect(loginRes.status).toBe(200);
        expect(loginRes.body).toHaveProperty("message", "Login successful");
        expect(loginRes.body.data).toMatchObject({
            organization: {
                id: expect.any(String),
                businessName: "Apex Logistics Ltd",
                adminName: "Chidi Nwosu",
                email: "chidi@apexlogistics.com",
                phoneNumber: "+2348012345678",
            },
            wallet: {
                balance: "0.00",
                currency: "NGN",
            }});
    });

    it("should return a 401 status code for invalid email", async ()=>{
        const loginPayload = {
            email: "wrong@example.com",
            password: "StrongPassword123!"
        };
        const loginRes = await request(app).post("/api/auth/login").send(loginPayload);
        expect(loginRes.status).toBe(401);
    });

    it("should return a 401 status code for invalid password", async ()=>{
        const loginPayload = {
            email: "chidi@apexlogistics.com",
            password: "WrongPassword123!"
        };
        const loginRes = await request(app).post("/api/auth/login").send(loginPayload);
        expect(loginRes.status).toBe(401);
    });
});