declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        name: string;
        email: string;
        avatar?: string | null;
        bio?: string | null;
        isOnline?: boolean;
        lastOnline?: Date | null;
        createdAt?: Date;
        updatedAt?: Date;
      };
    }
  }
}

export {};
