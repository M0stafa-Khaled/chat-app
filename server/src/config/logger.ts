/**
 * Logger utility for consistent logging across the application
 */

enum LogLevel {
  ERROR = "ERROR",
  WARN = "WARN",
  INFO = "INFO",
  DEBUG = "DEBUG",
}

interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  data?: unknown;
}

class Logger {
  private isDevelopment = process.env.NODE_ENV !== "production";

  private formatLog(
    level: LogLevel,
    message: string,
    data?: unknown
  ): LogEntry {
    return {
      timestamp: new Date().toISOString(),
      level,
      message,
      data,
    };
  }

  private output(logEntry: LogEntry): void {
    const { timestamp, level, message, data } = logEntry;
    const prefix = `[${timestamp}] [${level}]`;

    if (this.isDevelopment) {
      // Colorized output for development
      const colors: { [key in LogLevel]: string } = {
        ERROR: "\x1b[31m", // Red
        WARN: "\x1b[33m", // Yellow
        INFO: "\x1b[36m", // Cyan
        DEBUG: "\x1b[35m", // Magenta
      };
      const reset = "\x1b[0m";
      const coloredPrefix = `${colors[level]}${prefix}${reset}`;

      if (data) {
        console.log(coloredPrefix, message, data);
      } else {
        console.log(coloredPrefix, message);
      }
    } else {
      // JSON output for production
      const logObject = {
        timestamp,
        level,
        message,
        ...(data !== undefined ? { data } : {}),
      };
      console.log(JSON.stringify(logObject));
    }
  }

  error(message: string, data?: unknown): void {
    this.output(this.formatLog(LogLevel.ERROR, message, data));
  }

  warn(message: string, data?: unknown): void {
    this.output(this.formatLog(LogLevel.WARN, message, data));
  }

  info(message: string, data?: unknown): void {
    this.output(this.formatLog(LogLevel.INFO, message, data));
  }

  debug(message: string, data?: unknown): void {
    if (this.isDevelopment) {
      this.output(this.formatLog(LogLevel.DEBUG, message, data));
    }
  }
}

export const logger = new Logger();
