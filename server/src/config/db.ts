import dotenv from "dotenv";
import mongoose from "mongoose";
import { logger } from "./logger";

dotenv.config();

/**
 * MongoDB Connection Configuration and Pool Management
 * Handles connection lifecycle, error handling, and graceful shutdown
 */

interface MongoDBConfig {
  uri: string;
  maxPoolSize: number;
  minPoolSize: number;
  serverSelectionTimeoutMS: number;
  socketTimeoutMS: number;
  maxRetries: number;
}

const mongoConfig: MongoDBConfig = {
  uri: process.env.MONGODB_URI || "mongodb://localhost:27017/chat-app",
  maxPoolSize: parseInt(process.env.MONGODB_POOL_SIZE || "10"),
  minPoolSize: parseInt(process.env.MONGODB_MIN_POOL_SIZE || "2"),
  serverSelectionTimeoutMS: parseInt(
    process.env.MONGODB_SERVER_SELECTION_TIMEOUT || "5000"
  ),
  socketTimeoutMS: parseInt(process.env.MONGODB_SOCKET_TIMEOUT || "45000"),
  maxRetries: parseInt(process.env.MONGODB_MAX_RETRIES || "5"),
};

let retryCount = 0;

/**
 * Connect to MongoDB with connection pooling and retry logic
 */
export const connectDB = async (): Promise<void> => {
  try {
    // Check if already connected
    if (mongoose.connection.readyState === 1) {
      logger.info("MongoDB already connected");
      return;
    }

    logger.info("Attempting to connect to MongoDB...");

    await mongoose.connect(mongoConfig.uri, {
      maxPoolSize: mongoConfig.maxPoolSize,
      minPoolSize: mongoConfig.minPoolSize,
      serverSelectionTimeoutMS: mongoConfig.serverSelectionTimeoutMS,
      socketTimeoutMS: mongoConfig.socketTimeoutMS,
      retryWrites: true,
      writeConcern: { w: "majority" },
      connectTimeoutMS: 10000,
      family: 4, // Use IPv4
    });

    retryCount = 0;
    logger.info(`✓ MongoDB connected successfully to ${mongoConfig.uri}`);
    logger.info(
      `Connection pool size: ${mongoConfig.minPoolSize}-${mongoConfig.maxPoolSize}`
    );

    // Setup connection event listeners
    setupConnectionListeners();
  } catch (error) {
    retryCount++;
    const errorMessage = error instanceof Error ? error.message : String(error);
    logger.error(
      `MongoDB connection failed (Attempt ${retryCount}): ${errorMessage}`
    );

    if (retryCount < mongoConfig.maxRetries) {
      const delayMs = Math.min(1000 * Math.pow(2, retryCount - 1), 30000); // Exponential backoff
      logger.info(`Retrying in ${delayMs}ms...`);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
      return connectDB();
    } else {
      logger.error(
        `Failed to connect to MongoDB after ${mongoConfig.maxRetries} attempts`
      );
      throw new Error("Database connection failed");
    }
  }
};

/**
 * Setup MongoDB connection event listeners
 */
const setupConnectionListeners = (): void => {
  mongoose.connection.on("connected", () => {
    logger.info("MongoDB connected event fired");
  });

  mongoose.connection.on("disconnected", () => {
    logger.warn("MongoDB disconnected");
  });

  mongoose.connection.on("reconnected", () => {
    logger.info("MongoDB reconnected");
  });

  mongoose.connection.on("error", (err: Error) => {
    logger.error(`MongoDB connection error: ${err.message}`);
  });

  mongoose.connection.on("fullsetup", () => {
    logger.info("MongoDB replica set fully connected");
  });
};

/**
 * Gracefully disconnect from MongoDB
 */
export const disconnectDB = async (): Promise<void> => {
  try {
    if (mongoose.connection.readyState !== 1) {
      logger.warn("Database is not connected");
      return;
    }

    // Close all connections and wait for operations to complete
    await mongoose.connection.close();
    logger.info("✓ MongoDB disconnected successfully");
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logger.error(`Error disconnecting from MongoDB: ${errorMessage}`);
    throw error;
  }
};

/**
 * Health check for database connection
 */
export const healthCheck = async (): Promise<{
  healthy: boolean;
  message: string;
}> => {
  try {
    // Execute a simple ping command
    const result = await mongoose.connection.db?.admin().ping();

    if (result) {
      return {
        healthy: true,
        message: "Database is healthy",
      };
    }

    return {
      healthy: false,
      message: "Database ping failed",
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    return {
      healthy: false,
      message: `Health check failed: ${errorMessage}`,
    };
  }
};

export default {
  connectDB,
  disconnectDB,
  healthCheck,
  mongoConfig,
};
