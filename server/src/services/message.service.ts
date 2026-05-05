import cloudinary from "../config/cloudinary";
import { Message } from "../models/Message";
import { Conversation } from "../models/Conversation";
import { AppError } from "../utils/AppError";
import {
  ApiResponse,
  IConversation,
  IMessage,
  IMessageListResponse,
} from "../types";
import { io, onlineUsers } from "..";

class MessageService {
  async createMessage(
    senderId: string,
    conversationId: string,
    payload: { text?: string; imageDataUri?: string }
  ): Promise<ApiResponse<IMessage>> {
    try {
      const conversation = await Conversation.findById(conversationId);
      if (!conversation) {
        throw new AppError("Conversation not found", 404);
      }

      // Verify sender is part of the conversation
      const members: any[] = conversation.members || [];
      const isPartOfConversation = members.some(
        (m) => m.toString() === senderId
      );
      if (!isPartOfConversation) {
        throw new AppError(
          "Unauthorized: You are not part of this conversation",
          403
        );
      }

      if (!payload.text && !payload.imageDataUri) {
        throw new AppError("Either text or image must be provided", 400);
      }

      let imageUrl: string | null = null;

      if (payload.imageDataUri) {
        try {
          const result = await cloudinary.uploader.upload(
            payload.imageDataUri,
            {
              folder: "chat-app/messages",
              resource_type: "auto",
            }
          );
          imageUrl = result.secure_url;
        } catch (uploadError) {
          const uploadMessage =
            uploadError instanceof Error
              ? uploadError.message
              : "Unknown Cloudinary upload error";
          throw new AppError(`Failed to upload image: ${uploadMessage}`, 500);
        }
      }

      // determine the other participant (receiver) for notifications and counts
      const otherMember = members.find((m) => m.toString() !== senderId);

      const message = new Message({
        sender: senderId,
        text: payload.text || null,
        image: imageUrl,
        conversation: conversationId,
        seen: false,
      });

      await message.save();

      const senderUserId = message.sender.toString();
      const receiverUserId = otherMember ? otherMember.toString() : null;

      // Update conversation's lastMessage and lastMessageAt
      const updatedConversation =
        await this.updateConversationLastMessage(conversationId);

      await message.populate([{ path: "sender", select: "name avatar" }]);

      const receiverSocketId = receiverUserId
        ? onlineUsers.get(receiverUserId)
        : null;
      const senderSocketId = onlineUsers.get(senderUserId);

      const [receiverUnreadCount, senderUnreadCount] = await Promise.all([
        receiverUserId
          ? Message.countDocuments({
              conversation: conversationId,
              seen: false,
              sender: { $ne: receiverUserId },
            })
          : 0,
        Message.countDocuments({
          conversation: conversationId,
          seen: false,
          sender: { $ne: senderUserId },
        }),
      ]);

      if (receiverSocketId) {
        io.to(receiverSocketId).emit("newMessage", {
          message: message.toObject(),
        });
      }

      // Notify both participants about conversation update if available
      if (updatedConversation) {
        const receiverPayload = {
          conversation: {
            ...updatedConversation,
            unreadCount: receiverUnreadCount,
          },
        };
        const senderPayload = {
          conversation: {
            ...updatedConversation,
            unreadCount: senderUnreadCount,
          },
        };

        if (senderSocketId)
          io.to(senderSocketId).emit("conversation:update", senderPayload);
        if (receiverSocketId)
          io.to(receiverSocketId).emit("conversation:update", receiverPayload);
      }

      return {
        success: true,
        message: "Message created successfully",
        data: message.toObject(),
      };
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        error instanceof Error ? error.message : "Failed to create message",
        500
      );
    }
  }

  async getMessages(
    conversationId: string,
    userId: string,
    limit: number = 50,
    skip: number = 0
  ): Promise<ApiResponse<IMessageListResponse>> {
    try {
      const conversation = await Conversation.findById(conversationId);
      if (!conversation) {
        throw new AppError("Conversation not found", 404);
      }

      const members = conversation.members || [];
      const isPartOfConversation = members.some((m) => m.toString() === userId);
      if (!isPartOfConversation) {
        throw new AppError(
          "Unauthorized: You are not part of this conversation",
          403
        );
      }

      const total = await Message.countDocuments({
        conversation: conversationId,
      });

      const messages = await Message.find({ conversation: conversationId })
        .populate([{ path: "sender", select: "name avatar" }])
        .sort({ createdAt: -1 })
        .limit(limit)
        .skip(skip)
        .lean();

      const orderedMessages = [...messages].reverse();

      const formattedMessages = orderedMessages.map((msg: any) => {
        return {
          ...msg,
          isMe:
            msg.sender && msg.sender._id
              ? msg.sender._id.toString() === userId
              : msg.sender === userId,
        } as IMessage & { isMe: boolean };
      });

      return {
        success: true,
        message: "Messages retrieved successfully",
        data: {
          messages: formattedMessages,
          pagination: {
            total,
            limit,
            skip,
            hasMore: skip + messages.length < total,
            nextSkip: skip + messages.length,
          },
        },
      };
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        error instanceof Error ? error.message : "Failed to fetch messages",
        500
      );
    }
  }

  async markMessageAsRead(
    messageId: string,
    userId: string
  ): Promise<ApiResponse<IMessage>> {
    try {
      const message = await Message.findById(messageId);
      if (!message) {
        throw new AppError("Message not found", 404);
      }
      if (message.sender.toString() === userId) {
        throw new AppError(
          "Unauthorized: You can only mark messages sent to you as read",
          403
        );
      }

      message.seen = true;
      await message.save();

      await message.populate([{ path: "sender", select: "name avatar" }]);

      // Notify sender that message was read
      try {
        const senderSocketId = onlineUsers.get(message.sender._id.toString());
        if (senderSocketId) {
          io.to(senderSocketId).emit("message:read", {
            messageId: message._id,
            conversationId: message.conversation,
            seen: true,
          });
        }
      } catch (err) {
        console.error("Failed to emit message read event:", err);
      }

      return {
        success: true,
        message: "Message marked as read",
        data: message.toObject() as IMessage,
      };
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        error instanceof Error
          ? error.message
          : "Failed to mark message as read",
        500
      );
    }
  }

  async markConversationAsRead(
    conversationId: string,
    userId: string
  ): Promise<ApiResponse<{ markedCount: number }>> {
    try {
      const conversation = await Conversation.findById(conversationId);
      if (!conversation) {
        throw new AppError("Conversation not found", 404);
      }

      const members = conversation.members || [];
      const isPartOfConversation = members.some((m) => m.toString() === userId);
      if (!isPartOfConversation) {
        throw new AppError(
          "Unauthorized: You are not part of this conversation",
          403
        );
      }

      const updateResult = await Message.updateMany(
        {
          conversation: conversationId,
          seen: false,
          sender: { $ne: userId } as any,
        },
        { $set: { seen: true } }
      ).exec();

      try {
        const conversationSocketId = onlineUsers.get(userId);
        if (conversationSocketId) {
          io.to(conversationSocketId).emit("conversation:update", {
            conversation: {
              _id: conversationId,
              unreadCount: 0,
            },
          });
        }
      } catch (socketError) {
        console.error("Failed to emit conversation update:", socketError);
      }

      return {
        success: true,
        message: "Conversation marked as read",
        data: { markedCount: updateResult.modifiedCount },
      };
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        error instanceof Error
          ? error.message
          : "Failed to mark conversation as read",
        500
      );
    }
  }

  async deleteMessage(
    messageId: string,
    userId: string
  ): Promise<ApiResponse<{ messageId: string; conversationId: string }>> {
    try {
      const message = await Message.findById(messageId);
      if (!message) {
        throw new AppError("Message not found", 404);
      }

      // Verify user is the sender
      if (message.sender.toString() !== userId) {
        throw new AppError(
          "Unauthorized: You can only delete your own messages",
          403
        );
      }

      const conversationId = message.conversation.toString();

      const conversation = await Conversation.findById(conversationId).lean();
      if (!conversation) {
        throw new AppError("Conversation not found", 404);
      }

      const members = (conversation.members || []).map((member: any) =>
        member.toString()
      );

      if (message.image) {
        try {
          const publicId = message.image.split("/").pop()?.split(".")[0];
          if (publicId) {
            await cloudinary.uploader.destroy(`chat-app/messages/${publicId}`);
          }
        } catch (cloudinaryError) {
          console.error(
            "Failed to delete image from Cloudinary:",
            cloudinaryError
          );
        }
      }

      await Message.deleteOne({ _id: messageId });

      const updatedConversation =
        await this.updateConversationLastMessage(conversationId);

      const unreadCounts = await Promise.all(
        members.map(async (memberId) => {
          const unreadCount = await Message.countDocuments({
            conversation: conversationId,
            seen: false,
            sender: { $ne: memberId },
          });

          return { memberId, unreadCount };
        })
      );

      members.forEach((memberId) => {
        const socketId = onlineUsers.get(memberId);
        if (!socketId) return;

        io.to(socketId).emit("message:deleted", {
          messageId,
          conversationId,
        });

        if (updatedConversation) {
          const memberUnread = unreadCounts.find(
            (item) => item.memberId === memberId
          );

          io.to(socketId).emit("conversation:update", {
            conversation: {
              ...updatedConversation,
              unreadCount: memberUnread?.unreadCount ?? 0,
            },
          });
        }
      });

      return {
        success: true,
        message: "Message deleted successfully",
        data: {
          messageId,
          conversationId,
        },
      };
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(
        error instanceof Error ? error.message : "Failed to delete message",
        500
      );
    }
  }

  private async updateConversationLastMessage(
    conversationId: string
  ): Promise<IConversation | null> {
    try {
      const latestMessage = await Message.findOne({
        conversation: conversationId,
      })
        .sort({ createdAt: -1 })
        .lean();

      const lastMessageText = latestMessage
        ? latestMessage.text || (latestMessage.image ? "[Image]" : "")
        : null;

      const lastMessageAt = latestMessage ? latestMessage.createdAt : null;

      const updated = await Conversation.findByIdAndUpdate(
        conversationId,
        {
          lastMessage: lastMessageText,
          lastMessageAt,
        },
        { returnDocument: "after" }
      )
        .populate([{ path: "members", select: "name avatar isOnline" }])
        .lean();

      return (updated as IConversation) || null;
    } catch (error) {
      console.error("Failed to update conversation lastMessage:", error);
      return null;
    }
  }
}

export const messageService = new MessageService();
