
import type { IncomingMessage, ServerResponse } from "node:http";
import { adminDb } from "../_lib/firebaseAdmin.js";
import { verifyUser } from "../_lib/auth.js";

type ApiRequest = IncomingMessage & {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
};

type ApiResponse = ServerResponse<IncomingMessage> & {
  status(code: number): ApiResponse;
  json(data: unknown): void;
};

function toIso(value: unknown): string | null {
  if (
    value &&
    typeof value === "object" &&
    "toDate" in value &&
    typeof value.toDate === "function"
  ) {
    return value.toDate().toISOString();
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (typeof value === "string") {
    return value;
  }

  return null;
}

export default async function handler(
  req: ApiRequest,
  res: ApiResponse
) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed." });
  }

  const decoded = await verifyUser(req, res);
  if (!decoded) return;

  try {
    const rawLimit = req.query?.limit;
    const limitValue = Array.isArray(rawLimit) ? rawLimit[0] : rawLimit;
    const parsedLimit = Number.parseInt(limitValue ?? "20", 10);

    const limit =
      Number.isFinite(parsedLimit)
        ? Math.min(Math.max(parsedLimit, 1), 100)
        : 20;

    const snapshot = await adminDb
      .collection("users")
      .doc(decoded.uid)
      .collection("creditTransactions")
      .orderBy("created_at", "desc")
      .limit(limit)
      .get();

    const transactions = snapshot.docs.map((document) => {
      const data = document.data();

      return {
        id: document.id,
        delta: typeof data.delta === "number" ? data.delta : 0,
        reason: typeof data.reason === "string" ? data.reason : "unknown",
        balance_after:
          typeof data.balance_after === "number"
            ? data.balance_after
            : 0,
        created_at: toIso(data.created_at),
      };
    });

    return res.status(200).json({ transactions });
  } catch (error) {
    console.error("Credit history request failed:", error);

    return res.status(500).json({
      error: "Unable to load credit history.",
    });
  }
}
