// The History dialog. textContent only, so names can never run as code.
import * as api from "./api.js";
import { peso } from "./savings.js";

const $ = (id) => document.getElementById(id);
const PAGE = 50;
let from = 0, lastDate = "", names = {}, who = null, request = 0;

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
  const mine = ++request;
  $("history-more").disabled = true;
  $("history-status").textContent = "Loading…";
  try {
    const rows = await api.getHistory(from, PAGE, who);
    // A newer filter or reopen replaced this request.
    if (mine !== request) return;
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
    $("history-status").textContent = from ? "" : "No entries yet.";
  } catch {
    if (mine !== request) return;
    $("history-status").textContent = "Could not load history. Check your connection and try again.";
    $("history-more").hidden = false;
  }
  $("history-more").disabled = false;
}

// Starts the list again for one member, or everyone when id is null.
function show(id) {
  who = id;
  from = 0;
  lastDate = "";
  for (const b of $("history-filter").children) b.setAttribute("aria-pressed", b.value === (id ?? ""));
  $("history-list").replaceChildren();
  $("history-body").scrollTop = 0;
  $("history-more").hidden = true;
  return more();
}

function filterButton(id, text) {
  const el = document.createElement("button");
  el.type = "button";
  el.value = id;
  el.textContent = text;
  el.addEventListener("click", () => show(id || null));
  return el;
}

$("history-open").addEventListener("click", async () => {
  $("menu").hidePopover();
  const mine = ++request;
  $("history-filter").replaceChildren();
  $("history-list").replaceChildren();
  $("history-more").hidden = true;
  $("history-status").textContent = "Loading…";
  $("history").showModal();
  let members = [], me;
  try {
    const [list, session] = await Promise.all([api.getMembers(), api.getSession()]);
    members = list;
    me = session?.user.id;
  } catch {
    // Entries still load, shown as "Member".
  }
  if (mine !== request) return;
  names = Object.fromEntries(members.map((m) => [m.user_id, m.display_name]));
  $("history-filter").replaceChildren(
    filterButton("", "Everyone"),
    ...members.map((m) => filterButton(m.user_id, m.user_id === me ? "You" : m.display_name)));
  await show(null);
});
$("history-more").addEventListener("click", more);
$("history-close").addEventListener("click", () => $("history").close());
