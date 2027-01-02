// Draws the screen. textContent only, so stored text can never run as code.
import { total, peso, manilaDate } from "./savings.js";

const $ = (id) => document.getElementById(id);

function dismissedToday() {
  try { return localStorage.getItem("reminderHidden") === manilaDate(); } catch { return false; }
}

function button(text, pressed, onClick) {
  const el = document.createElement("button");
  el.type = "button";
  el.textContent = text;
  el.setAttribute("aria-pressed", pressed);
  el.addEventListener("click", onClick);
  return el;
}

// Counts the total up or down instead of jumping.
let shown = 0, frame;
function countTo(target) {
  cancelAnimationFrame(frame);
  const from = shown, start = performance.now();
  const length = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 450;
  const step = (now) => {
    const t = length ? Math.min(Math.max((now - start) / length, 0), 1) : 1;
    shown = Math.round(from + (target - from) * (1 - (1 - t) ** 3));
    $("total").textContent = peso(shown);
    if (t < 1) frame = requestAnimationFrame(step);
  };
  step(start);
}

// Coins are created once and then updated, so color changes can animate.
function coinButtons(onToggle) {
  const box = $("coins");
  if (!box.children.length) {
    box.append(...Array.from({ length: 365 }, (_, i) => button(i + 1, false, () => onToggle(i + 1))));
  }
  return [...box.children];
}

export function render(state, { onSelect, onToggle }) {
  const { members, paid, selected, userId, pending, popped } = state;
  const combined = members.reduce((sum, m) => sum + total(paid[m.user_id]), 0);
  countTo(combined);
  $("progress").max = members.length * 66795;
  $("progress").value = combined;
  $("goal").textContent = `out of ${peso(members.length * 66795)}`;
  $("code").textContent = state.tracker.code;
  $("newcode").hidden = state.tracker.owner !== userId;

  $("people").replaceChildren(...members.map((m) => {
    const el = button("", m.user_id === selected, () => onSelect(m.user_id));
    const name = document.createElement("span");
    const amount = document.createElement("strong");
    name.textContent = `${m.display_name}, ${paid[m.user_id].size} ${paid[m.user_id].size === 1 ? "coin" : "coins"}`;
    amount.textContent = peso(total(paid[m.user_id]));
    el.append(name, amount);
    el.style.setProperty("--person", m.color);
    return el;
  }));

  const person = members.find((m) => m.user_id === selected);
  const mine = selected === userId;
  const today = state.today[selected];
  $("pace").textContent = today.size
    ? `${today.size} ${today.size === 1 ? "coin" : "coins"} today (${peso(total(today))})`
    : "No coins today";
  $("reminder").hidden = state.today[userId].size > 0 || dismissedToday();
  $("hint").textContent = mine
    ? "Saved an amount? Tap its coin to mark it. Any order is fine, and tapping again undoes it."
    : `You're viewing ${person.display_name}'s coins. Tap your own name card to mark yours.`;

  $("coins").style.setProperty("--person", person.color);
  coinButtons(onToggle).forEach((el, i) => {
    const day = i + 1;
    const saved = paid[selected].has(day);
    el.className = "coin";
    el.setAttribute("aria-pressed", saved);
    el.setAttribute("aria-label", `Day ${day}, ${peso(day)}, ${saved ? "saved" : "not saved"}`);
    el.title = `Day ${day} · ${peso(day)}${saved ? " · Saved" : ""}`;
    el.disabled = !mine || pending !== null;
    if (mine && pending === day) el.classList.add("saving");
    if (mine && popped === day) el.classList.add("pop");
  });
}
