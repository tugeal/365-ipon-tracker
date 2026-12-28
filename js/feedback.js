// Toast messages and vibration.
const PATTERNS = { tap: 10, success: [15, 40, 25], error: [60, 50, 60] };
// Works on most Android browsers. iPhone browsers ignore it.
export const haptic = (kind) => navigator.vibrate?.(PATTERNS[kind]);

// In-page confirmation. Resolves to true only when confirmed.
export function ask(title, text, yes) {
  const box = document.getElementById("ask");
  document.getElementById("ask-title").textContent = title;
  document.getElementById("ask-text").textContent = text;
  document.getElementById("ask-yes").textContent = yes;
  box.returnValue = "";
  haptic("tap");
  box.showModal();
  return new Promise((done) =>
    box.addEventListener("close", () => done(box.returnValue === "yes"), { once: true }));
}

let timer;
export function toast(text, { error = false, undo } = {}) {
  const box = document.getElementById("toast");
  document.getElementById("toast-text").textContent = text;
  const action = document.getElementById("toast-undo");
  action.hidden = !undo;
  action.onclick = undo ? () => { box.hidden = true; undo(); } : null;
  box.classList.toggle("error", error);
  box.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => (box.hidden = true), 4500);
}
