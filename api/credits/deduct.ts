
import type { IncomingMessage, ServerResponse } from "node:http";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "../_lib/firebaseAdmin.js";
import { verifyUser } from "../_lib/auth.js";

type ApiRequest = IncomingMessage & {
  method?: string;
  body?: unknown;
};

type ApiResponse = ServerResponse<IncomingMessage> & {
  status(code: number): ApiResponse;
  json(data: unknown): void;
};

const ALLOWED_TOOLS = new Set([
  "merge",
  "split",
  "rotate",
  "delete-pages",
  "extract-pages",
  "organize-pages",
  "pdf-to-jpg",
  "jpg-to-pdf",
  "watermark",
  "page-numbers",
  "compress",
  "sign",
  "ocr",
  "protect",
  "pdf-to-word",
  "word-to-pdf",
]);

export default async function handler(
  req: ApiRequest,
  res: ApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed." });
  }

  const decoded = await verifyUser(req, res);
  if (!decoded) return;

  const body =
    req.body && typeof req.body === "object"
      ? (req.body as Record<string, unknown>)
      : {};

  const amount = body.amount;
  const reason = body.reason;
  const requestId = body.requestId;

  if (
    typeof amount !== "number" ||
    !Number.isSafeInteger(amount) ||
    amount <= 0 ||
    amount > 10000
  ) {
    return res.status(400).json({ error: "Invalid credit amount." });
  }

  if (
    typeof reason !== "string" ||
    !ALLOWED_TOOLS.has(reason.replace(/^tool:/, ""))
  ) {
    return res.status(400).json({ error: "Invalid tool reason." });
  }

  if (
    typeof requestId !== "string" ||
    !/^[a-zA-Z0-9_-]{1,100}$/.test(requestId)
  ) {
    return res.status(400).json({ error: "Invalid request ID." });
  }

  try {
    const userRef = adminDb.collection("users").doc(decoded.uid);
    const requestRef = userRef.collection("creditRequests").doc(requestId);

    const result = await adminDb.runTransaction(async (transaction) => {
      const requestSnapshot = await transaction.get(requestRef);

      if (requestSnapshot.exists) {
        const previous = requestSnapshot.data()!;
        return {
          credits: previous.balance_after,
          deducted: previous.amount,
          duplicate: true,
        };
      }

      const userSnapshot = await transaction.get(userRef);

      if (!userSnapshot.exists) {
        throw new Error("PROFILE_NOT_FOUND");
      }

      const data = userSnapshot.data()!;
      const currentCredits =
        typeof data.credits === "number" &&
        Number.isFinite(data.credits)
          ? data.credits
          : 0;

      if (currentCredits < amount) {
        throw new Error("INSUFFICIENT_CREDITS");
      }

      const newCredits = currentCredits - amount;
      const transactionRef = userRef
        .collection("creditTransactions")
        .doc();

      transaction.update(userRef, {
        credits: newCredits,
        updatedAt: FieldValue.serverTimestamp(),
      });

      transaction.set(transactionRef, {
        delta: -amount,
        reason,
        balance_after: newCredits,
        created_at: FieldValue.serverTimestamp(),
      });

      transaction.set(requestRef, {
        amount,
        reason,
        balance_after: newCredits,
        created_at: FieldValue.serverTimestamp(),
      });

      return {
        credits: newCredits,
        deducted: amount,
        duplicate: false,
      };
    });

    return res.status(200).json(result);
  } catch (error) {
    if (error instanceof Error && error.message === "PROFILE_NOT_FOUND") {
      return res.status(404).json({
        error: "User profile not found. Please refresh your account.",
      });
    }

    if (error instanceof Error && error.message === "INSUFFICIENT_CREDITS") {
      return res.status(402).json({
        error: "You do not have enough credits.",
      });
    }

    console.error("Credit deduction failed:", error);
    return res.status(500).json({
      error: "Unable to deduct credits.",
    });
  }
}
