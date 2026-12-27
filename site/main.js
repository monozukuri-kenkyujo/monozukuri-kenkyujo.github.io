import { $, at, formatDay, formatTime, getSeats, keepFresh, past, upcoming } from "./common.js";

// 見出しは、画面に入ったら1文字ずつ出す
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const shown = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      target.classList.remove("waiting");
      shown.unobserve(target);
    }
  });
  for (const heading of document.querySelectorAll("h2")) {
    heading.style.setProperty("--chars", heading.textContent.length);
    heading.classList.add("typed", "waiting");
    shown.observe(heading);
  }
}

function renderEvent(event) {
  const item = $("event-template").content.cloneNode(true).firstElementChild;
  const set = (field, text) => {
    item.querySelector(`[data-f="${field}"]`).textContent = text;
  };
  const { year, day } = formatDay(event);
  set("year", year);
  set("day", day);
  set("time", formatTime(event));
  set("venue", event.venue);
  set("age", `${event.ageMin}〜${event.ageMax}歳`);
  set("capacity", `${event.capacity}人`);
  set("fee", event.fee);
  item.dataset.id = event.id;
  item.querySelector("a").href = `apply.html?event=${event.id}`;
  return item;
}

async function showSeats() {
  for (const { id, left } of await getSeats()) {
    const item = document.querySelector(`.event[data-id="${id}"]`);
    if (!item) continue;
    const full = left === 0;
    const event = upcoming.find((e) => e.id === id);
    const started = at(event, event.start) <= new Date();
    item.querySelector('[data-f="seats"]').textContent = full
      ? started ? "受付は終わりました" : "満席になりました"
      : `あと${left}人`;
    item.querySelector("a").hidden = full;
  }
}

$("upcoming").append(...upcoming.map(renderEvent));
$("no-events").hidden = upcoming.length > 0;
$("header-apply").hidden = upcoming.length === 0;

$("past-block").hidden = past.length === 0;
$("past").append(
  ...past.map((event) => {
    const item = document.createElement("li");
    const { year, day } = formatDay(event);
    item.textContent = `${year}${day} ${event.venue}`;
    return item;
  })
);

keepFresh(showSeats);
