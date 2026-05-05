import { Request, Response } from "express";
import { z } from "zod";
import { asyncHandler } from "../middlewares/async-handler";
import { messageService } from "../services/message.service";
import { AppError } from "../utils/AppError";

// Validation schemas
const createMessageSchema = z.object({
  conversationId: z.string().min(1, "Conversation ID is required"),
  text: z.string().optional(),
});

const getMessagesSchema = z.object({
  conversationId: z.string().min(1, "Conversation ID is required"),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  skip: z.coerce.number().int().min(0).default(0),
});

// Helper to convert multer file to data URI
const toDataUri = (file: Express.Multer.File): string => {
  const mime = file.mimetype;
  const base64 = file.buffer.toString("base64");
  return `data:${mime};base64,${base64}`;
};

class MessageController {
  /**
   * Create a new message
   * POST /api/messages/send
   */
  createMessage = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id;
    if (!userId) throw new AppError("Unauthorized", 401);

    // Parse and validate body

    const parsed = createMessageSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError("Validation failed", 400, parsed.error.issues);
    }

    let imageDataUri: string | undefined;
    if (req.file) {
      imageDataUri = toDataUri(req.file);
    }

    const result = await messageService.createMessage(
      userId,
      parsed.data.conversationId,
      {
        text: parsed.data.text,
        imageDataUri,
      }
    );

    res.status(result.success ? 201 : 400).json(result);
  });

  /**
   * Get messages for a conversation (paginated)
   * GET /api/messages?conversationId=X&limit=50&skip=0
   */
  getMessages = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id;
    if (!userId) throw new AppError("Unauthorized", 401);

    // Parse and validate query parameters
    const parsed = getMessagesSchema.safeParse(req.query);
    if (!parsed.success) {
      throw new AppError("Validation failed", 400, parsed.error.issues);
    }

    const result = await messageService.getMessages(
      parsed.data.conversationId,
      userId,
      parsed.data.limit,
      parsed.data.skip
    );

    res.status(result.success ? 200 : 400).json(result);
  });

  /**
   * Mark a message as read
   * PATCH /api/messages/:id/read
   */
  markAsRead = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id;
    if (!userId) throw new AppError("Unauthorized", 401);

    const { id } = req.params;
    if (!id) throw new AppError("Message ID is required", 400);

    const result = await messageService.markMessageAsRead(id as string, userId);

    res.status(result.success ? 200 : 400).json(result);
  });

  /**
   * Mark all messages in a conversation as read
   * PATCH /api/messages/conversation/:conversationId/read
   */
  markConversationAsRead = asyncHandler(
    async (req: Request, res: Response) => {
      const userId = req.user?.id;
      if (!userId) throw new AppError("Unauthorized", 401);

      const { conversationId } = req.params;
      if (!conversationId)
        throw new AppError("Conversation ID is required", 400);

      const result = await messageService.markConversationAsRead(
        conversationId as string,
        userId
      );

      res.status(result.success ? 200 : 400).json(result);
    }
  );

  /**
   * Delete a message
   * DELETE /api/messages/:id
   */
  deleteMessage = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id;
    if (!userId) throw new AppError("Unauthorized", 401);

    const { id } = req.params;
    if (!id) throw new AppError("Message ID is required", 400);

    const result = await messageService.deleteMessage(id as string, userId);

    res.status(result.success ? 200 : 400).json(result);
  });
}

export const messageController = new MessageController();
