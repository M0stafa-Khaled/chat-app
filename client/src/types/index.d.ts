export interface ApiResponse<T = null> {
  success: boolean;
  message: string;
  data?: T;
}

export interface IUser {
  _id: string;
  name: string;
  email: string;
  avatar?: string | null;
  bio?: string | null;
  isOnline?: boolean;
  lastOnline?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface ICheckAuthRes {
  auth: boolean;
  user: IUser;
}

export interface ILoginRes {
  token: string;
  user: IUser;
}

export interface IConversation {
  _id: string;
  members: IUser[];
  lastMessage: string | null;
  lastMessageAt: string | null;
  createdAt?: string;
  updatedAt?: string;
  unreadCount?: number;
  otherUser?: IUser | null;
}

export interface IChatUser extends IUser {
  conversationId?: string;
}

export interface IMessage {
  _id: string;
  sender: IUser;
  text: string | null;
  image: string | null;
  seen: boolean;
  conversation: string;
  createdAt: string | null;
  updatedAt: string;
  isMe: boolean;
}
