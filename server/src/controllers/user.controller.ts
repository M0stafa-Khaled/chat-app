import type { Request, Response } from "express";
import { asyncHandler } from "../middlewares/async-handler";
import { userService } from "../services/user.service";
import { AppError } from "../utils/AppError";
import z from "zod";

const updateProfileSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must be at least 2 characters")
      .optional(),
    bio: z
      .string()
      .trim()
      .max(160, "Bio must be at most 160 characters")
      .optional(),
  });

const toDataUri = (file: Express.Multer.File) => {
  const mime = file.mimetype;
  const base64 = file.buffer.toString("base64");
  return `data:${mime};base64,${base64}`;
};

const searchUsersSchema = z.object({
  q: z.string().trim().min(1, "Search query is required"),
});

class UserController {
  searchUsers = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id;
    const { q } = req.query;
    if (typeof q !== "string" || q.trim() === "") {
      throw new AppError("Search query is required", 400);
    }

    const parsed = searchUsersSchema.safeParse(req.query);

    if (!parsed.success) {
      throw new AppError(
        parsed.error.issues[0]?.message || "Invalid request",
        400,
        parsed.error.issues
      );
    }
    const users = await userService.findUsers(q, userId!);
    res.status(200).json(users);
  });

  updateProfile = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id;

    if (!userId) {
      throw new AppError("Unauthorized", 401);
    }

    const parsed = updateProfileSchema.safeParse(req.body);

    if (!parsed.success) {
      throw new AppError(
        parsed.error.issues[0]?.message || "Invalid request",
        400,
        parsed.error.issues
      );
    }

    const { name, bio } = parsed.data;

    let avatarDataUri: string | undefined;
    if (req.file) {
      avatarDataUri = toDataUri(req.file);
    }

    if (name === undefined && bio === undefined && !avatarDataUri) {
      throw new AppError("At least one field is required", 400);
    }

    const result = await userService.updateUserProfile(userId, {
      name,
      bio,
      avatarDataUri,
    });

    res.status(result.success ? 200 : 400).json(result);
  });
}

export const userController = new UserController();
