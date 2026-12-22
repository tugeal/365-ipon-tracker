// Pure calculations, no page or database code.
import { YEAR } from "./config.js";

export const total = (days) => [...days].reduce((sum, day) => sum + day, 0);
export const peso = (amount) => "₱" + amount.toLocaleString("en-PH");

export function expectedByToday(now = new Date()) {
  const today = new Date(now.toLocaleDateString("en-CA", { timeZone: "Asia/Manila" }));
  const elapsed = Math.floor((today - Date.UTC(YEAR, 0, 1)) / 86400000) + 1;
  const day = Math.min(Math.max(elapsed, 0), 365);
  return (day * (day + 1)) / 2;
}
