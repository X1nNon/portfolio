const form = document.querySelector("#road-form");
const length = document.querySelector("#length");
const width = document.querySelector("#width");
const locationField = document.querySelector("#location");
const serviceField = document.querySelector("#service");
const notesField = document.querySelector("#work-notes");
const conditionField = document.querySelector("#condition");
const area = document.querySelector("#area");
const areaLine = document.querySelector("#area-line");
const areaEmpty = document.querySelector("#area-empty");
const lengthMeasure = document.querySelector("#measure-length");
const widthMeasure = document.querySelector("#measure-width");
const message = document.querySelector("#message");
const messageText = document.querySelector("#message-text");
const copyButton = document.querySelector("#copy-message");
const copyStatus = document.querySelector("#copy-status");
const smsLink = document.querySelector("#sms-message");
const maxShare = document.querySelector("#max-share");
const format = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 4 });
const map = document.querySelector(".map-plate");
const pins = map.querySelectorAll(".pin");
const useScenario = document.querySelector("#use-scenario");

for (const pin of pins) {
  pin.addEventListener("click", () => {
    map.dataset.active = pin.dataset.scenario;
    for (const option of pins) {
      const active = option === pin;
      option.setAttribute("aria-pressed", String(active));
      document.getElementById(option.getAttribute("aria-controls")).hidden = !active;
    }
  });
}

useScenario.addEventListener("click", () => {
  conditionField.value = map.dataset.active;
  clearMessage();
});

for (const link of document.querySelectorAll(".service-list [data-service]")) {
  link.addEventListener("click", () => {
    serviceField.value = link.dataset.service;
    clearMessage();
  });
}

function clearMessage() {
  message.hidden = true;
  copyStatus.textContent = "";
}

function readDimension(input) {
  const value = Number(input.value.replace(",", "."));
  const valid = input.value !== "" && !input.validity.patternMismatch && Number.isFinite(value) && value > 0 && value <= 100000;
  if (valid || input.value === "") {
    input.removeAttribute("aria-invalid");
  } else {
    input.setAttribute("aria-invalid", "true");
  }
  input.setCustomValidity(valid || input.value === "" ? "" : "Укажите число от 0,01 до 100 000. Можно использовать запятую.");
  return valid ? value : null;
}

function updateEstimate() {
  const meters = readDimension(length);
  const cross = readDimension(width);
  const surface = meters !== null && cross !== null ? meters * cross : null;
  area.value = surface === null ? "" : format.format(surface);
  areaLine.hidden = surface === null;
  areaEmpty.hidden = surface !== null;
  lengthMeasure.textContent = meters === null ? "Длина" : format.format(meters) + " м";
  widthMeasure.textContent = cross === null ? "Ширина" : format.format(cross) + " м";
  return { meters, cross, surface };
}

form.addEventListener("input", () => {
  updateEstimate();
  clearMessage();
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const { meters, cross, surface } = updateEstimate();
  if (!form.checkValidity()) {
    form.reportValidity();
    return;
  }
  const location = locationField.value.trim();
  const text = ["Здравствуйте! Прошу рассчитать стоимость работ.", "Вид работ: " + serviceField.selectedOptions[0].textContent + "."];
  if (location) text.push("Посёлок или адрес: " + location);
  if (conditionField.value) {
    text.push("Сейчас на участке: " + conditionField.selectedOptions[0].textContent.toLowerCase() + ".");
  }
  if (meters !== null) text.push("Длина " + format.format(meters) + " м.");
  if (cross !== null) text.push("Ширина " + format.format(cross) + " м.");
  if (surface !== null) text.push("Ориентировочная площадь " + format.format(surface) + " м².");
  if (notesField.value.trim()) text.push(notesField.value.trim());
  messageText.value = text.join("\n");
  // «?&body=» понимают и iPhone, и Android
  const encodedMessage = encodeURIComponent(messageText.value);
  smsLink.href = "sms:+79213719004?&body=" + encodedMessage;
  maxShare.href = "https://max.ru/:share?text=" + encodedMessage;
  message.hidden = false;
  copyStatus.textContent = "";
  messageText.focus();
});

