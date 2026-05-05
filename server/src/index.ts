import express, { type Express, type Request, type Response } from "express";
import http from "http";
import cors from "cors";
import dotenv from "dotenv";
import helmet from "helmet";
import { connectDB, disconnectDB, healthCheck } from "./config/db";
import { logger } from "./config/logger";
import authRoutes from "./routes/auth.routes";
import userRoutes from "./routes/user.routes";
import { messageRouter } from "./routes/message.routes";
import { conversationRouter } from "./routes/conversation.routes";
import { User } from "./models/User";
import { errorHandler, notFound } from "./middlewares/error.middleware";
import { Server } from "socket.io";

dotenv.config();

const app: Express = express();
const server = http.createServer(app);
const PORT = Number(process.env.PORT) || 3000;

// Initialize Socket.IO
export const io = new Server(server, {
  cors: {
    origin: process.env.CORS_ORIGIN || "*",
    methods: ["GET", "POST"],
    credentials: true,
  },
});

// Online users tracking
export const onlineUsers = new Map<string, string>(); // userId -> socketId

io.on("connection", (socket) => {
  logger.info(`New client connected: ${socket.id}`);

  const userId = socket.handshake.query.userId as string;
  if (userId) {
    onlineUsers.set(userId, socket.id);
    logger.info(`User ${userId} is online`);
    // Persist online status in DB
    void User.findByIdAndUpdate(userId, { isOnline: true }).catch((err) =>
      logger.error("Failed to set user online status:", err)
    );
  }

  io.emit("onlineUsers", Array.from(onlineUsers.keys()));

  socket.on("disconnect", () => {
    logger.info(`Client disconnected: ${socket.id}`);
    if (userId) {
      onlineUsers.delete(userId);
      logger.info(`User ${userId} is offline`);
      // Persist offline status and lastOnline timestamp
      void User.findByIdAndUpdate(userId, {
        isOnline: false,
        lastOnline: new Date(),
      }).catch((err) =>
        logger.error("Failed to set user offline status:", err)
      );
      io.emit("onlineUsers", Array.from(onlineUsers.keys()));

      // Emit user:offline event so clients update the user's status immediately
      io.emit("user:offline", {
        userId,
        lastOnline: new Date(),
      });
    }
  });
});

/**
 * Middleware setup
 */
app.use(
  cors({
    origin: "*",
    credentials: true,
  })
);

app.use(helmet());
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/messages", messageRouter);
app.use("/api/conversations", conversationRouter);

/**
 * Health check endpoint
 */
app.get("/health", async (_req: Request, res: Response) => {
  const dbHealth = await healthCheck();
  res.status(dbHealth.healthy ? 200 : 503).json({
    status: dbHealth.healthy ? "healthy" : "unhealthy",
    database: dbHealth.message,
  });
});

app.use(notFound);
app.use(errorHandler);

/**
 * Initialize server
 */
const startServer = async (): Promise<void> => {
  try {
    // Connect to MongoDB
    await connectDB();

    // Start Express server
    server.listen(PORT, "0.0.0.0", () => {
      logger.info(`✓ Server is running on port ${PORT}`);
      logger.info(`Environment: ${process.env.NODE_ENV || "development"}`);
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logger.error(`Failed to start server: ${errorMessage}`);
    process.exit(1);
  }
};

/**
 * Graceful shutdown handler
 */
const gracefulShutdown = async (signal: string): Promise<void> => {
  logger.info(`${signal} received, initiating graceful shutdown...`);

  try {
    // Disconnect from database
    await disconnectDB();
    logger.info("✓ Graceful shutdown completed successfully");
    process.exit(0);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logger.error(`Error during shutdown: ${errorMessage}`);
    process.exit(1);
  }
};

// Handle termination signals
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => gracefulShutdown("SIGINT"));

// Handle uncaught exceptions
process.on("uncaughtException", (error: Error) => {
  logger.error("Uncaught Exception:", error);
  gracefulShutdown("UNCAUGHT_EXCEPTION");
});

// Handle unhandled promise rejections
process.on("unhandledRejection", (reason: unknown) => {
  logger.error("Unhandled Rejection:", reason);
  gracefulShutdown("UNHANDLED_REJECTION");
});

// Start the server
startServer();
