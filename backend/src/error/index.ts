export default class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;

  constructor(message: string, statusCode: number, isOperational = true) {
    super(message);

    this.statusCode = statusCode;
    this.isOperational = isOperational;

    // Restores the prototype chain (needed when extending built-in Error in TypeScript)
    Object.setPrototypeOf(this, new.target.prototype);

    // Captures a clean stack trace excluding the constructor call itself
    Error.captureStackTrace(this, this.constructor);
  }
}