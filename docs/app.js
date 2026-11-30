const VENUE = "Chewning Tennis Center, 211 Friday Center Dr, Chapel Hill, NC";
const $ = s => document.querySelector(s);
const going = JSON.parse(localStorage.getItem("courtlight-going") || "{}");
const state = { team: "all", homeOnly: false, data: { matches: [] } };

const TEAM = { mens: "Men's tennis", womens: "Women's tennis" };
const clean = s => (s || "").replace(/\s+/g, " ").trim();
const esc = s => clean(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const dayLong = d => d.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
const dayShort = d => d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
const timeText = m => m.timeText || "Time TBA";
const where = m => m.home ? "Chewning Tennis Center, Chapel Hill" : [m.facility, m.location].filter(Boolean).map(clean).join(", ") || "Away";
const vs = m => m.home ? "vs" : (m.neutral ? "vs" : "at");

function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 2600); }

function addToCalendar(m) {
  const s = new Date(m.start), e = m.end ? new Date(m.end) : new Date(s.getTime() + 3 * 36e5);
  const z = d => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const day = d => d.toLocaleDateString("en-CA", { timeZone: "America/New_York" }).replace(/-/g, "");
  const allDay = !m.timeText;
  const when = allDay ? [`DTSTART;VALUE=DATE:${day(s)}`, `DTEND;VALUE=DATE:${day(new Date(e.getTime() + 864e5))}`] : [`DTSTART:${z(s)}`, `DTEND:${z(e)}`];
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Courtlight//EN", "BEGIN:VEVENT", `UID:${m.id}@courtlight`, `DTSTAMP:${z(new Date())}`, ...when,
    `SUMMARY:UNC ${TEAM[m.team]} ${vs(m)} ${clean(m.opponent)}`, `LOCATION:${m.home ? VENUE : where(m)}`,
    `DESCRIPTION:Official schedule: ${m.url}`,
    "BEGIN:VALARM", "TRIGGER:-PT2H", "ACTION:DISPLAY", "DESCRIPTION:UNC tennis match in 2 hours", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" })); a.download = `unc-tennis-${m.id}.ics`; a.click();
  toast("Added. You'll get a reminder 2 hours before the match.");
}

async function invite(m) {
  const text = `I'm going to UNC ${TEAM[m.team]} ${vs(m)} ${clean(m.opponent)} on ${dayLong(new Date(m.start))}. Want to come?`;
  const url = location.href.split("#")[0] + "#" + m.id;
  if (navigator.share) { try { await navigator.share({ title: "UNC tennis", text, url }); } catch (e) {} return; }
  try { await navigator.clipboard.writeText(`${text} ${url}`); toast("Invite copied. Paste it in your group chat."); } catch (e) { toast(text); }
}

function setGoing(m) {
  going[m.id] = !going[m.id]; localStorage.setItem("courtlight-going", JSON.stringify(going));
  document.querySelectorAll(`[data-going="${m.id}"]`).forEach(b => { b.classList.toggle("on", !!going[m.id]); b.textContent = going[m.id] ? "✓ You're going" : "I'm going"; });
  if (going[m.id]) toast("Saved. Invite someone so you're not going alone.");
}

function directions() {
  const from = $("#dorm").value;
  return `https://www.google.com/maps/dir/?api=1&travelmode=walking${from ? "&origin=" + encodeURIComponent(from + ", Chapel Hill, NC") : ""}&destination=${encodeURIComponent(VENUE)}`;
}

function button(label, cls, onClick, href) {
  const el = document.createElement(href ? "a" : "button");
  el.className = "btn " + cls; el.textContent = label;
  if (href) { el.href = href; el.target = "_blank"; el.rel = "noopener"; } else el.addEventListener("click", e => { e.stopPropagation(); onClick(); });
  return el;
}

// ---------- data ----------
const now = () => new Date();
const all = () => (state.data.matches || []).filter(m => m.start);
const filtered = list => list.filter(m => (state.team === "all" || m.team === state.team) && (!state.homeOnly || m.home));
const upcoming = () => all().filter(m => new Date(m.end || m.start) >= now()).sort((a, b) => new Date(a.start) - new Date(b.start));
const results = () => all().filter(m => (m.result || m.event) && new Date(m.end || m.start) < now()).sort((a, b) => new Date(b.start) - new Date(a.start));

