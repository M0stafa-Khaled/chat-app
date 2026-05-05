import mongoose, { Document, Schema, Types } from "mongoose";
import { IConversation } from "../types";

export interface IConversationDoc extends Document, IConversation {}

const conversationSchema = new Schema<IConversationDoc>(
  {
    members: [
      {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
    ],
    // deterministic key to prevent duplicate conversations between same pair
    membersKey: {
      type: String,
      default: "",
      index: true,
      unique: true,
    },
    lastMessage: {
      type: String,
      default: null,
    },
    lastMessageAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

// Ensure members length and deterministic key
conversationSchema.pre("save", function () {
  const doc = this as IConversationDoc & { members?: Types.ObjectId[] };
  if (!doc.members || doc.members.length !== 2) {
    throw new Error("Conversation must have exactly 2 members");
  }

  // sort members by hex string to make membersKey deterministic
  const sorted = doc.members.map(String).sort();
  doc.members = sorted as unknown as Types.ObjectId[];
  doc.membersKey = `${sorted[0]}_${sorted[1]}`;
});

conversationSchema.index({ members: 1 });

export const Conversation = mongoose.model<IConversationDoc>(
  "Conversation",
  conversationSchema
);
