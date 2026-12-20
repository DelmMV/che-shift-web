import { ic } from "./icons.js?v=8488daff4a672294";
import { borders, stages } from "./orders.js?v=8488daff4a672294";
import { createShift } from "./shift.js?v=8488daff4a672294";
import { demoCity, demoShift } from "./tour-map.js?v=8488daff4a672294";

const seenKey = "che-shift-web:tour-v1";
const legend =
  '<div class="tour-legend">' +
  stages
    .map((label, i) => '<span><i style="background:' + borders[i] + '"></i>' + label + "</span>")
    .join("") +
  "</div>";
const tool = (icon, text) => '<div class="tour-tool">' + ic(icon, 19) + "<span>" + text + "</span></div>";
const pages = [
  [
    "Как читать метку",
    "<b>×10</b> — коэффициент заказа, <b>24м</b> — сколько осталось до срока. Цвет рамки показывает статус." +
      legend +
      "<p>Нажмите на метку <b>1/3</b>, чтобы открыть три заказа в этой точке.</p>",
  ],
  [
    "Настройте карту",
    tool("filter", "Ищите по номеру или адресу, выбирайте статусы заказов.") +
      tool("layers", "Выберите удобный вид карты.") +
      tool("people", "Покажите или скройте курьеров."),
  ],
  [
    "Кто вернётся первым?",
    "Антон вернётся в кафе примерно через <b>14 минут</b>. Нажмите на его имя на шкале, чтобы посмотреть маршрут.",
  ],
  [
    "Маршрут курьера",
    "<b>АК</b> — инициалы Антона. Стрелка показывает, где он примерно находится. Это расчёт по времени, без GPS.",
  ],
  [
    "Итоги по курьерам",
    "На вкладке «Курьеры» видны заказы и сумма коэффициентов. Нажмите на имя Антона, чтобы раскрыть список адресов за смену.",
  ],
];

function placeNote(note, frame, area, anchor, viewport) {
  const { width: w, height: h, top, bottom, left, right } = viewport;
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const l = Math.max(left, area.left),
    r = Math.min(w - right, area.right);
  const t = Math.max(top, area.top),
    b = Math.min(h - bottom, area.bottom);
  Object.assign(frame.style, { top: t + "px", left: l + "px", width: r - l + "px", height: b - t + "px" });
  note.style.maxHeight = "";
  note.style.overflow = "";
  const nw = note.offsetWidth,
    nh = note.offsetHeight,
    gap = 19;
  let x = clamp(anchor - nw / 2, left + 6, w - right - 6 - nw),
    y,
    dir,
    point;
  if (w - right - r > nw + gap + 6 || l - left > nw + gap + 6) {
    dir = w - right - r > nw + gap + 6 ? "right" : "left";
    x = dir === "right" ? r + gap : l - gap - nw;
    const mid = (t + b) / 2;
    y = clamp(mid - nh / 2, top + 4, h - bottom - 4 - nh);
    point = clamp(mid - y, 28, nh - 28);
  } else {
    const below = h - bottom - b - gap - 4,
      above = t - top - gap - 4;
    dir = below >= nh || below >= above ? "down" : "up";
    const space = dir === "down" ? below : above;
    if (space < nh) {
      note.style.maxHeight = Math.min(h - top - bottom, Math.max(164, space)) + "px";
      note.style.overflow = "auto";
    }
    y = clamp(dir === "down" ? b + gap : t - gap - note.offsetHeight, top, h - bottom - note.offsetHeight);
    point = clamp(anchor - x, 28, nw - 28);
  }
  note.dataset.side = dir;
  Object.assign(note.style, { left: x + "px", top: y + "px" });
  note.style.setProperty("--at", point + "px");
}

