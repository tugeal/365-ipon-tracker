// Connects the database (api.js) to the screen (ui.js).
import * as api from "./api.js";
import { render } from "./ui.js";

const $ = (id) => document.getElementById(id);
const state = { members: [], paid: {}, selected: null, userId: null, busy: false };
const handlers = {
  onSelect: (id) => { state.selected = id; draw(); },
  onToggle: toggle,
};
const draw = () => render(state, handlers);

function show(view, message = "") {
  $("login").hidden = view !== "login";
  $("app").hidden = view !== "app";
  $("message").textContent = message;
}

async function load() {
  const [members, payments] = await Promise.all([api.getMembers(), api.getPayments()]);
  if (!members.some((m) => m.user_id === state.userId)) throw new Error("This account has no access.");
  state.members = members;
  state.paid = Object.fromEntries(members.map((m) => [m.user_id, new Set()]));
  payments.forEach((p) => state.paid[p.user_id]?.add(p.day));
  state.selected ??= state.userId;
  draw();
  show("app");
}

async function toggle(day) {
  if (state.busy) return;
  state.busy = true;
  draw();
  let failed = false;
  try {
    const has = state.paid[state.userId].has(day);
    await (has ? api.removePayment : api.addPayment)(state.userId, day);
  } catch {
    failed = true;
  }
  state.busy = false;
  await load().catch(() => (failed = true));
  draw();
  if (failed) $("message").textContent = "Not saved. Check your connection and try again.";
}

async function start() {
  const session = await api.getSession();
  if (!session) return show("login");
  state.userId = session.user.id;
  await load();
}

const fail = () => show("login", "Could not load. Check your connection or account.");

$("login").addEventListener("submit", async (event) => {
  event.preventDefault();
  const { email, password } = Object.fromEntries(new FormData(event.target));
  try {
    await api.signIn(email, password);
  } catch {
    return show("login", "Wrong email or password, or no connection.");
  }
  event.target.reset();
  await start().catch(fail);
});

$("logout").addEventListener("click", async () => {
  await api.signOut().catch(() => {});
  location.reload();
});

// Refresh when you come back to the app, so you see your partner's latest coins.
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && !$("app").hidden) load().catch(() => {});
});

start().catch(fail);
