import type { Store } from "./types";
import { LocalStore } from "./local";
import { SupabaseStore } from "./supabase";
import { supabaseConfigured } from "@/lib/env";

export type { Store } from "./types";

let store: Store | null = null;

// Picks the Supabase store when configured, otherwise the local demo store.
export function getStore(): Store {
  if (store) return store;
  store = supabaseConfigured() ? new SupabaseStore() : new LocalStore();
  return store;
}
