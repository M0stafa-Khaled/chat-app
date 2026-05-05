import type { Request, Response } from "express";
import { z } from "zod";
import { authService } from "../services/auth.service";
import { asyncHandler } from "../middlewares/async-handler";
import { AppError } from "../utils/AppError";

const signupSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .default(""),
  email: z.string().trim().email("Enter a valid email address").default(""),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters")
    .default(""),
});

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").default(""),
  password: z.string().min(1, "Password is required").default(""),
});

class AuthController {
  signup = asyncHandler(async (req: Request, res: Response) => {
    const parsed = signupSchema.safeParse(req.body);

    if (!parsed.success) {
      throw new AppError(
        parsed.error.issues[0]?.message || "Invalid request",
        400,
        parsed.error.issues
      );
    }

    const result = await authService.signup(parsed.data);
    res.status(result.success ? 201 : 400).json(result);
  });

  login = asyncHandler(async (req: Request, res: Response) => {
    const parsed = loginSchema.safeParse(req.body);

    if (!parsed.success) {
      throw new AppError(
        parsed.error.issues[0]?.message || "Invalid request",
        400,
        parsed.error.issues
      );
    }

    const result = await authService.login(parsed.data);
    res.status(result.success ? 200 : 400).json(result);
  });

  logout = asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.logout(req.user?.id!);
    res.status(result.success ? 200 : 400).json(result);
  });

  checkAuth = asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) {
      throw new AppError("Unauthorized", 401);
    }

    const result = await authService.checkAuth(req.user.id);
    res.status(result.success ? 200 : 400).json(result);
  });
}

export const authController = new AuthController();
