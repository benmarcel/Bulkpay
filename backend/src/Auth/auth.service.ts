import { pool } from '../app.js';
import bcrypt from "bcrypt";
import appError from "../error/index.js";
import type {OrgResgisterInput, OrgLoginInput} from "./auth.types.js";
export const registerNewOrganization = async (orgData: OrgResgisterInput) => {
    const { businessName, adminName, email, phoneNumber, password } = orgData;
    const passwordHash = await bcrypt.hash(password, 10);
    // Get a client from the connection pool
    const client = await pool.connect();
    
    try {
        // Start a transaction
        await client.query("BEGIN");

    const orgExistingQuery = `
        SELECT id FROM organizations WHERE email = $1
    `;
    const existingOrgResult = await client.query(orgExistingQuery, [email]);
    if (existingOrgResult.rows.length > 0) {
        throw new appError("Organization with this email already exists", 409);
    }

        const insertOrgQuery = `
            INSERT INTO organizations (business_name, admin_name, email, phone_number, password_hash)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING id, business_name AS "businessName", admin_name AS "adminName", email, phone_number AS "phoneNumber", created_at AS "createdAt", updated_at AS "updatedAt"
        `;
        const orgResult = await client.query(insertOrgQuery, [businessName, adminName, email, phoneNumber, passwordHash]);
        const newOrg = orgResult.rows[0];

        const walletInsertQuery = `
            INSERT INTO wallets (organization_id, balance, currency)
            VALUES ($1, $2, $3)
            RETURNING balance, currency
        `;
        const walletResult = await client.query(walletInsertQuery, [newOrg.id, 0.00, 'NGN']);
        const newWallet = walletResult.rows[0];
        
        await client.query("COMMIT");
        
        return {
            
            organization: newOrg,
            wallet: newWallet
        };
    } catch (error) {
        // Rollback the transaction in case of an error
        await client.query("ROLLBACK");
        throw error;
    } finally {
        // Release the client back to the pool
         client.release();
    }
}

export const loginOrganization = async (loginData: OrgLoginInput) => {
    const { email, password } = loginData;
    try {
    const loginQuery = `
    SELECT 
      o.id,
      o.business_name AS "businessName",
      o.admin_name AS "adminName",
      o.email,
      o.phone_number AS "phoneNumber",
      o.password_hash AS "passwordHash",
      w.id AS "walletId",
      w.balance,
      w.currency
    FROM organizations o
    LEFT JOIN wallets w ON w.organization_id = o.id
    WHERE o.email = $1
    LIMIT 1;
  `;
    const orgResult = await pool.query(loginQuery, [email]);
    if (orgResult.rows.length === 0) {
        throw new appError("Invalid email", 401);
    }

    const org = orgResult.rows[0];
    const isPasswordValid = await bcrypt.compare(password, org.passwordHash);
    if (!isPasswordValid) {
        throw new appError("Invalid password", 401);
    }

    return {
        organization: {
            id: org.id,
            businessName: org.businessName,
            adminName: org.adminName,
            email: org.email,
            phoneNumber: org.phoneNumber,
            createdAt: org.createdAt,
            updatedAt: org.updatedAt},
        wallet: {
            balance: org.balance,
            currency: org.currency
        }

    }
    } catch (error) {
        throw error;
    }
    
    }