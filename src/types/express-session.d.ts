// src/types/express-session.d.ts
import 'express-session';

declare module 'express-session' {
  interface SessionData {
    scrapeIntent?: {
      url: string;
      // Add any more fields you might store here
    };
  }
}
