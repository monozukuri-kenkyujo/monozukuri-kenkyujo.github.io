// トップページと申し込みのページの両方で使うもの

// Cloudflare Worker の URL（末尾の / は付けない）
const PRODUCTION_API = "https://monozukuri-api.koushirou1997.workers.dev";
export const API = location.hostname === "localhost" ? "http://localhost:8787" : PRODUCTION_API;

export const $ = (id) => document.getElementById(id);

export const at = (event, time) => new Date(`${event.date}T${time}:00+09:00`);

export const formatDay = (event) => {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("ja-JP", {
      timeZone: "Asia/Tokyo",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      weekday: "short",
    })
      .formatToParts(at(event, event.start))
      .map(({ type, value }) => [type, value])
  );
  return { year: `${parts.year}年`, day: `${parts.month}月${parts.day}日（${parts.weekday}）` };
};

export const formatTime = (event) => `${event.start}〜${event.end}`;

const events = await fetch("events.json").then((response) => response.json());
const now = new Date();
export const upcoming = events
  .filter((event) => at(event, event.end) > now)
  .sort((a, b) => a.date.localeCompare(b.date));
export const past = events
  .filter((event) => at(event, event.end) <= now)
  .sort((a, b) => b.date.localeCompare(a.date));

// 残りの人数は出せなくても申し込みはできるので、取れなかったら空で返す
export async function getSeats() {
  try {
    const response = await fetch(`${API}/seats`);
    return response.ok ? await response.json() : [];
  } catch {
    return [];
  }
}

// 開いたままでも残りの人数が変わるように、見ているあいだは30秒ごとに取り直す
export function keepFresh(show) {
  show();
  const refresh = () => {
    if (document.visibilityState === "visible") show();
  };
  setInterval(refresh, 30_000);
  document.addEventListener("visibilitychange", refresh);
}
