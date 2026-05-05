import { Types } from "mongoose";

export interface ApiResponse<T = null> {
  success: boolean;
  message: string;
  data?: T;
}

export interface IUser {
  _id: Types.ObjectId;
  name: string;
  email: string;
  password: string;
  avatar?: string | null;
  bio?: string | null;
  isOnline?: boolean;
  lastOnline?: Date | null;
  token: string | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface ICreateUser {
  name: string;
  email: string;
  password: string;
}

export interface ILoginUser {
  email: string;
  password: string;
}

export interface IMessage {
  _id: Types.ObjectId;
  sender: Types.ObjectId;
  text?: string | null;
  image?: string | null;
  seen: boolean;
  conversation: Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IMessagePagination {
  total: number;
  limit: number;
  skip: number;
  hasMore: boolean;
  nextSkip: number;
}

export interface IMessageListResponse {
  messages: IMessage[];
  pagination: IMessagePagination;
}

export interface IConversation {
  _id: Types.ObjectId;
  members: Types.ObjectId[];
  membersKey: string;
  lastMessage?: string | null;
  lastMessageAt?: Date | null;
  unreadCount?: number;
  createdAt?: Date;
  updatedAt?: Date;
  unreadCount?: number;
  otherUser?: IUser | null;
}
