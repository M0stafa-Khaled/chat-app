import cloudinary from "../config/cloudinary";
import { User } from "../models/User";
import { ApiResponse, IUser } from "../types";
import { AppError } from "../utils/AppError";

class UserService {
  async findUsers(q: string, userId: string): Promise<ApiResponse<IUser[]>> {
    const regex = new RegExp(q, "i");
    const users = await User.find({
      _id: { $ne: userId },
      $or: [{ name: regex }, { email: regex }],
    }).select("-password");
    return {
      success: true,
      message: "Users retrieved",
      data: users,
    };
  }

  async updateUserProfile(
    userId: string,
    payload: { name?: string; bio?: string; avatarDataUri?: string }
  ): Promise<ApiResponse<IUser>> {
    try {
      const update: any = {};

      if (payload.name !== undefined) update.name = payload.name;
      if (payload.bio !== undefined) update.bio = payload.bio;

      if (payload.avatarDataUri) {
        // upload to Cloudinary
        const result = await cloudinary.uploader.upload(payload.avatarDataUri, {
          folder: "chat-app/avatars",
          overwrite: true,
          resource_type: "image",
        });

        update.avatar = result.secure_url;
      }

      const updated = await User.findByIdAndUpdate(userId, update, {
        returnDocument: "after",
        projection: { password: 0, token: 0 },
      })
        .select("-password -token")
        .lean();

      if (!updated) throw new AppError("User not found", 404);

      return {
        success: true,
        message: "Profile updated",
        data: updated as IUser,
      };
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError("Failed to update profile", 500);
    }
  }
}

export const userService = new UserService();
