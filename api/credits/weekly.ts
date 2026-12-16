import type { IncomingMessage, ServerResponse } from "node:http";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "../_lib/firebaseAdmin.js";
import { verifyUser } from "../_lib/auth.js";

type ApiRequest = IncomingMessage & {
  method?: string;
};

type ApiResponse = ServerResponse<IncomingMessage> & {
  status(code: number): ApiResponse;
  json(data: unknown): void;
};

const WEEKLY_CREDITS = 500;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export default async function handler(
  req: ApiRequest,
  res: ApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed." });
  }

  const decoded = await verifyUser(req, res);
  if (!decoded) return;

  try {
    const userRef = adminDb.collection("users").doc(decoded.uid);

    const result = await adminDb.runTransaction(async (transaction) => {
      const snapshot = await transaction.get(userRef);

      if (!snapshot.exists) {
        throw new Error("PROFILE_NOT_FOUND");
      }

      const data = snapshot.data()!;
      const now = Date.now();
      const nextBonus = data.nextWeeklyBonusAt;

      const nextBonusMs =
        typeof nextBonus === "string"
          ? Date.parse(nextBonus)
          : nextBonus?.toDate?.().getTime?.() ?? NaN;

      if (!Number.isFinite(nextBonusMs) || nextBonusMs > now) {
        return {
          credits: Number(data.credits) || 0,
          granted: 0,
        };
      }

      const currentCredits =
        typeof data.credits === "number" && Number.isFinite(data.credits)
          ? data.credits
          : 0;

      const newCredits = currentCredits + WEEKLY_CREDITS;
      const nextWeeklyBonusAt = new Date(now + WEEK_MS).toISOString();

      transaction.update(userRef, {
        credits: newCredits,
        nextWeeklyBonusAt,
        weeklyBonusAvailable: false,
        updatedAt: FieldValue.serverTimestamp(),
      });

      const transactionRef = userRef.collection("creditTransactions").doc();

      transaction.set(transactionRef, {
        delta: WEEKLY_CREDITS,
        reason: "weekly_bonus",
        balance_after: newCredits,
        created_at: FieldValue.serverTimestamp(),
      });

      return {
        credits: newCredits,
        granted: WEEKLY_CREDITS,
      };
    });

    return res.status(200).json(result);
  } catch (error) {
    if (error instanceof Error && error.message === "PROFILE_NOT_FOUND") {
      return res.status(404).json({
        error: "User profile not found. Please refresh your account.",
      });
    }

    console.error("Weekly credits claim failed:", error);
    return res.status(500).json({
      error: "Unable to claim weekly credits.",
    });
  }
}
