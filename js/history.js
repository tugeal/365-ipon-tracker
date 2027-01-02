// The History dialog. textContent only, so names can never run as code.
import * as api from "./api.js";
import { peso } from "./savings.js";

const $ = (id) => document.getElementById(id);
const PAGE = 50;
let from = 0, lastDate = "", names = {};

const format = (date, options) =>
  date.toLocaleString("en-PH", { timeZone: "Asia/Manila", ...options });
const dateText = (date) => format(date, { month: "short", day: "numeric", year: "numeric" });

function line(tag, text) {
  const el = document.createElement(tag);
  el.textContent = text;
  $("history-list").append(el);
}

function heading(date) {
  const text = dateText(date);
  if (text === dateText(new Date())) return "Today";
  if (text === dateText(new Date(Date.now() - 86400000))) return "Yesterday";
  return text;
}

async function more() {
  $("history-more").disabled = true;
  $("history-status").textContent = "Loading…";
  try {
    const rows = await api.getHistory(from, PAGE);
    for (const row of rows) {
      const at = new Date(row.at);
      if (dateText(at) !== lastDate) {
        lastDate = dateText(at);
        line("h3", heading(at));
      }
      const time = format(at, { hour: "numeric", minute: "2-digit" });
      line("p", `${time}: ${names[row.user_id] ?? "Member"} ${row.action} ${peso(row.day)}`);
    }
    from += rows.length;
    $("history-more").hidden = rows.length < PAGE;
    $("history-status").textContent = from ? "" : "No entries yet. Tap a coin to start your history.";
  } catch {
    $("history-status").textContent = "Could not load history. Check your connection and try again.";
    $("history-more").hidden = false;
  }
  $("history-more").disabled = false;
}

$("history-open").addEventListener("click", async () => {
  $("menu").hidePopover();
  from = 0;
  lastDate = "";
  $("history-list").replaceChildren();
  $("history-more").hidden = true;
  $("history-status").textContent = "Loading…";
  $("history").showModal();
  try {
    names = Object.fromEntries((await api.getMembers()).map((m) => [m.user_id, m.display_name]));
  } catch {
    // Entries still load, shown as "Member".
  }
  await more();
});
$("history-more").addEventListener("click", more);
$("history-close").addEventListener("click", () => $("history").close());
