import type { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/AppError";
import { logger } from "../config/logger";

type FieldError = {
  field: string;
  message: string;
};

const formatFieldErrors = (errors: unknown): FieldError[] | undefined => {
  if (!Array.isArray(errors)) {
    return undefined;
  }

  const normalized = errors
    .map((item) => {
      if (!item || typeof item !== "object") {
        return null;
      }

      const message =
        "message" in item && typeof item.message === "string"
          ? item.message
          : undefined;

      const field =
        "path" in item && Array.isArray(item.path)
          ? item.path.map(String).join(".")
          : undefined;

      if (!message || !field) {
        return null;
      }

      return { field, message };
    })
    .filter((entry): entry is FieldError => entry !== null);

  return normalized.length > 0 ? normalized : undefined;
};

export const notFound = (req: Request, _res: Response, next: NextFunction) => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
};

export const errorHandler = (
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
) => {
  const isAppError = error instanceof AppError;
  const statusCode = isAppError ? error.statusCode : 500;
  const message =
    error instanceof Error ? error.message : "Something went wrong";

  logger.error(message, error);

  const fieldErrors = isAppError ? formatFieldErrors(error.errors) : undefined;

  res.status(statusCode).json({
    success: false,
    message,
    errors: fieldErrors ?? (isAppError ? error.errors : (error as object)),
  });
};