export function createTour(dialog) {
  const get = (selector) => dialog.querySelector(selector);
  const root = get("#practice"),
    panel = get("#practice dialog"),
    note = get(".tour-note");
  const targets = get(".tour-targets"),
    frame = get(".spotlight"),
    title = get("#tour-title");
  const back = get(".tour-back"),
    skip = get(".tour-skip"),
    next = get(".tour-next");
  const track = get(".tour-track"),
    rect = (selector) => get(selector).getBoundingClientRect();
  const observer = new ResizeObserver(layout);
  let step = 0,
    detail = 0,
    shift,
    completed = false;
  get(".shell").inert = true;
  back.innerHTML = ic("left", 21);

  function firstVisit() {
    try {
      if (localStorage.getItem(seenKey) === "done") return;
    } catch {}
    if (!completed) start();
  }
  function start() {
    if (dialog.open) return;
    dialog.showModal();
    shift = createShift(root, null, null, { demoCity });
    go(0);
    observer.observe(dialog);
    observer.observe(note);
    observer.observe(root);
  }
  function close() {
    if (!dialog.open) return;
    observer.disconnect();
    shift?.destroy();
    shift = null;
    targets.replaceChildren();
    dialog.close();
  }
  function finish() {
    completed = true;
    try {
      localStorage.setItem(seenKey, "done");
    } catch {}
    close();
    document.querySelector('#live [data-do="account"]')?.focus({ preventScroll: true });
  }
  function go(index, level = 0) {
    if (index >= pages.length) return finish();
    step = index;
    detail = level;
    dialog.dataset.step = step;
    // Start each exercise from the same data, regardless of earlier practice filters.
    shift.update(demoShift());
    if (step === 3 && !get(".axis")) get('[data-do="fold"]').click();
    if (step === 0 && detail) get(".slot0 .pin").click();
    if (step === 3) get('button[data-do="arrival:1"]').click();
    if (step === 4) {
      get('[data-do="fleet"]').click();
      if (detail) get('[data-do="expand:1"]').click();
    }
    describe();
  }
  function describe() {
    let [heading, hint] = pages[step];
    if (step === 0 && detail === 1) {
      heading = "Три заказа в одной точке";
      hint = "Сравните адреса и сроки. Нажмите на любой заказ, чтобы посмотреть подробности.";
    } else if (step === 0 && detail === 2) {
      heading = "Карточка заказа";
      hint =
        "Здесь видны статус заказа, адрес и время до конца доставки. «К списку» вернёт вас к остальным заказам.";
    } else if (step === 4 && detail) {
      hint = "Здесь видны адреса и статусы. Начало отсчёта можно изменить в меню «Вся смена».";
    }
    title.textContent = heading;
    get("#tour-hint").innerHTML = hint;
    get(".tour-count").textContent = step + 1 + " из " + pages.length;
    track.innerHTML = pages
      .map((_, i) => '<i class="' + (step === i ? "here" : step > i ? "done" : "") + '"></i>')
      .join("");
    track.style.setProperty("--fill", (100 * step) / (pages.length - 1) + "%");
    back.hidden = step === 0 && !detail;
    next.innerHTML =
      step === pages.length - 1 ? "К рабочей смене" + ic("map", 18) : "Дальше" + ic("right", 17);
    skip.hidden = step === pages.length - 1;
    note.scrollTop = 0;
    layout();
    title.focus({ preventScroll: true });
  }

  // The scene stays inert. Only the controls being explained are reachable.
  // Keep the focus targets in the same position as their visible counterparts.
  function target(box, label, action) {
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-label", label);
    Object.assign(button.style, {
      left: box.left + "px",
      top: box.top + "px",
      width: box.width + "px",
      height: box.height + "px",
    });
    button.onclick = action;
    targets.appendChild(button);
  }
  function layout() {
    if (!dialog.open || panel.open || !shift) return;
    const folded = dialog.clientHeight < 745 && step !== 2;
    if (Boolean(get(".axis")) === folded) get('[data-do="fold"]').click();
    const previous = targets.contains(document.activeElement)
      ? document.activeElement.getAttribute("aria-label")
      : null;
    targets.replaceChildren();
    const inset = rect(".tour-targets");
    const width = dialog.clientWidth,
      height = dialog.clientHeight;
    let box,
      padX = 6,
      padY = 6,
      anchor;
    if (step === 0 && !detail) {
      box = rect(".slot0 .pin");
      padX = 18;
      padY = 21;
      target({ ...box.toJSON(), top: box.top - 15, height: box.height + 26 }, "Открыть три заказа", () =>
        go(0, 1),
      );
    } else if (step === 0) {
      box = rect(".sheet");
      for (const row of root.querySelectorAll(".clusterOrder")) {
        target(row.getBoundingClientRect(), row.getAttribute("aria-label") || row.innerText, () => {
          row.click();
          detail = 2;
          describe();
        });
      }
      if (detail === 2) target(rect(".backToCluster"), "К списку", () => go(0, 1));
      target(rect('.sheet [data-do="close"]'), "Закрыть список", () => go(0));
    } else if (step === 1) {
      box = rect(".tools");
      anchor = box.left + 54;
      for (const tool of root.querySelectorAll(".tools button")) {
        const label =
          tool.dataset.do === "cars"
            ? tool.getAttribute("aria-pressed") === "true"
              ? "Скрыть курьеров"
              : "Показать курьеров"
            : tool.getAttribute("aria-label");
        target(tool.getBoundingClientRect(), label, () => {
          tool.click();
          layout();
        });
      }
    } else if (step === 2) {
      const arrival = rect('button[data-do="arrival:1"]');
      const axis = rect(".axis");
      padY = 2;
      box = { ...rect(".overview").toJSON(), top: rect(".returnsTitle").top, bottom: axis.bottom };
      anchor = arrival.left + arrival.width / 2;
      target({ ...arrival.toJSON(), height: arrival.height + 26 }, "Показать маршрут Антона", () => go(3));
    } else if (step === 3) {
      const pin = rect(".slot0 .pin"),
        car = rect('.courierPin[data-do="route:1"]');
      box = {
        left: pin.left,
        top: pin.top - 13,
        right: Math.max(pin.right, car.right),
        bottom: car.bottom + 15,
      };
      padX = 13;
      target(car, "Открыть статистику Антона", () => go(4));
    } else {
      const card = get('.driver[data-person="1"]');
      get(".fleet").scrollTop = card.offsetTop - get(".summary").offsetHeight - 5;
      box = card.getBoundingClientRect().toJSON();
      box.bottom = Math.min(box.bottom, box.top + (detail ? 222 : 190), rect(".fleet").bottom);
      anchor = box.left + 80;
      target(
        rect('[data-do="expand:1"]'),
        detail ? "Свернуть историю Антона" : "Показать историю Антона",
        () => go(4, detail ? 0 : 1),
      );
    }
    placeNote(
      note,
      frame,
      { left: box.left - padX, right: box.right + padX, top: box.top - padY, bottom: box.bottom + padY },
      anchor ?? (box.left + box.right) / 2,
      {
        width,
        height,
        top: inset.top,
        bottom: height - inset.bottom,
        left: inset.left,
        right: width - inset.right,
      },
    );
    if (previous)
      Array.from(targets.children)
        .find((button) => button.getAttribute("aria-label") === previous)
        ?.focus({ preventScroll: true });
  }
  back.onclick = () => (detail ? go(step, detail - 1) : go(step - 1));
  next.onclick = () => go(step + 1);
  skip.onclick = finish;
  panel.onclose = () => {
    if (dialog.open && step === 1) {
      layout();
      title.focus({ preventScroll: true });
    }
  };
  dialog.oncancel = (event) => {
    if (event.target === dialog) {
      event.preventDefault();
      finish();
    }
  };
  dialog.onkeydown = (event) => {
    if (panel.open) return;
    if (event.key === "ArrowRight") next.click();
    if (event.key === "ArrowLeft" && !back.hidden) back.click();
  };
  return { start, close, firstVisit };
}
