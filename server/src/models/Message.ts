import mongoose, { Document, Schema } from "mongoose";
import { IMessage } from "../types";

export interface IMessageDoc extends Document, IMessage {}

const messageSchema = new Schema<IMessageDoc>(
  {
    sender: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    text: {
      type: String,
      default: null,
    },
    image: {
      type: String,
      default: null,
    },
    seen: {
      type: Boolean,
      default: false,
    },
    conversation: {
      type: Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
    },
  },
  { timestamps: true }
);

export const Message = mongoose.model<IMessageDoc>("Message", messageSchema);
