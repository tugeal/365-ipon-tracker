// Draws the screen. textContent only, so stored text can never run as code.
import { total, peso, expectedByToday } from "./savings.js";

const $ = (id) => document.getElementById(id);

function button(text, pressed, onClick) {
  const el = document.createElement("button");
  el.type = "button";
  el.textContent = text;
  el.setAttribute("aria-pressed", pressed);
  el.addEventListener("click", onClick);
  return el;
}

export function render(state, { onSelect, onToggle }) {
  const { members, paid, selected, userId, pending, popped } = state;
  const combined = members.reduce((sum, m) => sum + total(paid[m.user_id]), 0);
  $("total").textContent = peso(combined);
  $("progress").max = members.length * 66795;
  $("progress").value = combined;
  $("goal").textContent = `saved, out of ${peso(members.length * 66795)}`;
  $("code").textContent = state.tracker.code;
  $("newcode").hidden = state.tracker.owner !== userId;

  $("people").replaceChildren(...members.map((m) => {
    const el = button("", m.user_id === selected, () => onSelect(m.user_id));
    const name = document.createElement("span");
    const amount = document.createElement("strong");
    name.textContent = `${m.display_name}, ${paid[m.user_id].size} coins`;
    amount.textContent = peso(total(paid[m.user_id]));
    el.append(name, amount);
    el.style.setProperty("--person", m.color);
    return el;
  }));

  const person = members.find((m) => m.user_id === selected);
  const gap = total(paid[selected]) - expectedByToday();
  const pace = gap > 0 ? `${peso(gap)} ahead` : gap < 0 ? `${peso(-gap)} behind` : "On track";
  const mine = selected === userId;
  $("status").textContent = `${pace}. ${mine ? "Tap a coin to pay it." : "View only."}`;

  $("coins").style.setProperty("--person", person.color);
  $("coins").replaceChildren(...Array.from({ length: 365 }, (_, i) => {
    const day = i + 1;
    const el = button(day, paid[selected].has(day), () => onToggle(day));
    el.className = "coin";
    el.setAttribute("aria-label", `Day ${day}, ${peso(day)}${paid[selected].has(day) ? ", saved" : ", not saved"}`);
    el.title = `Day ${day} · ${peso(day)}${paid[selected].has(day) ? " · Saved" : ""}`;
    el.disabled = !mine || pending !== null;
    if (mine && pending === day) el.classList.add("saving");
    if (mine && popped === day) el.classList.add("pop");
    return el;
  }));
}