copyButton.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(messageText.value);
    copyStatus.textContent = "Текст скопирован.";
  } catch {
    messageText.focus();
    messageText.select();
    copyStatus.textContent = "Текст выделен. Скопируйте его вручную.";
  }
});

updateEstimate();

// Видео этапов: играют, пока видны на экране. При «уменьшить движение» или экономии трафика
// не включаются сами, вместо этого у каждого появляются обычные кнопки плеера.
const stageList = document.querySelector(".stages");
const stageVideos = [...document.querySelectorAll(".stage-video")];
const videoToggle = document.querySelector(".video-toggle");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const saveData = Boolean(navigator.connection && navigator.connection.saveData);
const visibleVideos = new Set();
let videosStopped = false;

function autoplayAllowed() {
  return !reduceMotion.matches && !saveData;
}

function syncVideos() {
  if (!autoplayAllowed()) return;
  for (const video of stageVideos) {
    if (!videosStopped && visibleVideos.has(video)) {
      if (video.paused) video.play().catch(() => {});
    } else if (!video.paused) {
      video.pause();
    }
  }
}

function applyMotionPreference() {
  const manual = !autoplayAllowed();
  for (const video of stageVideos) {
    video.controls = manual;
    if (manual) video.pause();
  }
  videoToggle.hidden = manual;
  syncVideos();
}

if (stageVideos.length) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) visibleVideos.add(entry.target);
      else visibleVideos.delete(entry.target);
    }
    syncVideos();
  }, { threshold: 0.4 });
  stageVideos.forEach((video) => observer.observe(video));

  videoToggle.addEventListener("click", () => {
    videosStopped = !videosStopped;
    videoToggle.textContent = videosStopped ? "Включить видео" : "Остановить видео";
    syncVideos();
  });

  reduceMotion.addEventListener("change", applyMotionPreference);
  applyMotionPreference();

  // Полосу этапов на телефоне листают вбок: тогда её можно прокрутить и с клавиатуры.
  const markScrollable = () => {
    if (stageList.scrollWidth > stageList.clientWidth + 1) stageList.setAttribute("tabindex", "0");
    else stageList.removeAttribute("tabindex");
  };
  new ResizeObserver(markScrollable).observe(stageList);
}

// Меню на узких экранах: кнопка «Меню», закрывается по Escape (фокус возвращается на кнопку)
// и после выбора раздела. Шире 980 px разделы видны всегда.
const menuBtn = document.querySelector(".menu-btn");
const siteMenu = menuBtn && document.getElementById(menuBtn.getAttribute("aria-controls"));
const narrowScreen = window.matchMedia("(max-width: 980px)");
if (menuBtn && siteMenu) {
  const setMenu = (open) => {
    menuBtn.setAttribute("aria-expanded", String(open));
    siteMenu.hidden = narrowScreen.matches && !open;
  };
  menuBtn.addEventListener("click", () => setMenu(menuBtn.getAttribute("aria-expanded") !== "true"));
  siteMenu.addEventListener("click", (event) => {
    if (event.target.closest("a") && narrowScreen.matches) setMenu(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menuBtn.getAttribute("aria-expanded") === "true") {
      setMenu(false);
      menuBtn.focus();
    }
  });
  narrowScreen.addEventListener("change", () => setMenu(false));
  setMenu(false);
}

// Плашка на телефоне (видна только до 760 px, см. styles.css): появляется, когда кнопки
// первого экрана ушли вверх, и прячется у контактов и подвала, где номер и так на виду.
const mbar = document.querySelector(".mbar");
const heroActions = document.querySelector(".hero-actions");
const barStops = [document.querySelector("#contacts"), document.querySelector(".site-footer")].filter(Boolean);
if (mbar && heroActions) {
  const inView = new Map();
  const updateBar = () => {
    const show = inView.get(heroActions) === false && !barStops.some((el) => inView.get(el));
    mbar.classList.toggle("on", show);
    mbar.inert = !show;
  };
  const barObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) inView.set(entry.target, entry.isIntersecting);
    updateBar();
  });
  [heroActions, ...barStops].forEach((el) => barObserver.observe(el));
}
