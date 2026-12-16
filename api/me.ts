import type { IncomingMessage, ServerResponse } from "node:http";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "./_lib/firebaseAdmin.js";
import { verifyUser } from "./_lib/auth.js";

type ApiRequest = IncomingMessage & {
  method?: string;
  body?: unknown;
};

type ApiResponse = ServerResponse<IncomingMessage> & {
  status(code: number): ApiResponse;
  json(data: unknown): void;
};

function toIso(value: unknown): string | null {
  if (typeof value === "string") return value;

  if (
    value &&
    typeof value === "object" &&
    "toDate" in value &&
    typeof value.toDate === "function"
  ) {
    return value.toDate().toISOString();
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
    const userRef = adminDb.collection("users").doc(decoded.uid);

    const user = await adminDb.runTransaction(async (transaction) => {
      const snapshot = await transaction.get(userRef);
      const now = new Date();

      if (!snapshot.exists) {
        const nextWeeklyBonusAt = new Date(
          now.getTime() + 7 * 24 * 60 * 60 * 1000
        ).toISOString();

        const newUser = {
          uid: decoded.uid,
          email: decoded.email ?? null,
          displayName: decoded.name ?? null,
          credits: 500,
          nextWeeklyBonusAt,
          weeklyBonusAvailable: false,
          createdAt: FieldValue.serverTimestamp(),
          updatedAt: FieldValue.serverTimestamp(),
        };

        transaction.set(userRef, newUser);

        return {
          uid: newUser.uid,
          email: newUser.email,
          displayName: newUser.displayName,
          credits: newUser.credits,
          nextWeeklyBonusAt: newUser.nextWeeklyBonusAt,
          weeklyBonusAvailable: newUser.weeklyBonusAvailable,
        };
      }

      const data = snapshot.data()!;
      const nextWeeklyBonusAt =
        toIso(data.nextWeeklyBonusAt) ??
        new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();

      const credits =
        typeof data.credits === "number" && Number.isFinite(data.credits)
          ? data.credits
          : 0;

      return {
        uid: decoded.uid,
        email: data.email ?? decoded.email ?? null,
        displayName: data.displayName ?? decoded.name ?? null,
        credits,
        nextWeeklyBonusAt,
        weeklyBonusAvailable:
          data.weeklyBonusAvailable === true ||
          Date.parse(nextWeeklyBonusAt) <= now.getTime(),
      };
    });

    return res.status(200).json({ user });
  } catch (error) {
    console.error("GET /api/me failed:", error);
    return res.status(500).json({
      error: "Unable to load your account profile.",
    });
  }
}
