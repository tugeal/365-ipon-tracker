// Connects the database (api.js) to the screen (ui.js).
import * as api from "./api.js";
import { render } from "./ui.js";
import { peso } from "./savings.js";
import { haptic, toast } from "./feedback.js";

const $ = (id) => document.getElementById(id);
const state = { members: [], paid: {}, selected: null, userId: null, pending: null, popped: null, tracker: null };
const handlers = {
  onSelect: (id) => { haptic("tap"); state.selected = id; draw(); },
  onToggle: toggle,
};
const draw = () => render(state, handlers);

function show(view, message = "") {
  for (const id of ["login", "setup", "app"]) $(id).hidden = view !== id;
  $("message").textContent = message;
}

async function load() {
  const [members, payments, tracker] = await Promise.all([api.getMembers(), api.getPayments(), api.getTracker()]);
  if (!members.length) return show("setup");
  state.tracker = tracker;
  state.members = members;
  state.paid = Object.fromEntries(members.map((m) => [m.user_id, new Set()]));
  payments.forEach((p) => state.paid[p.user_id]?.add(p.day));
  if (!members.some((m) => m.user_id === state.selected)) state.selected = state.userId;
  draw();
  show("app");
}

async function toggle(day) {
  if (state.pending !== null) return;
  const mine = state.paid[state.userId];
  const had = mine.has(day);
  haptic("tap");
  state.pending = day;
  draw();
  try {
    await (had ? api.removePayment : api.addPayment)(state.userId, day);
    had ? mine.delete(day) : mine.add(day);
    state.popped = day;
    haptic("success");
    toast(had ? `Removed ${peso(day)}` : `Saved ${peso(day)}. Nice one!`, { undo: () => toggle(day) });
  } catch {
    haptic("error");
    toast("Not saved. Check your connection and try again.", { error: true });
  }
  state.pending = null;
  draw();
  state.popped = null;
  load().catch(() => {});
}

async function start() {
  const session = await api.getSession();
  if (!session) return show("login");
  state.userId = session.user.id;
  await load();
}

const fail = () => show("login", "Could not load. Check your connection or account.");

async function run(task, failText = "That didn't work. Try again.") {
  try {
    await task();
    haptic("success");
  } catch (error) {
    haptic("error");
    // P0001 = a message written in our own database functions.
    toast(error.code === "P0001" ? error.message : failText, { error: true });
  }
}

$("google").addEventListener("click", () => run(api.signIn));

$("setup").addEventListener("submit", (event) => {
  event.preventDefault();
  const { name, code } = Object.fromEntries(new FormData(event.target));
  run(async () => {
    await api.rpc("enter_tracker", { p_name: name, p_code: code.trim() || null });
    await load();
  });
});

const actions = {
  copy: async () => { await navigator.clipboard.writeText(state.tracker.code); toast("Code copied"); },
  newcode: async () => { await api.rpc("new_code"); await load(); toast("Old code no longer works"); },
  leave: async () => {
    if (!confirm("Leave this tracker? Your coins stay with you.")) return;
    await api.rpc("leave_tracker");
    location.reload();
  },
  signout: async () => { await api.signOut(); location.reload(); },
  delete: async () => {
    if (!confirm("Delete your account and all your coins? This cannot be undone.")) return;
    await api.rpc("delete_account");
    await api.signOut().catch(() => {});
    location.reload();
  },
};
document.querySelectorAll("[data-action]").forEach((el) =>
  el.addEventListener("click", () => run(actions[el.dataset.action])));

// Refresh when you come back to the app, so you see your partner's latest coins.
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && !$("app").hidden) load().catch(() => {});
});

start().catch(fail);
