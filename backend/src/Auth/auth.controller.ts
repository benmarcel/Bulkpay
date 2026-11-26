import type { Response, Request, NextFunction } from "express";
import type { OrgResgisterInput, OrgLoginInput } from "./auth.types.js";
import { registerNewOrganization, loginOrganization } from "./auth.service.js";
import jwt from "jsonwebtoken";
export const registerOrganizationController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const orgData: OrgResgisterInput = req.body;
  try {
    const result = await registerNewOrganization(orgData);
    const token = jwt.sign(
      { id: result.organization.id, email: result.organization.email },
      process.env.JWT_SECRET as string,
      { expiresIn: "1h" },
    );
    res.cookie("token", token, {
      httpOnly: true, // Prevents JavaScript (document.cookie) from reading it
      secure: process.env.NODE_ENV === "production", // Sends only over HTTPS in production
      sameSite: "strict", // Protects against CSRF attacks
      maxAge: 3600000, // 1 hour in milliseconds
    });
    res.status(201).json({
      status: "success",
      message: "Organization registered successfully",
      data: result
    });
  } catch (error) {
    next(error);
  }
};

export const loginOrganizationController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const loginData: OrgLoginInput = req.body;
  try {
    const result = await loginOrganization(loginData);
    const token = jwt.sign(
      { id: result.organization.id, email: result.organization.email },
      process.env.JWT_SECRET as string,
      { expiresIn: "1h" },
    );
    res.cookie("token", token, {
      httpOnly: true, // Prevents JavaScript (document.cookie) from reading it
      secure: process.env.NODE_ENV === "production", // Sends only over HTTPS in production
      sameSite: "strict", // Protects against CSRF attacks
      maxAge: 3600000, // 1 hour in milliseconds
    });
    res.status(200).json({
      status: "success",
      message: "Login successful",
      data: result
    });
  } catch (error) {
    next(error);
  }
};