function record(team, season) {
  const r = all().filter(m => m.team === team && m.season === season && m.result);
  const w = r.filter(m => m.result.status === "W").length, l = r.filter(m => m.result.status === "L").length;
  const homeGames = all().filter(m => m.team === team && m.season === season && m.home && m.result);
  const homeW = homeGames.filter(m => m.result.status === "W").length;
  return { w, l, home: homeGames.length, homeW };
}
const lastSeason = () => { const s = [...new Set(all().filter(m => m.result).map(m => m.season))].sort(); return s[s.length - 1]; };
const thisSeason = () => { const s = [...new Set(all().map(m => m.season))].sort(); return s[s.length - 1]; };
function fall(team) {
  const ev = all().filter(m => m.team === team && m.season === thisSeason() && m.event);
  return { n: ev.length, home: ev.filter(m => m.home).length };
}
const range = m => { const a = new Date(m.start), b = new Date(m.end || m.start); const f = d => d.toLocaleDateString(undefined, { month: "short", day: "numeric" }); return a.toDateString() === b.toDateString() ? f(a) : `${f(a)} to ${f(b)}`; };

// ---------- render ----------
function teamCard(team) {
  const next = upcoming().find(m => m.team === team && m.home) || upcoming().find(m => m.team === team);
  const season = lastSeason(), rec = season ? record(team, season) : null;
  const el = document.createElement("article"); el.className = "team";
  el.innerHTML = `<h3>${TEAM[team]}</h3>`;
  if (next) {
    const d = new Date(next.start);
    el.insertAdjacentHTML("beforeend", `<p class="team-next"><span>Next ${next.home ? "home match" : "match"}</span>${vs(next)} ${esc(next.opponent)}</p>
      <p class="team-meta">${dayLong(d)}, ${timeText(next)}</p>`);
    const row = document.createElement("div"); row.className = "team-actions";
    row.append(button("Add to calendar", "ball", () => addToCalendar(next)), button("See schedule", "plain", () => { setTeam(team); $("#upcoming").scrollIntoView({ behavior: "smooth" }); }));
    el.appendChild(row);
  } else {
    el.insertAdjacentHTML("beforeend", `<p class="team-next"><span>Next match</span>Spring schedule not posted yet</p>
      <p class="team-meta">${(() => { const f = fall(team); return f.n ? `This fall: ${f.n} tournaments, ${f.home ? f.home + " at home" : "none at home"}. ` : ""; })()}${rec ? `Last season: ${rec.w}–${rec.l}, ${rec.homeW}–${rec.home - rec.homeW} at home.` : ""}</p>`);
    const row = document.createElement("div"); row.className = "team-actions";
    row.append(button("See results", "plain", () => { setTeam(team); $("#results").scrollIntoView({ behavior: "smooth" }); }));
    el.appendChild(row);
  }
  return el;
}

function matchRow(m) {
  const d = new Date(m.start);
  const fx = document.createElement("article"); fx.className = "match"; fx.id = m.id;
  fx.innerHTML = `
    <div class="when"><b>${d.toLocaleDateString(undefined, { month: "short" })} ${d.getDate()}</b><span>${d.toLocaleDateString(undefined, { weekday: "short" })}, ${timeText(m)}</span></div>
    <div class="what">
      <p class="opp">${vs(m)} ${esc(m.opponent)}</p>
      <p class="sub">${esc(where(m))}</p>
      <p class="tags"><span class="tag">${TEAM[m.team]}</span>${m.home ? '<span class="tag home">Home</span>' : '<span class="tag">Away</span>'}${m.conference ? '<span class="tag">ACC</span>' : ""}${m.note ? `<span class="tag">${esc(m.note)}</span>` : ""}</p>
    </div>`;
  const acts = document.createElement("div"); acts.className = "acts";
  acts.append(button("Add to calendar", "ball", () => addToCalendar(m)));
  const g = button(going[m.id] ? "✓ You're going" : "I'm going", "plain" + (going[m.id] ? " on" : ""), () => setGoing(m)); g.dataset.going = m.id; acts.append(g);
  acts.append(button("Invite friends", "plain", () => invite(m)));
  if (m.home) acts.append(button("Directions", "plain", null, directions()));
  if (m.stats) acts.append(button("Live stats", "plain", null, m.stats));
  fx.appendChild(acts);
  return fx;
}

function resultRow(m) {
  if (!m.result) return eventRow(m);
  const d = new Date(m.start), r = m.result;
  const label = r.status === "W" ? "Win" : r.status === "L" ? "Loss" : "Tie";
  const el = document.createElement("article"); el.className = "result";
  el.innerHTML = `
    <span class="score ${r.status === "W" ? "w" : "l"}"><b>${label}</b>${esc(r.us)}–${esc(r.them)}</span>
    <div class="what">
      <p class="opp">${vs(m)} ${esc(m.opponent)}</p>
      <p class="sub">${dayShort(d)}, ${m.home ? "Chewning Tennis Center" : esc(where(m))}</p>
    </div>
    <div class="side"><span class="tag">${m.team === "mens" ? "Men" : "Women"}</span>${m.home ? '<span class="tag home">Home</span>' : ""}${m.stats ? `<a class="link" href="${esc(m.stats)}" target="_blank" rel="noopener">Box score</a>` : ""}</div>`;
  return el;
}

