import { cookies } from "next/headers";
import { createHash } from "crypto";
import type { AuthUser } from "@/lib/types";
import { supabaseConfigured } from "@/lib/env";
import { getServerSupabase } from "@/lib/supabase/server";

export const DEMO_COOKIE = "fb_user";

// Stable, deterministic id from an email (demo mode has no real user table).
export function userIdFromEmail(email: string): string {
  return "demo_" + createHash("sha256").update(email.toLowerCase()).digest("hex").slice(0, 24);
}

// The current signed-in user, or null. Works in both auth modes.
export async function getUser(): Promise<AuthUser | null> {
  if (supabaseConfigured()) {
    try {
      const supabase = getServerSupabase();
      const { data } = await supabase.auth.getUser();
      if (data.user) {
        return { id: data.user.id, email: data.user.email ?? "" };
      }
    } catch {
      // fall through
    }
    return null;
  }

  // Demo mode: read the cookie.
  const raw = cookies().get(DEMO_COOKIE)?.value;
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as AuthUser;
    if (parsed?.email) return parsed;
  } catch {
    // ignore malformed cookie
  }
  return null;
}
