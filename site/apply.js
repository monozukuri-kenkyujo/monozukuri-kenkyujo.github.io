import { $, API, formatDay, formatTime, getSeats, keepFresh, upcoming } from "./common.js";

const eventLabel = (event) => `${formatDay(event).day} ${formatTime(event)}`;
const selectedEvent = () => upcoming.find(({ id }) => id === $("event-select").value);

// 年齢は、選んだ日の対象年齢の中から選んでもらう
function fillAges({ ageMin, ageMax }) {
  const select = $("child-age");
  const chosen = select.value;
  const ages = Array.from({ length: ageMax - ageMin + 1 }, (_, i) => String(ageMin + i));
  select.replaceChildren(
    new Option("選んでください", ""),
    ...ages.map((age) => new Option(`${age}歳`, age))
  );
  select.value = ages.includes(chosen) ? chosen : "";
}

let seats = [];
function showLeft() {
  const left = seats.find(({ id }) => id === $("event-select").value)?.left;
  $("left").textContent =
    left === undefined ? "" : left === 0 ? "この日は受付を終了しました。" : `あと${left}人`;
  $("event-select").setCustomValidity(left === 0 ? "full" : "");
}

function selectOpenDay() {
  const select = $("event-select");
  const open = [...select.options].find((option) => !option.disabled);
  if (!open || !select.selectedOptions[0].disabled) return;
  select.value = open.value;
  fillAges(selectedEvent());
}

async function showSeats() {
  const first = seats.length === 0;
  seats = await getSeats();
  for (const { id, left } of seats) {
    const option = $("event-select").querySelector(`option[value="${id}"]`);
    if (!option) continue;
    const event = upcoming.find((e) => e.id === id);
    option.text = left === 0 ? `${formatDay(event).day} 受付終了` : eventLabel(event);
    option.disabled = left === 0;
  }
  // 開いたときは空いている日を選んでおく。入力の途中で満席になったときは、黙って変えずに知らせる
  if (first) selectOpenDay();
  showLeft();
  const closed = [...$("event-select").options].every((option) => option.disabled);
  const finished = !$("done").hidden;
  $("again").hidden = closed;
  $("form").hidden = closed || finished;
  $("closed").hidden = !closed || finished;
}

$("event-select").append(...upcoming.map((event) => new Option(eventLabel(event), event.id)));
// トップページで選んだ日を、はじめから選んでおく
const requested = new URLSearchParams(location.search).get("event");
if (upcoming.some(({ id }) => id === requested)) $("event-select").value = requested;
if (upcoming.length > 0) fillAges(selectedEvent());
$("event-select").addEventListener("change", () => {
  fillAges(selectedEvent());
  showLeft();
});

// 入力もれは、その欄のすぐ下に書いて知らせる
const fields = [...document.querySelectorAll(".field[data-error]")].map((field, i) => {
  const controls = [...field.querySelectorAll("input, select")];
  const message = document.createElement("p");
  message.className = "field-error";
  message.id = `field-error-${i}`;
  field.append(message);
  for (const control of controls) {
    const hint = control.getAttribute("aria-describedby");
    control.setAttribute("aria-describedby", [hint, message.id].filter(Boolean).join(" "));
  }
  const check = () => {
    const ok = controls[0].checkValidity();
    message.textContent = ok ? "" : field.dataset.error;
    field.classList.toggle("invalid", !ok);
    for (const control of controls) control.setAttribute("aria-invalid", String(!ok));
    return ok;
  };
  field.addEventListener("input", () => {
    if (field.classList.contains("invalid")) check();
  });
  return { field, controls, check };
});
$("form").noValidate = true;

// 全角で入れた数字や横棒は、半角に直す
const cleanPhone = (text) => text.normalize("NFKC").replace(/[‐-―−ー]/g, "-").trim();
$("phone").addEventListener("input", ({ target }) => {
  const ok = /^0\d{9,10}$/.test(cleanPhone(target.value).replace(/[-\s()]/g, ""));
  target.setCustomValidity(ok ? "" : "invalid");
});
$("phone").addEventListener("change", ({ target }) => {
  target.value = cleanPhone(target.value).replace(/[()]/g, "");
});

