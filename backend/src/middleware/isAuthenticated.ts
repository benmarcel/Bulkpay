import jwt from "jsonwebtoken";
import type {Request, Response, NextFunction} from  "express"
import appError from "../error/index.js";

const isAuthenticated = (req: Request, res:Response, next:NextFunction)=>{

    const token = req.cookies?.token || req.headers.authorization?.split(" ")[1];
    if(!token){
        return next(new appError("You are not logged in! Please log in to get access.", 401));
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET as string);
        req.user  = {
            id: (decoded as { id: string }).id,
            email: (decoded as { email: string }).email,
        }; // Attach the decoded user information to the request object
        next();
    } catch (err) {
        return next(new appError("Invalid token. Please log in again.", 401));
    }
}

export default isAuthenticated;