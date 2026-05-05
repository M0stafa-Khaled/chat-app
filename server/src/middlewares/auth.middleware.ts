import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import { User } from "../models/User";
import { AppError } from "../utils/AppError";

type AuthTokenPayload = JwtPayload & {
  userId?: string;
};

const jwtSecret = process.env.JWT_SECRET || "dev-secret";

const extractBearerToken = (req: Request): string | null => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }

  return authHeader.split(" ")[1] || null;
};

export const authenticate = async (
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const token = extractBearerToken(req);

    if (!token) {
      throw new AppError("Unauthorized", 401);
    }

    const decoded = jwt.verify(token, jwtSecret) as AuthTokenPayload;
    const userId = decoded.userId;

    if (!userId) {
      throw new AppError("Unauthorized", 401);
    }

    const user = await User.findById(userId).select("-password");

    if (!user || user.token !== token) {
      throw new AppError("Unauthorized", 401);
    }

    req.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      avatar: user.avatar ?? null,
      bio: user.bio ?? null,
      isOnline: user.isOnline ?? false,
      lastOnline: user.lastOnline ?? null,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };

    next();
  } catch (error) {
    if (
      error instanceof jwt.JsonWebTokenError ||
      error instanceof jwt.TokenExpiredError
    ) {
      next(new AppError("Invalid or expired session token", 401));
      return;
    }

    next(error);
  }
};
