// All database and login calls live here.
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm";
import { SUPABASE_URL, SUPABASE_KEY, YEAR } from "./config.js";

const db = createClient(SUPABASE_URL, SUPABASE_KEY);

function unwrap({ data, error }) {
  if (error) throw error;
  return data;
}

export const getSession = async () => unwrap(await db.auth.getSession()).session;
export const signIn = async (email, password) =>
  unwrap(await db.auth.signInWithPassword({ email, password }));
export const signOut = async () => unwrap(await db.auth.signOut());

export const getMembers = async () =>
  unwrap(await db.from("members").select("user_id, display_name, color").order("display_name"));
export const getPayments = async () =>
  unwrap(await db.from("payments").select("user_id, day").eq("year", YEAR));
export const addPayment = async (userId, day) =>
  unwrap(await db.from("payments").insert({ user_id: userId, year: YEAR, day }));
export const removePayment = async (userId, day) =>
  unwrap(await db.from("payments").delete().match({ user_id: userId, year: YEAR, day }));
