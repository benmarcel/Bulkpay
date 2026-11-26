import express from 'express';
import cors from 'cors';
import { Pool } from 'pg';
import cookieParser from 'cookie-parser';
import authRoutes from './Auth/auth.route.js';
import globalErrorHandler from './middleware/errorHandler.js';
import dotenv from 'dotenv';
dotenv.config();
export const app = express();
// middleware
app.use(cors());
app.use(express.json());
app.use(cookieParser());

export const pool = new Pool({
  connectionString: process.env.DB_URI,
});
// Test DB Connection Endpoint
app.get('/api/health', async (req, res) => {
  try {
    const result = await pool.query('SELECT NOW()');
    res.json({ status: 'success', db_time: result.rows[0].now });
  } catch (err) {
    console.error('Database connection error:', err);
    res.status(500).json({ error: 'Database connection failed' });
  }
});

// app routes
app.use('/api/auth', authRoutes);
app.use(globalErrorHandler);