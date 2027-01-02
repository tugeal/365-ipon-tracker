// All database and login calls live here.
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm";
import { SUPABASE_URL, SUPABASE_KEY, YEAR } from "./config.js";

const db = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { flowType: "pkce" } });

function unwrap({ data, error }) {
  if (error) throw error;
  return data;
}

export const getSession = async () => unwrap(await db.auth.getSession()).session;
export const signIn = async () =>
  unwrap(await db.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin } }));
export const rpc = async (name, args) => unwrap(await db.rpc(name, args));
export const getTracker = async () =>
  unwrap(await db.from("trackers").select("code, owner").maybeSingle());
export const signOut = async () => unwrap(await db.auth.signOut());

export const getMembers = async () =>
  unwrap(await db.from("members").select("user_id, display_name, color").order("joined_at"));

// Supabase returns at most 1000 rows per request, so read in pages.
export async function getPayments() {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const page = unwrap(await db.from("payments").select("user_id, day, paid_at").eq("year", YEAR)
      .order("user_id").order("day").range(from, from + 999));
    rows.push(...page);
    if (page.length < 1000) return rows;
  }
}
export const addPayment = async (userId, day) =>
  unwrap(await db.from("payments").insert({ user_id: userId, year: YEAR, day }));
export const removePayment = async (userId, day) =>
  unwrap(await db.from("payments").delete().match({ user_id: userId, year: YEAR, day }));
export async function getHistory(from, size, userId) {
  let query = db.from("history").select("user_id, day, action, at").eq("year", YEAR);
  if (userId) query = query.eq("user_id", userId);
  return unwrap(await query.order("id", { ascending: false }).range(from, from + size - 1));
}
