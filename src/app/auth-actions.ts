"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { supabaseConfigured } from "@/lib/env";
import { getServerSupabase } from "@/lib/supabase/server";
import { DEMO_COOKIE, userIdFromEmail } from "@/lib/auth";

// Sign in. In demo mode this just records the email in a cookie. With Supabase
// configured it performs a real password sign-in.
export async function signIn(formData: FormData): Promise<void> {
  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "");
  if (!email) redirect("/login?error=Email%20is%20required");

  if (supabaseConfigured()) {
    const supabase = getServerSupabase();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) redirect(`/login?error=${encodeURIComponent(error.message)}`);
  } else {
    cookies().set(
      DEMO_COOKIE,
      JSON.stringify({ id: userIdFromEmail(email), email }),
      { httpOnly: true, path: "/", maxAge: 60 * 60 * 24 * 30, sameSite: "lax" }
    );
  }
  redirect("/dashboard");
}

// Sign up. Demo mode is identical to sign-in (no password store).
export async function signUp(formData: FormData): Promise<void> {
  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "");
  if (!email) redirect("/signup?error=Email%20is%20required");

  if (supabaseConfigured()) {
    const supabase = getServerSupabase();
    const { error } = await supabase.auth.signUp({ email, password });
    if (error) redirect(`/signup?error=${encodeURIComponent(error.message)}`);
  } else {
    cookies().set(
      DEMO_COOKIE,
      JSON.stringify({ id: userIdFromEmail(email), email }),
      { httpOnly: true, path: "/", maxAge: 60 * 60 * 24 * 30, sameSite: "lax" }
    );
  }
  redirect("/dashboard");
}

export async function signOut(): Promise<void> {
  if (supabaseConfigured()) {
    try {
      await getServerSupabase().auth.signOut();
    } catch {
      // ignore
    }
  }
  cookies().delete(DEMO_COOKIE);
  redirect("/login");
}
