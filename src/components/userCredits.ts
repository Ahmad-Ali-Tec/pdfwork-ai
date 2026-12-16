import { auth } from "../firebase";

// Set VITE_API_URL in .env.local (dev) or your hosting settings (production).
const API_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? "http://127.0.0.1:8788";

export interface UserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  credits: number;
  nextWeeklyBonusAt: string;
  weeklyBonusAvailable: boolean;
}

export interface CreditTransaction {
  id: string;
  delta: number;
  reason: string;
  balance_after: number;
  created_at: string;
}

export class ApiError extends Error {
  constructor(public status: number, message: string, public data?: any) {
    super(message);
  }
}

async function apiFetch<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
  const user = auth.currentUser;
  if (!user) throw new ApiError(401, "Please log in first.");

  // getIdToken() automatically refreshes an expired token; true forces a refresh on retry.
  const token = await user.getIdToken(!retry);

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: {
        ...(init.headers ?? {}),
        Authorization: `Bearer ${token}`,
        ...(init.body ? { "Content-Type": "application/json" } : {}),
      },
    });
  } catch {
    throw new ApiError(0, "Cannot reach the server. Check your connection.");
  }

  if (res.status === 401 && retry) return apiFetch<T>(path, init, false);

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data?.error ?? "Request failed", data);
  return data as T;
}

/** Creates the profile (500 signup credits, once) on first call, then returns it. */
export async function fetchProfile(): Promise<UserProfile> {
  const data = await apiFetch<{ user: UserProfile }>("/api/me");
  return data.user;
}

export async function claimWeeklyCredits(): Promise<{ credits: number; granted: number }> {
  return apiFetch("/api/credits/weekly", { method: "POST" });
}

/** Call BEFORE running a tool. `reason` must be one of the allowed ids, e.g. "tool:merge". */
export async function deductCredits(amount: number, reason: string): Promise<number> {
  const requestId = crypto.randomUUID();
  const data = await apiFetch<{ credits: number }>("/api/credits/deduct", {
    method: "POST",
    body: JSON.stringify({ amount, reason, requestId }),
  });
  return data.credits;
}

export async function fetchHistory(limit = 20): Promise<CreditTransaction[]> {
  const data = await apiFetch<{ transactions: CreditTransaction[] }>(
    `/api/credits/history?limit=${limit}`
  );
  return data.transactions;
}

// ---- Backward compatibility -------------------------------------------------
// Older files (e.g. Auth.tsx) may still import these names from the previous
// Firestore version of this file. They now use the secure backend instead.
export const FREE_WEEKLY_CREDITS = 500;

/** @deprecated The backend creates the profile automatically. Kept so old imports still compile. */
export async function createUserProfile(
  _uid?: string,
  _email?: string | null,
  _displayName?: string | null
): Promise<void> {
  await fetchProfile();
}
