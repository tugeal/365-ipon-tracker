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
  const { members, paid, selected, userId, busy } = state;
  const combined = members.reduce((sum, m) => sum + total(paid[m.user_id]), 0);
  $("total").textContent = peso(combined);
  $("progress").value = combined;

  $("people").replaceChildren(...members.map((m) => {
    const el = button(`${m.display_name} ${peso(total(paid[m.user_id]))}`,
      m.user_id === selected, () => onSelect(m.user_id));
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
    el.disabled = !mine || busy;
    return el;
  }));
}