// 申し込みは3ページ。最後のページで内容を確かめてから送る
const steps = [...document.querySelectorAll(".step")];
let current = 0;

function showStep(index) {
  current = index;
  steps.forEach((step, i) => {
    step.hidden = i !== index;
  });
  document.querySelectorAll(".progress li").forEach((item, i) => {
    if (i === index) item.setAttribute("aria-current", "step");
    else item.removeAttribute("aria-current");
  });
  if (index === steps.length - 1) fillReview();
}

function goTo(index) {
  showStep(index);
  scrollTo({ top: 0, behavior: "instant" });
  steps[index].querySelector("h2").focus({ preventScroll: true });
}

function fillReview() {
  const form = $("form");
  const chosen = (name) => form.querySelector(`[name="${name}"]:checked`).parentElement.textContent;
  const rows = [
    ["参加する日", eventLabel(selectedEvent())],
    ["お子さんの名前", $("child-name").value],
    ["お子さんの年齢", $("child-age").selectedOptions[0].text],
    ["作りたいもの・やりたいこと", $("wants").value.trim() || "（空欄）"],
    ["保護者の方の名前", $("guardian-name").value],
    ["当日連絡のつく電話番号", $("phone").value],
    ["当日の付き添い", chosen("guardianStay")],
    ["写真と動画の掲載", chosen("photo")],
  ];
  $("review").replaceChildren(
    ...rows.map(([name, value]) => {
      const row = document.createElement("div");
      const dt = document.createElement("dt");
      const dd = document.createElement("dd");
      dt.textContent = name;
      dd.textContent = value;
      row.append(dt, dd);
      return row;
    })
  );
}

showStep(0);
for (const button of document.querySelectorAll(".back")) {
  button.addEventListener("click", () => goTo(Number(button.dataset.go)));
}
// ブラウザの「戻る」でも、前のページに戻れるようにする
addEventListener("popstate", ({ state }) => {
  if (state?.step === undefined) return;
  // 申し込んだあとは、トップページへ
  if (!$("done").hidden) return location.replace("./");
  if (state.step <= current) goTo(state.step);
});

$("form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  $("form-error").textContent = "";
  const [firstInvalid] = fields.filter(({ field, check }) => steps[current].contains(field) && !check());
  if (firstInvalid) {
    firstInvalid.field.scrollIntoView({ block: "center" });
    firstInvalid.controls[0].focus({ preventScroll: true });
    return;
  }
  if (current < steps.length - 1) {
    history.replaceState({ step: current }, "");
    history.pushState({ step: current + 1 }, "");
    goTo(current + 1);
    return;
  }

  const button = $("send");
  const data = Object.fromEntries(new FormData(form));
  button.disabled = true;
  button.textContent = "送信中";

  try {
    const response = await fetch(`${API}/applications`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const result = await response.json();
    if (!response.ok) {
      $("form-error").textContent = result.error;
      return;
    }
    const event = upcoming.find(({ id }) => id === data.eventId);
    $("done-event").textContent = `${eventLabel(event)}\n${event.venue}`;
    form.hidden = true;
    $("done").hidden = false;
    scrollTo({ top: 0, behavior: "instant" });
    $("done").focus({ preventScroll: true });
  } catch {
    $("form-error").textContent =
      "送信できませんでした。インターネットの接続を確かめて、もう一度送ってください。";
  } finally {
    button.disabled = false;
    button.textContent = "申し込む";
    showSeats();
  }
});

// きょうだいの分を続けて申し込めるように、保護者の欄は残す
$("again").addEventListener("click", () => {
  for (const id of ["child-name", "child-age", "wants"]) $(id).value = "";
  selectOpenDay();
  showLeft();
  $("done").hidden = true;
  $("form").hidden = false;
  goTo(0);
});

keepFresh(showSeats);
