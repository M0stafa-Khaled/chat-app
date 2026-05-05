import { Router } from "express";
import { messageController } from "../controllers/message.controller";
import { authenticate } from "../middlewares/auth.middleware";
import { upload } from "../middlewares/upload.middleware";

const messageRouter = Router();

// All message routes require authentication
messageRouter.use(authenticate);

/**
 * POST /api/messages/send
 * Create a new message
 * Body: { conversationId, text?, image? (file) }
 */
messageRouter.post(
  "/send",
  upload.single("image"),
  messageController.createMessage
);

/**
 * GET /api/messages?conversationId=X&limit=50&skip=0
 * Get messages for a conversation (paginated)
 */
messageRouter.get("/", messageController.getMessages);

/**
 * PATCH /api/messages/:id/read
 * Mark a message as read
 */
messageRouter.patch("/:id/read", messageController.markAsRead);

/**
 * PATCH /api/messages/conversation/:conversationId/read
 * Mark all unread messages in a conversation as read
 */
messageRouter.patch(
  "/conversation/:conversationId/read",
  messageController.markConversationAsRead
);

/**
 * DELETE /api/messages/:id
 * Delete a message
 */
messageRouter.delete("/:id", messageController.deleteMessage);

export { messageRouter };
