import type { Request, Response, NextFunction } from "express";
import appError  from "../error/index.js"; 

 const globalErrorHandler = (
  err: Error | appError,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  // Log the error during development/testing so you can debug 500s easily
  console.error("Global Error:", err);

  // Check if it is your custom operational error (e.g., 409 Conflict, 400 Bad Request)
  if (err instanceof appError) {
    return res.status(err.statusCode).json({
      status: "error",
      message: err.message,
    });
  }

  // Fallback for unexpected programming or database errors (500)
  return res.status(500).json({
    status: "error",
    message: process.env.NODE_ENV === "production" 
      ? "Internal Server Error" 
      : err.message, // Exposes actual error message in dev/test for easier debugging
  });
};
export default globalErrorHandler;