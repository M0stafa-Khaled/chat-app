import { Conversation } from "../models/Conversation";
import { Message } from "../models/Message";
import { User } from "../models/User";
import { AppError } from "../utils/AppError";
import { ApiResponse } from "../types";
import { IConversation } from "../types";
import { computeMembersKey } from "../utils/chatHelpers";

class ConversationService {
  async createConversation(
    senderId: string,
    receiverId: string
  ): Promise<ApiResponse<IConversation>> {
    try {
      if (senderId === receiverId) {
        throw new AppError("Cannot create conversation with yourself", 400);
      }

      // Verify both users exist
      const [sender, receiver] = await Promise.all([
        User.findById(senderId),
        User.findById(receiverId),
      ]);

      if (!sender) throw new AppError("Sender user not found", 404);
      if (!receiver) throw new AppError("Receiver user not found", 404);

      // Check if conversation already exists between these two members
      const members = [senderId, receiverId];
      let conversation = await Conversation.findOne({
        members: { $all: members },
      }).populate([{ path: "members", select: "-password -token" }]);

      if (conversation) {
        return {
          success: true,
          message: "Conversation already exists",
          data: conversation.toObject() as IConversation,
        };
      }

      conversation = new Conversation({
        members,
        membersKey: computeMembersKey(members),
      });
      await conversation.save();
      await conversation.populate([
        { path: "members", select: "-password -token" },
      ]);

      return {
        success: true,
        message: "Conversation created successfully",
        data: conversation.toObject() as IConversation,
      };
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        error instanceof Error
          ? error.message
          : "Failed to create conversation",
        500
      );
    }
  }

  async getConversations(
    userId: string
  ): Promise<ApiResponse<IConversation[]>> {
    try {
      const conversations = await Conversation.find({ members: userId })
        .populate([{ path: "members", select: "-password -token" }])
        .sort({ lastMessageAt: -1, createdAt: -1 })
        .lean();

      const conversationsWithUnread = await Promise.all(
        conversations.map(async (conversation) => {
          const unreadCount = await Message.countDocuments({
            conversation: conversation._id,
            seen: false,
            sender: { $ne: userId },
          });

          // compute otherUser for convenience on the frontend
          const members: any[] = (conversation as any).members || [];
          const otherUser = members.find(
            (m) => (m._id ? m._id.toString() : m.toString()) !== userId
          );

          return {
            ...conversation,
            unreadCount,
            otherUser,
          } as IConversation & { otherUser?: any };
        })
      );

      return {
        success: true,
        message: "Conversations retrieved successfully",
        data: conversationsWithUnread,
      };
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        error instanceof Error
          ? error.message
          : "Failed to fetch conversations",
        500
      );
    }
  }

  async getConversationById(
    conversationId: string,
    userId: string
  ): Promise<ApiResponse<IConversation>> {
    try {
      const conversation = await Conversation.findById(conversationId).populate(
        [{ path: "members", select: "-password -token" }]
      );

      if (!conversation) {
        throw new AppError("Conversation not found", 404);
      }

      // Verify user is part of the conversation
      const isPartOfConversation = conversation.members.some(
        (m) => m._id?.toString() === userId || m.toString() === userId
      );

      if (!isPartOfConversation) {
        throw new AppError(
          "Unauthorized: You are not part of this conversation",
          403
        );
      }

      const members: any[] = (conversation as any).members || [];
      const otherUser = members.find(
        (m) => (m._id ? m._id.toString() : m.toString()) !== userId
      );

      return {
        success: true,
        message: "Conversation retrieved successfully",
        data: { ...conversation.toObject(), otherUser } as IConversation & {
          otherUser?: any;
        },
      };
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        error instanceof Error ? error.message : "Failed to fetch conversation",
        500
      );
    }
  }

  async deleteConversation(
    conversationId: string,
    userId: string
  ): Promise<ApiResponse> {
    try {
      const conversation = await Conversation.findById(conversationId);
      if (!conversation) {
        throw new AppError("Conversation not found", 404);
      }

      const isPartOfConversation = (conversation.members as any[]).some(
        (m) => m.toString() === userId
      );

      if (!isPartOfConversation) {
        throw new AppError(
          "Unauthorized: You are not part of this conversation",
          403
        );
      }

      await Message.deleteMany({ conversation: conversationId });

      await Conversation.deleteOne({ _id: conversationId });

      return {
        success: true,
        message: "Conversation and all messages deleted successfully",
      };
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        error instanceof Error
          ? error.message
          : "Failed to delete conversation",
        500
      );
    }
  }
}

export const conversationService = new ConversationService();
