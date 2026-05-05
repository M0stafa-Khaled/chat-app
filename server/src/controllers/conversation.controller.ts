import { Request, Response } from "express";
import { z } from "zod";
import { asyncHandler } from "../middlewares/async-handler";
import { conversationService } from "../services/conversation.service";
import { AppError } from "../utils/AppError";

// Validation schemas
const createConversationSchema = z.object({
  receiverId: z.string().min(1, "Receiver ID is required"),
});

class ConversationController {
  /**
   * Create a new conversation
   * POST /api/conversations
   */
  createConversation = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id;
    if (!userId) throw new AppError("Unauthorized", 401);

    // Parse and validate body
    const parsed = createConversationSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError("Validation failed", 400, parsed.error.issues);
    }

    const result = await conversationService.createConversation(
      userId,
      parsed.data.receiverId
    );

    res.status(result.success ? 201 : 400).json(result);
  });

  /**
   * Get all conversations for the user (paginated)
   * GET /api/conversations?limit=50&skip=0
   */
  getConversations = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id;
    if (!userId) throw new AppError("Unauthorized", 401);

    // Parse and validate query parameters
    if (!req.query) {
      req.query = {
        limit: "50",
        skip: "0",
      };
    }

    const result = await conversationService.getConversations(userId);

    res.status(result.success ? 200 : 400).json(result);
  });

  /**
   * Get a single conversation by ID
   * GET /api/conversations/:id
   */
  getConversationById = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id;
    if (!userId) throw new AppError("Unauthorized", 401);

    const { id } = req.params;
    if (!id) throw new AppError("Conversation ID is required", 400);

    const result = await conversationService.getConversationById(
      id as string,
      userId
    );

    res.status(result.success ? 200 : 400).json(result);
  });

  /**
   * Delete a conversation and all its messages
   * DELETE /api/conversations/:id
   */
  deleteConversation = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id;
    if (!userId) throw new AppError("Unauthorized", 401);

    const { id } = req.params;
    if (!id) throw new AppError("Conversation ID is required", 400);

    const result = await conversationService.deleteConversation(
      id as string,
      userId
    );

    res.status(result.success ? 200 : 400).json(result);
  });
}

export const conversationController = new ConversationController();