function eventRow(m) {
  const el = document.createElement("article"); el.className = "result";
  el.innerHTML = `
    <span class="score ev"><b>Tournament</b>${new Date(m.start).toLocaleDateString(undefined, { month: "short" })}</span>
    <div class="what">
      <p class="opp">${esc(m.opponent)}</p>
      <p class="sub">${range(m)}, ${m.home ? "Chewning Tennis Center, Chapel Hill" : esc(where(m))}</p>
    </div>
    <div class="side"><span class="tag">${m.team === "mens" ? "Men" : "Women"}</span>${m.home ? '<span class="tag home">Home</span>' : ""}${m.recap ? `<a class="link" href="${esc(m.recap)}" target="_blank" rel="noopener">Recap</a>` : ""}</div>`;
  return el;
}

function render() {
  const teams = $("#teams"); teams.innerHTML = ""; teams.append(teamCard("womens"), teamCard("mens"));

  const up = filtered(upcoming());
  const list = $("#upList"); list.innerHTML = "";
  if (up.length) up.forEach(m => list.appendChild(matchRow(m)));
  else {
    const season = lastSeason(), rw = season ? record("womens", season) : null, rm = season ? record("mens", season) : null;
    list.innerHTML = `<div class="empty">
      <h3>No upcoming matches posted yet</h3>
      <p>The fall season is over. In the fall, UNC players compete in individual tournaments, and the team season with home matches against other schools runs in the spring. That schedule isn't on GoHeels yet. Courtlight checks every hour, and spring matches will show up here with an Add to calendar button the moment they're posted.</p>
      ${rw && rm ? `<p class="hint">Last season UNC played ${rw.home + rm.home} home matches at Chewning Tennis Center.</p>` : ""}
    </div>`;
  }

  const all_res = filtered(results());
  const seasons = [...new Set(results().map(m => m.season))].sort().reverse();
  if (!seasons.includes(state.season)) state.season = seasons[0];
  const pick = $("#seasonPick"); pick.innerHTML = "";
  seasons.forEach(se => {
    const b = document.createElement("button");
    b.textContent = se.replace("-", "–") + (se === thisSeason() && !all().some(m => m.season === se && m.result) ? " (fall)" : "");
    b.setAttribute("aria-pressed", se === state.season);
    b.addEventListener("click", () => { state.season = se; render(); });
    pick.appendChild(b);
  });
  pick.parentElement.hidden = seasons.length < 2;
  const res = all_res.filter(m => m.season === state.season);
  const teamsShown = state.team === "all" ? ["womens", "mens"] : [state.team];
  const label = t => t === "womens" ? "Women" : "Men";
  const sums = teamsShown.map(t => {
    const r = record(t, state.season), ev = all().filter(m => m.team === t && m.season === state.season && m.event && !m.result);
    const parts = [];
    if (r && r.w + r.l) parts.push(`${r.w}–${r.l}, ${r.homeW}–${r.home - r.homeW} at home`);
    if (ev.length) parts.push(`${ev.length} fall tournament${ev.length > 1 ? "s" : ""}, ${ev.filter(m => m.home).length || "none"} at home`);
    return parts.length ? `${label(t)}: ${parts.join("; ")}` : "";
  }).filter(Boolean);
  $("#seasonSum").innerHTML = sums.map(x => `<span>${esc(x)}</span>`).join("");
  const rl = $("#resList"); rl.innerHTML = "";
  if (!res.length) rl.innerHTML = `<div class="empty"><p>No results for this filter.</p></div>`;
  let month = "";
  res.forEach(m => {
    const mo = new Date(m.start).toLocaleDateString(undefined, { month: "long", year: "numeric" });
    if (mo !== month) { month = mo; rl.insertAdjacentHTML("beforeend", `<p class="season">${mo}</p>`); }
    rl.appendChild(resultRow(m));
  });
}

function setTeam(t) {
  state.team = t;
  document.querySelectorAll("[data-team]").forEach(b => b.setAttribute("aria-pressed", b.dataset.team === t));
  render();
}

document.querySelectorAll("[data-team]").forEach(b => b.addEventListener("click", () => setTeam(b.dataset.team)));
$("#homeOnly").addEventListener("change", e => { state.homeOnly = e.target.checked; render(); });
$("#dorm").addEventListener("change", render);

fetch("data/matches.json", { cache: "no-store" }).then(r => r.json()).catch(() => ({ matches: [] })).then(d => {
  state.data = d;
  $("#updated").textContent = d.updated ? `Synced with GoHeels ${new Date(d.updated).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}` : "";
  render();
  if (location.hash.length > 1) { const el = document.getElementById(location.hash.slice(1)); if (el) el.scrollIntoView({ block: "center" }); }
});
