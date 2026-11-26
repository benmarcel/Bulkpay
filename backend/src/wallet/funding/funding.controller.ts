import type { Request, Response, NextFunction } from "express";
import appError from "../../error/index.js";
import { initializeFunding, getOrgWalletId } from "./funding.service.js";
import type { FundingInput } from "./funding.types.js";
export const initializeFundingController = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
    const orgId = req.user?.id;
    const walletId = await getOrgWalletId(orgId as string);
  const fundingData: FundingInput = {
    amount: req.body.amount,
    email: req.user?.email!,
    reference: `${orgId}-${Date.now()}`, // Unique reference for the transaction
    metadata:{
        walletId: walletId,
        orgId: orgId,
    }
  };


  try {
    const result = await initializeFunding(fundingData, );
    res.status(201).json({
      status: "success",
      message: "Funding initialized successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
