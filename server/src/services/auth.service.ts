import jwt from "jsonwebtoken";
import { IUserDoc, User } from "../models/User";
import { ApiResponse, ICreateUser, ILoginUser, IUser } from "../types";
import { AppError } from "../utils/AppError";

class AuthService {
  private readonly jwtSecret = process.env.JWT_SECRET || "dev-secret";
  private readonly jwtExpiresIn = process.env.JWT_EXPIRES_IN || "7d";

  private createToken(userId: string): string {
    return jwt.sign({ userId }, this.jwtSecret, {
      expiresIn: this.jwtExpiresIn as jwt.SignOptions["expiresIn"],
    } as jwt.SignOptions);
  }

  async signup({
    email,
    password,
    name,
  }: ICreateUser): Promise<
    ApiResponse<{ user: Omit<IUser, "password">; token: string }>
  > {
    try {
      const existingUser = await User.findOne({ email });

      if (existingUser) {
        throw new AppError("Email is already registered", 409);
      }

      const user = await User.create({
        name,
        email,
        password,
        isOnline: true,
        lastOnline: new Date(),
      });

      const token = this.createToken(user._id.toString());

      await User.findByIdAndUpdate(user._id, { token });

      return {
        success: true,
        message: "User created successfully",
        data: {
          user: user.toObject(),
          token,
        },
      };
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }

      const message =
        error &&
        typeof error === "object" &&
        "code" in error &&
        (error as { code?: number }).code === 11000
          ? "Email is already registered"
          : "Failed to create account";

      throw new AppError(
        message,
        message === "Email is already registered" ? 409 : 500
      );
    }
  }

  async login({
    email,
    password,
  }: ILoginUser): Promise<
    ApiResponse<{ user: Omit<IUser, "password">; token: string }>
  > {
    try {
      const user = await User.findOne({ email }).select("+password");

      if (!user) {
        throw new AppError("Invalid email or password", 401);
      }

      const isPasswordValid = await user.comparePassword(password);

      if (!isPasswordValid) {
        throw new AppError("Invalid email or password", 401);
      }

      const updatedUser = await User.findByIdAndUpdate(
        user._id,
        {
          isOnline: true,
          lastOnline: new Date(),
        },
        { returnDocument: "after" }
      ).select("-password -token");

      const token = this.createToken(user._id.toString());

      await User.findByIdAndUpdate(user._id, { token });

      return {
        success: true,
        message: "Login successful",
        data: {
          user: (updatedUser || user).toObject(),
          token,
        },
      };
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }

      throw new AppError("Failed to login", 500);
    }
  }

  async logout(userId: string): Promise<ApiResponse<null>> {
    try {
      await User.findByIdAndUpdate(userId, {
        isOnline: false,
        lastOnline: new Date(),
        token: null,
      });

      return {
        success: true,
        message: "Logout successful",
        data: null,
      };
    } catch (error) {
      throw new AppError("Failed to logout", 500);
    }
  }

  async checkAuth(
    userId: string
  ): Promise<ApiResponse<{ user: Omit<IUser, "password">; auth: boolean }>> {
    try {
      const user = await User.findById(userId).select("-password -token");

      if (!user) {
        throw new AppError("Unauthorized", 401);
      }

      return {
        success: true,
        message: "Authenticated",
        data: {
          user: user.toObject(),
          auth: true,
        },
      };
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError("Failed to verify authentication", 500);
    }
  }
}

export const authService = new AuthService();
