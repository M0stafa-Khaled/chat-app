import { Router } from "express";
import { conversationController } from "../controllers/conversation.controller";
import { authenticate } from "../middlewares/auth.middleware";

const conversationRouter = Router();

// All conversation routes require authentication
conversationRouter.use(authenticate);

/**
 * POST /api/conversations
 * Create a new conversation
 * Body: { receiverId }
 */
conversationRouter.post("/", conversationController.createConversation);

/**
 * GET /api/conversations?limit=50&skip=0
 * Get all conversations for the user (paginated)
 */
conversationRouter.get("/", conversationController.getConversations);

/**
 * GET /api/conversations/:id
 * Get a single conversation by ID
 */
conversationRouter.get("/:id", conversationController.getConversationById);

/**
 * DELETE /api/conversations/:id
 * Delete a conversation and all its messages
 */
conversationRouter.delete("/:id", conversationController.deleteConversation);

export { conversationRouter };
