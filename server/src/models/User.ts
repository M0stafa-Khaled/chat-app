import bcrypt from "bcrypt";
import mongoose, { Schema, type Document } from "mongoose";
import { IUser } from "../types";

export interface IUserDoc extends Document, IUser {
  comparePassword(candidatePassword: string): Promise<boolean>;
}

const userSchema = new Schema<IUserDoc>(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true, select: false },
    avatar: { type: String, default: null },
    bio: { type: String, default: "hello, I'm using whatsapp!" },
    token: { type: String, default: null },
    isOnline: { type: Boolean, default: false },
    lastOnline: { type: Date, default: null },
  },
  {
    timestamps: true,
  }
);

userSchema.pre("save", async function () {
  if (!this.isModified("password")) {
    return;
  }

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.comparePassword = async function (
  candidatePassword: string
): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password);
};

export const User = mongoose.model<IUserDoc>("User", userSchema);
