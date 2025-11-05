// src/types/express/index.d.ts or similar
import 'express';

declare global {
  namespace Express {
    interface User {
      id: number;
      google_id?: string;
      name?: string;
      email?: string;
      photo?: string;
    }
  }
}
