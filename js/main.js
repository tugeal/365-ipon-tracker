// Connects the database (api.js) to the screen (ui.js).
import * as api from "./api.js";
import { render } from "./ui.js";
import { peso, manilaDate } from "./savings.js";
import { haptic, toast, ask } from "./feedback.js";

const $ = (id) => document.getElementById(id);
const state = { members: [], paid: {}, today: {}, selected: null, userId: null, pending: null, popped: null, tracker: null };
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
  state.today = Object.fromEntries(members.map((m) => [m.user_id, new Set()]));
  const today = manilaDate();
  payments.forEach((p) => {
    state.paid[p.user_id]?.add(p.day);
    if (manilaDate(p.paid_at) === today) state.today[p.user_id]?.add(p.day);
  });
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
    had ? state.today[state.userId].delete(day) : state.today[state.userId].add(day);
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

// Every action shows a spinner, blocks double taps and reports the result.
async function run(button, task) {
  if (button.disabled) return;
  haptic("tap");
  button.disabled = true;
  button.setAttribute("aria-busy", "true");
  try {
    await task();
  } catch (error) {
    haptic("error");
    // P0001 = a message written in our own database functions.
    toast(error.code === "P0001" ? error.message : "That didn't work. Try again.", { error: true });
  }
  button.disabled = false;
  button.removeAttribute("aria-busy");
}

const done = (text) => { haptic("success"); toast(text); };
// Keeps a message across a page reload.
const restart = (text) => { sessionStorage.setItem("flash", text); location.reload(); };

$("google").addEventListener("click", (e) => run(e.currentTarget, api.signIn));

$("setup").addEventListener("submit", (event) => {
  event.preventDefault();
  const { mode, name, code } = Object.fromEntries(new FormData(event.target));
  run(event.submitter ?? event.target.querySelector(".primary"), async () => {
    if (mode === "join" && !code.trim()) return toast("Enter your invite code.", { error: true });
    await api.rpc("enter_tracker", { p_name: name, p_code: mode === "join" ? code.trim() : null });
    await load();
    done(mode === "join" ? "You're in!" : "Tracker created. Tap your first coin!");
  });
});

const actions = {
  copy: async () => { await navigator.clipboard.writeText(state.tracker.code); done("Code copied"); },
  newcode: async () => {
    if (!(await ask("Make a new code?", "The old code will stop working.", "Make new code"))) return;
    await api.rpc("new_code");
    await load();
    done("New code ready");
  },
  leave: async () => {
    if (!(await ask("Leave this tracker?", "Your coins stay with you.", "Leave"))) return;
    await api.rpc("leave_tracker");
    restart("You left the tracker");
  },
  signout: async () => { await api.signOut(); restart("Signed out"); },
  delete: async () => {
    if (!(await ask("Delete your account?", "Your coins are removed too. This cannot be undone.", "Delete"))) return;
    await api.rpc("delete_account");
    await api.signOut().catch(() => {});
    restart("Account deleted");
  },
};
document.querySelectorAll("[data-action]").forEach((el) =>
  el.addEventListener("click", () => run(el, actions[el.dataset.action])));

// ✕ hides the reminder for the rest of the day on this device.
$("reminder-close").addEventListener("click", () => {
  try { localStorage.setItem("reminderHidden", manilaDate()); } catch {}
  $("reminder").hidden = true;
});

addEventListener("offline", () => toast("You're offline. Changes won't save.", { error: true }));
addEventListener("online", () => toast("Back online"));
// Returning with the Back button restores a stuck spinner, so reload.
addEventListener("pageshow", (e) => { if (e.persisted) location.reload(); });

const flash = sessionStorage.getItem("flash");
if (flash) { sessionStorage.removeItem("flash"); toast(flash); }

// Refresh when you come back to the app, so you see your partner's latest coins.
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && !$("app").hidden) load().catch(() => {});
});

start().catch(fail);
