import type { IncomingMessage, ServerResponse } from "node:http";
import { adminAuth } from "./firebaseAdmin.js";

type ApiRequest = IncomingMessage & {
  body?: unknown;
};

type ApiResponse = ServerResponse<IncomingMessage> & {
  status(code: number): ApiResponse;
  json(data: unknown): void;
};

export async function verifyUser(
  req: ApiRequest,
  res: ApiResponse
) {
  const authorization = req.headers.authorization;

  if (!authorization?.startsWith("Bearer ")) {
    res.status(401).json({ error: "Please log in first." });
    return null;
  }

  const token = authorization.slice(7);

  try {
    return await adminAuth.verifyIdToken(token);
  } catch {
    res.status(401).json({
      error: "Your login session is invalid. Please log in again."
    });
    return null;
  }
}

