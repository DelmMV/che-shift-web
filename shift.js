import { ic } from "./icons.js?v=8488daff4a672294";
import { createCity, layers } from "./city.js?v=8488daff4a672294";
import {
  activeMask,
  cafe,
  needsRoad,
  roadKey,
  delivery,
  isActive,
  buildModel,
  colors,
  cutoff,
  esc,
  groups,
  markerTime,
  minute,
  plural,
  stages,
  time,
  visible,
  word,
} from "./orders.js?v=8488daff4a672294";

const palette = [
  ["#006c54", "#83e4c4"],
  ["#8f5200", "#ffd284"],
  ["#1b5b9b", "#95caff"],
  ["#744499", "#d2b1f8"],
  ["#94334e", "#ffaabb"],
  ["#00667a", "#80dced"],
];
const press = (on) => 'aria-pressed="' + !!on + '"';
const b = (action, body, cls = "", label = "", attrs = "") =>
  '<button type="button" class="' +
  cls +
  '" data-do="' +
  action +
  '" ' +
  (label ? 'aria-label="' + esc(label) + '" ' : "") +
  attrs +
  ">" +
  body +
  "</button>";
const paint = (p) => "--paint:light-dark(" + p.ink + "," + p.color + ");--who:" + p.color;
const avatar = (p) => `<span class="person" style="--who:${p.color}">${esc(p.initials)}</span>`;
function badge(o, history = false) {
  if (!isActive(o))
    return o.deliveredAt && history ? '<span class="badge" style="--t:var(--mint)">Доставил</span>' : "";
  const label = history && o.s === delivery ? "Забрал" : stages[o.s];
  return '<span class="badge" style="--t:var(--' + colors[o.s] + ')">' + label + "</span>";
}
const timer = (o) =>
  o.left == null ? "" : (o.left < 0 ? "Просрочен на " : "Осталось ") + markerTime(Math.abs(o.left));
const eta = (p) =>
  p.stale
    ? "Нет связи"
    : p.home == null
      ? "Время неизвестно"
      : p.home
        ? "В кафе ≈ " + time(p.homeAt)
        : "В кафе";
const count = (n) => n + " " + word(n);
const msg = (text) => '<div class="empty">' + text + "</div>";
const sheetEdge = '<div class="sheetEdge"><span class="grip"></span></div>';
const mapKey = (name) => "che-shift-web:map-" + name;
function readMapSetting(name) {
  try {
    return JSON.parse(localStorage.getItem(mapKey(name)));
  } catch {
    return null;
  }
}
function saveMapSetting(name, value) {
  try {
    if (value === null) localStorage.removeItem(mapKey(name));
    else localStorage.setItem(mapKey(name), JSON.stringify(value));
  } catch {}
}
function mapSettings() {
  const layer = readMapSetting("layer");
  const cars = readMapSetting("cars");
  const filter = readMapSetting("filter");
  return {
    layer: Number.isInteger(layer) && layers[layer] ? layer : matchMedia("(prefers-color-scheme:dark)").matches ? 4 : 1,
    cars: typeof cars === "boolean" ? cars : true,
    mask: Number.isInteger(filter?.mask) && filter.mask >= 0 && filter.mask <= activeMask ? filter.mask : activeMask,
    query: typeof filter?.query === "string" ? filter.query : "",
  };
}
const fresh = (demo) => ({
  ...(demo ? { layer: matchMedia("(prefers-color-scheme:dark)").matches ? 4 : 1, cars: true, mask: activeMask, query: "" } : mapSettings()),
  mode: "map",
  scope: "all",
  since: 0,
  mark: 0,
  open: new Set(),
  sheet: "",
  selected: 0,
  fromHistory: false,
  who: null,
  cluster: [],
  nearby: [],
  sort: 0,
  fold: matchMedia("(max-height:540px)").matches,
});
function trip(p) {
  const stops = [null, ...p.leg, null],
    next = p.completed + 1;
  const nodes = stops
    .map(
      (o, i) =>
        '<span class="node ' +
        (i < next ? "reached" : i === next ? "next" : "") +
        '">' +
        (i && i < next ? ic("check", 10) : "") +
        "</span>",
    )
    .join("");
  const labels = stops
    .map(
      (o, i) =>
        '<span class="' +
        (o ? "mid " : "") +
        (i < next ? "past" : i > next ? "later" : "") +
        '">' +
        (o ? esc(o.short).replace(", ", ",<br>") : "Кафе<br>" + (i ? "Финиш" : "Старт")) +
        "</span>",
    )
    .join("");
  const car =
    p.eta != null
      ? '<span class="car"><b>' +
        (p.eta ? "≈ " + p.eta + " мин" : "У адреса") +
        "</b>" +
        ic("car", 16) +
        "</span>"
      : "";
  return b(
    "route:" + p.i,
    '<span class="track" style="--pct:' +
      (p.pct ?? 0) +
      '%">' +
      nodes +
      car +
      '</span><span class="places">' +
      labels +
      "</span>",
    "trip",
    "Маршрут на карте, " + p.name,
  );
}
function row(o, people, history = false) {
  const who = people.find((p) => p.id === o.courierId);
  const detail = history
    ? time(o.pickupAt || o.deliveredAt) + " · № " + o.id
    : "№ " + o.id + (who ? " · " + esc(who.name) : o.left != null ? " · " + timer(o) : "");
  return b(
    "order:" + o.id,
    '<span class="sp"><strong>' +
      esc(o.address) +
      '</strong><span class="small">' +
      detail +
      "</span></span>" +
      badge(o, history) +
      '<span class="factor">×' +
      (o.factor ?? "?") +
      "</span>" +
      ic("right", 13),
    "order",
  );
}
function clusterRow(o, people) {
  const who = people.find((p) => p.id === o.courierId);
  return b(
    "clusterOrder:" + o.id,
    '<span class="sp"><strong>' + esc(o.address) + '</strong><span class="clusterMeta small">' +
      badge(o) + '<span>№ ' + o.id + '</span>' +
      (who ? '<span class="clusterCourier">' + esc(who.name) + '</span>' : "") +
      '</span></span><span class="clusterTime">' +
      (o.left == null ? "" : '<b class="' + (o.left < 0 ? "late" : "remaining") + '">' + markerTime(o.left) + '</b>') +
      '<span class="small">×' + (o.factor ?? "?") + '</span></span>' + ic("right", 14),
    "order clusterOrder",
    [o.address, stages[o.s], "№ " + o.id, who?.name, timer(o), "×" + (o.factor ?? "?")].filter(Boolean).join(", "),
  );
}
function courier(p, state, people) {
  const open = state.open.has(p.id);
  const head = b(
    "expand:" + p.i,
    avatar(p) +
      "<strong>" +
      esc(p.name) +
      '</strong><span class="eta ' +
      (!p.busy ? "idle" : "") +
      '">' +
      eta(p) +
      "</span>" +
      ic(open ? "up" : "down", 17),
    "name",
    "",
    'aria-expanded="' + open + '"',
  );
  const history = open
    ? groups(p.rows)
        .map(
          (batch) =>
            '<div class="group ' +
            (batch.length > 1 ? "multi" : "") +
            '">' +
            batch.map((o) => row(o, people, true)).join("") +
            "</div>",
        )
        .join("")
    : "";
  return (
    '<article class="driver ' +
    (state.who === p.id ? "focus" : "") +
    '" data-person="' +
    p.i +
    '" style="' +
    paint(p) +
    '">' +
    head +
    '<div class="metrics"><div class="metric"><b>' +
    p.rows.length +
    '</b>Забрал</div><div class="metric"><b>×' +
    p.total +
    (p.missing ? "*" : "") +
    "</b>Коэффициент</div></div>" +
    (p.leg.length ? trip(p) : "") +
    (open
      ? '<div class="hist">' +
        (p.missing ? msg("* Для части заказов нет коэффициента") : "") +
        (history || msg("За этот период заказов нет")) +
        "</div>"
      : "") +
    "</article>"
  );
}

// Keep the dots at real times. Move only the captions when arrivals are close.
function drawAxis(axis, people, state, now) {
  const idle = people.filter((p) => !p.busy);
  const events = people.filter((p) => p.home > 0).sort((a, b) => a.home - b.home);
  if (idle.length) events.unshift(idle[0]);
  if (!events.length) {
    axis.style.removeProperty("width");
    axis.innerHTML = msg(people.length ? "Пока нет прогноза возврата" : "Ждём первые заказы смены");
    return;
  }
  const available = axis.parentElement.clientWidth;
  const gap = available >= 690 ? 110 : available <= 370 ? 66 : 76;
  const margin = available >= 690 ? 56 : available <= 355 ? 33 : 37;
  const width = Math.max(available - 2 * margin, (events.length - 1) * gap);
  axis.style.width = width + "px";
  const step = Math.max(10, Math.ceil(events.at(-1).home / 20) * 5);
  let html = '<div class="line"></div>';
  for (let i = 0; i <= 8; i++)
    html +=
      i % 2
        ? '<span class="tick" style="left:' + i * 12.5 + '%"></span>'
        : '<span class="when ' +
          (!i ? "now" : "") +
          '" style="left:' +
          i * 12.5 +
          '%">' +
          time(now + (i * step * minute) / 2) +
          "</span>";
  let prev = -gap;
  for (const [j, p] of events.entries()) {
    const x = (width * p.home) / (4 * step),
      left = Math.min(width - gap * (events.length - j - 1), Math.max(x, prev + gap));
    prev = left;
    const many = !p.busy && idle.length > 1;
    const active = many ? state.scope === "idle" : state.who === p.id;
    const label = many ? "В кафе" : esc(p.label);
    const value = p.busy ? p.home + " <em>мин</em>" : many ? idle.length + " <em>чел.</em>" : "В кафе";
    const action = many ? "scope:idle" : "arrival:" + p.i;
    html +=
      '<div class="arrivalGroup" style="' +
      paint(p) +
      '"><svg class="leader" aria-hidden="true"><path d="M' +
      left +
      " 0 L" +
      x +
      ' 16" stroke="var(--paint)" stroke-width="1.5" opacity=".7"/></svg>' +
      '<span data-do="' +
      action +
      '" class="bead ' +
      (p.busy ? "" : "in ") +
      (active ? "on" : "") +
      '" style="left:' +
      x +
      'px">' +
      (p.busy ? "" : ic("check", 12)) +
      "</span>" +
      b(
        action,
        "<span>" + label + "</span><b>" + value + "</b>",
        "arrival",
        many ? "В кафе " + idle.length : p.name + " · " + eta(p),
        press(active) + ' style="left:' + left + 'px"',
      ) +
      "</div>";
  }
  axis.innerHTML = html;
}

function setupSplitter(layout) {
  const handle = layout.querySelector(".splitter");
  const controller = new AbortController();
  const options = { signal: controller.signal };
  const saved = readMapSetting("ratio");
  let ratio = Number.isFinite(saved) && saved > 0 && saved < 1 ? saved : null;
  let drag = null;

  function resize(requested) {
    if (!handle.offsetWidth) return;
    const width = layout.clientWidth - handle.offsetWidth;
    const min = Math.min(320, Math.floor(width / 2));
    const max = Math.max(min, width - 340);
    const defaultFleet = Math.max(350, Math.min(480, width * 0.41), width * 0.3);
    const desired = requested ?? (ratio === null ? width - defaultFleet : width * ratio);
    const map = Math.round(Math.max(min, Math.min(max, desired)));
    layout.style.setProperty("--fleet-width", width - map + "px");
    handle.setAttribute("aria-valuemin", min);
    handle.setAttribute("aria-valuemax", max);
    handle.setAttribute("aria-valuenow", map);
    handle.setAttribute("aria-valuetext", `Карта ${map} пикс., курьеры ${width - map} пикс.`);
    return map / width;
  }
  function save(next) {
    if (next === undefined) return;
    ratio = next;
    saveMapSetting("ratio", ratio);
  }
  function reset() {
    save(null);
    resize();
  }
  handle.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0 || drag) return;
    handle.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, x: event.clientX, width: handle.offsetLeft };
  }, options);
  handle.addEventListener("pointermove", (event) => {
    if (drag?.id === event.pointerId) resize(drag.width + event.clientX - drag.x);
  }, options);
  handle.addEventListener("pointerup", (event) => {
    if (drag?.id !== event.pointerId) return;
    if (event.clientX !== drag.x) save(resize(drag.width + event.clientX - drag.x));
    drag = null;
  }, options);
  handle.addEventListener("lostpointercapture", () => {
    drag = null;
    resize();
  }, options);
  handle.addEventListener("dblclick", reset, options);
  handle.addEventListener("keydown", (event) => {
    const current = handle.offsetLeft;
    const widths = { ArrowLeft: current - 24, ArrowRight: current + 24, Home: 0, End: Infinity };
    if (event.key === "Enter") reset();
    else if (Object.hasOwn(widths, event.key)) save(resize(widths[event.key]));
    else return;
    event.preventDefault();
  }, options);
  resize();
  return { resize, destroy: () => controller.abort() };
}

export function createShift(root, logout, refresh, { demoCity, onTour, onInstall } = {}) {
  const get = (selector) => root.querySelector(selector);
  const fleet = get(".fleet"),
    sheet = get(".sheet"),
    dialog = get("dialog");
  let s,
    data,
    model,
    draft,
    received,
    offline = false;
  const colorById = new Map();
  const person = () => model.people.find((p) => p.id === s.who);
  const showCouriers = () => s.cars || s.sheet === "person";
  const current = () => model.orders.find((o) => o.id === s.selected);
  let clusterScroll = 0;
  // Keep the tapped group stable while the map zooms or the snapshot refreshes.
  const pageOrders = (list) =>
    s.cluster.length
      ? s.cluster.map((id) => model.orders.find((o) => o.id === id && isActive(o))).filter(Boolean)
      : list;
  const close = () => Object.assign(s, { sheet: "", who: null, selected: 0, cluster: [], nearby: [] });
  // A tutorial has its own synthetic map, fixed clock and transient controls.
  const splitter = demoCity ? null : setupSplitter(get(".layout"));
  const saveSetting = demoCity ? () => {} : saveMapSetting;
  const city = demoCity ? demoCity(get(".demo-city")) : createCity(get("#city"), () => {
    if (s.sheet) run("close");
  });
  const resetFilter = () => Object.assign(s, { query: "", scope: "all", mask: activeMask });
  function overview() {
    const { people, now, free, stale } = model;
    const idle = people.filter((p) => !p.busy).length;
    const next = Math.min(...people.map((p) => p.home).filter((n) => n > 0));
    const forecast = Number.isFinite(next) ? "≈ " + next + " мин" : "Прогноз";
    const counters = [
      ["all", people.length, plural(people.length, "курьер", "курьера", "курьеров")],
      ["idle", stale ? "—" : idle, "в кафе"],
      ["busy", stale ? "—" : people.length - idle, "в пути"],
      ["free", free, "без курьера"],
    ];
    const buttons = counters
      .map(([k, n, txt]) =>
        b(
          "scope:" + k,
          "<b>" + n + "</b>" + txt,
          "",
          k === "free" ? "Заказы без курьера, " + n : "",
          press(k === s.scope),
        ),
      )
      .join("");
    const scroll = get(".ruler")?.scrollLeft || 0;
    get(".overview").innerHTML =
      '<div class="summaryNav">' +
      buttons +
      '</div><div class="returnsTitle">' +
      b(
        "fold",
        "Возвращение в кафе" + ic(s.fold ? "down" : "up", 16),
        "sp",
        "",
        'aria-expanded="' + !s.fold + '"',
      ) +
      b(
        "account",
        "<span>" + ic("clock", 14) + forecast + "</span>",
        "step",
        "Ближайший возврат · " + forecast + ". Сведения о смене, обновление и выход",
      ) +
      "</div>" +
      (s.fold ? "" : '<div class="ruler"><div class="axis"></div></div>');
    if (!s.fold) {
      drawAxis(get(".axis"), people, s, now);
      get(".ruler").scrollLeft = scroll;
    }
    const warning = get(demoCity ? ".warning" : "#warning");
    warning.hidden = !stale;
    warning.innerHTML = stale ? "Данные устарели · " + b("refresh", "Обновить") : "";
  }
  function drawPeople() {
    const { people } = model;
    const rows = people.filter((p) => (s.scope === "idle" ? !p.busy : s.scope === "busy" ? p.busy : true));
    const rank = (p) => (s.sort === 1 ? -p.total : s.sort === 2 ? -p.rows.length : (p.home ?? Infinity));
    rows.sort((a, b) => rank(a) - rank(b) || a.i - b.i);
    const sorts = ["Возврат", "Коэффициент", "Заказы"]
      .map((t, i) => b("sort:" + i, t + (s.sort === i ? ic("down", 14) : ""), "", "", press(s.sort === i)))
      .join("");
    const label = s.scope === "busy" ? "В пути" : s.scope === "idle" ? "В кафе" : "Курьеры";
    const old = fleet.scrollTop;
    fleet.innerHTML =
      '<div class="summary"><div class="row"><div class="sp"><div class="title">' +
      label +
      " · " +
      rows.length +
      '</div><div class="small">' +
      count(rows.reduce((sum, p) => sum + p.rows.length, 0)) +
      "</div></div>" +
      b("period", ic("clock", 16) + (s.since ? "С " + time(s.since) : "Вся смена") + ic("down", 15), "pill") +
      '</div><div class="sorts">' +
      sorts +
      "</div></div>" +
      (rows.map((p) => courier(p, s, people)).join("") || msg("Здесь пока нет курьеров"));
    fleet.scrollTop = old;
  }
  function drawSheet(list) {
    const { people } = model,
      order = current(),
      p = person();
    let head, body;
    const old = sheet.scrollTop;
    if (s.sheet === "person" && p) {
      head = avatar(p) + '<span class="title sp">' + esc(p.name) + "</span>";
      const text = p.returning ? "Возвращается в кафе" : esc(p.next?.address || eta(p));
      body =
        '<div class="row"><b class="sp">' +
        text +
        '</b><b class="remaining">' +
        (p.eta == null ? "" : p.eta ? "≈ " + p.eta + " мин" : "У адреса") +
        "</b></div>" +
        '<div class="small">' +
        (p.incomplete
          ? p.paths.length
            ? "Маршрут неполный · "
            : "Маршрут недоступен · "
          : p.car
            ? "Расчётная позиция · "
            : "") +
        (p.homeAt
          ? "В кафе " + time(Math.max(model.now, p.homeAt - 3 * minute)) + "–" + time(p.homeAt + 3 * minute)
          : eta(p)) +
        "</div>" +
        p.leg.map((o) => row(o, people)).join("") +
        b("focus:" + p.i, "Заказы за смену" + ic("right", 16), "cta");
    } else if (s.sheet === "nearby") {
      const members = people.filter((q) => s.nearby.includes(q.id) && q.car);
      head = '<span class="title sp">Курьеры рядом · ' + members.length + "</span>";
      body = members
        .map((q) =>
          b(
            "route:" + q.i,
            avatar(q) +
              '<strong class="sp">' +
              esc(q.name) +
              '</strong><span class="small">' +
              eta(q) +
              "</span>" +
              ic("right", 16),
            "order",
          ),
        )
        .join("");
    } else if (s.sheet === "cluster") {
      const orders = pageOrders(list);
      head = '<span class="title sp">Заказы в группе · ' + orders.length + "</span>";
      body = orders.map((o) => clusterRow(o, people)).join("");
    } else if (s.sheet === "order" && order) {
      const o = order,
        pages = pageOrders(list),
        idx = pages.findIndex((v) => v.id === o.id);
      head =
        (s.cluster.length ? b("backToCluster", ic("left", 18) + "К списку", "backToCluster") : "") +
        badge(o) +
        '<span class="small sp">№ ' +
        o.id +
        "</span>" +
        (!s.cluster.length && pages.length > 1 && idx >= 0
          ? b("prev", ic("left", 17), "icon", "Предыдущий заказ") +
            '<span class="small">' +
            (idx + 1) +
            "/" +
            pages.length +
            "</span>" +
            b("next", ic("right", 17), "icon", "Следующий заказ")
          : "");
      body =
        '<div class="address">' +
        esc(o.address) +
        '</div><div class="row"><span class="sp small">×' +
        (o.factor ?? "?") +
        (!o.point
          ? " · Нет координат"
          : isActive(o) &&
              !model.stale &&
              needsRoad(cafe, o.point) &&
              (p?.leg.includes(o) ? !p.paths?.length : !data.roads?.[roadKey(cafe, o.point)])
            ? " · Маршрут недоступен"
            : "") +
        '</span><b class="' +
        (o.left < 0 ? "late" : "remaining") +
        '">' +
        (timer(o) || (o.deliveredAt ? "Доставлен в " + time(o.deliveredAt) : "")) +
        "</b></div>" +
        (p
          ? b("focus:" + p.i, avatar(p) + esc(p.name) + " · " + eta(p) + ic("right", 16), "cta")
          : msg(o.s < delivery ? "Без курьера" : "Курьер неизвестен"));
    } else {
      const sub = stages
        .map((label, i) => {
          const n = list.filter((o) => o.s === i).length;
          return n ? label.replace(" ", " ") + " " + n : "";
        })
        .filter(Boolean)
        .join(" · ");
      const open = s.sheet === "list";
      sheet.innerHTML =
        sheetEdge +
        b(
          "list",
          '<span class="sp"><b>Заказы · ' +
            list.length +
            '</b><span class="small">' +
            (sub || "По фильтру ничего не найдено") +
            "</span></span>" +
            ic(open ? "down" : "up"),
          "peek",
          "",
          'aria-expanded="' + open + '"',
        ) +
        (open ? '<div class="inner">' + list.map((o) => row(o, people)).join("") + "</div>" : "");
      sheet.scrollTop = old;
      return;
    }
    sheet.innerHTML =
      sheetEdge +
      '<div class="inner"><div class="row">' +
      head +
      b("close", ic("close"), "icon", "Закрыть") +
      "</div>" +
      body +
      "</div>";
    sheet.scrollTop = old;
  }
  function draw(refit = false) {
    const focused = root.contains(document.activeElement) && document.activeElement.dataset.do;
    const list = visible(model.orders, s),
      p = person(),
      selected = current();
    const route = s.sheet === "person" || (selected && p?.leg.includes(selected)) ? p : null;
    const preview = selected && !model.stale && data.roads?.[roadKey(cafe, selected.point)];
    const filtered = s.mask !== activeMask || s.query || s.scope === "free";
    get(".layout").dataset.mode = s.mode;
    get(".nav").innerHTML = ["map", "fleet"]
      .map((k, i) =>
        b(
          k,
          ic(i ? "people" : "map", 19) + (i ? "Курьеры" : "Карта"),
          "",
          "",
          s.mode === k ? 'aria-current="page"' : "",
        ),
      )
      .join("");
    get(".tools").innerHTML =
      b(
        "filters",
        ic("filter", 18) + "Фильтр" + (filtered ? " · " + list.length : ""),
        "filter",
        "Фильтр заказов",
        press(filtered),
      ) +
      "<div>" +
      b("layers", ic("layers", 23), "", "Слой карты") +
      b("cars", ic("people", 22), "", "Курьеры на карте", press(showCouriers())) +
      "</div>";
    get(".zoom").innerHTML =
      b("plus", ic("plus"), "", "Приблизить") +
      b("minus", ic("minus"), "", "Отдалить");
    overview();
    drawPeople();
    drawSheet(list);
    const drivers = model.people.filter((q) => {
      if (!q.car) return false;
      if (selected) return s.cars && q === p;
      if (q === route) return true;
      return s.cars && s.scope !== "idle" && (!filtered || list.some((o) => o.courierId === q.id));
    });
    city.render(
      {
        list,
        cluster: s.sheet === "cluster" ? pageOrders(list) : null,
        people: model.people,
        drivers,
        route,
        paths: route ? (route.paths ?? []) : preview ? [preview.points] : [],
        selected,
        layer: s.layer,
      },
      refit,
    );
    if (focused && !dialog.open)
      get('[data-do="' + CSS.escape(focused) + '"]')?.focus({ preventScroll: true });
  }
  function showDraft() {
    get(".choices").innerHTML =
      '<div class="presets">' +
      b("mask:" + activeMask, "В работе", "", "", press(draft.mask === activeMask)) +
      b("mask:" + (1 << delivery), "Доставки", "", "", press(draft.mask === 1 << delivery)) +
      b("reset", "Сбросить") +
      "</div>" +
      stages
        .map((t, i) =>
          b(
            "toggle:" + i,
            '<span class="dot" style="--t:var(--' +
              colors[i] +
              ')"></span><span class="sp">' +
              t +
              "</span>" +
              visible(model.orders, { ...draft, mask: 1 << i }).length +
              ic(draft.mask & (1 << i) ? "check" : "box"),
            "option",
            "",
            press(draft.mask & (1 << i)),
          ),
        )
        .join("");
    get(".apply").textContent = "Показать " + count(visible(model.orders, draft).length);
  }
  function modal(kind) {
    let html = "";
    const title = {
      filters: "Фильтр заказов",
      layers: "Слой карты",
      sources: "О карте и маршрутах",
      period: "Время отсчёта",
      account: "Смена CHE",
    }[kind];
    if (kind === "filters") {
      draft = { mask: s.mask, query: s.query };
      html =
        '<input type="search" aria-label="Номер или адрес" placeholder="Номер или адрес"><div class="choices"></div>' +
        b("applyFilter", "", "apply");
    } else if (kind === "sources") {
      html = [
        ["© OpenStreetMap contributors", "https://www.openstreetmap.org/copyright"],
        ["Открыть OpenStreetMap", "https://www.openstreetmap.org/#map=14/" + cafe.join("/")],
        ["Маршруты · OSRM", "https://project-osrm.org/"],
        ["Данные дорог · OpenStreetMap France", "https://download.openstreetmap.fr/"],
        ["Карта · Leaflet", "https://leafletjs.com/"],
      ]
        .map(
          ([label, url]) =>
            '<a class="option sourceLink" target="_blank" rel="noopener noreferrer" href="' +
            url +
            '"><span class="sp">' +
            label +
            "</span>↗</a>",
        )
        .join("");
    } else if (kind === "layers") {
      html =
        layers
          .map(([label, filter], i) =>
            b(
              "layer:" + i,
              '<span class="sample" style="filter:' +
                filter +
                '"></span><span class="sp">' +
                label +
                "</span>" +
                (i === s.layer ? ic("check") : ""),
              "option",
              "",
              press(i === s.layer),
            ),
          )
          .join("");
    } else if (kind === "period") {
      html =
        msg("По времени взятия заказа · МСК") +
        b("since:0", '<span class="sp">Вся смена</span>' + (!s.since ? ic("check") : ""), "option") +
        (s.mark
          ? b(
              "since:" + s.mark,
              '<span class="sp">С ' + time(s.mark) + "</span>" + (s.since ? ic("check") : ""),
              "option",
            )
          : "") +
        b("since:now", "Начать отсчёт сейчас · " + time(model.now), "option") +
        '<input type="time" aria-label="Начать с" value="' +
        time(s.since || model.now) +
        '"><div role="alert"></div>' +
        b("applyPeriod", "Применить", "apply");
    } else {
      html =
        msg(
          "Заказы CHE · " +
            time(data.cheUpdatedAt) +
            " МСК<br>Telegram · " +
            time(data.telegramUpdatedAt) +
            " МСК",
        ) +
        msg(
          "Положение курьера и возврат в кафе рассчитаны по времени взятия и сдачи заказов. Учитываем расстояние, время суток и паузы на вручение. Фактический маршрут может отличаться.",
        ) +
        b("tour", "Как пользоваться", "option") +
        (onInstall ? b("install", "Как установить на телефон", "option") : "") +
        b("refresh", "Обновить данные", "option") +
        b("logout", "Выйти на этом устройстве", "option late");
    }
    dialog.innerHTML =
      '<div class="panel"><div class="row"><span id="' + (demoCity ? "demo-title" : "modalTitle") + '" class="title sp">' +
      (demoCity ? "Демо · " : "") +
      title +
      "</span>" +
      b("cancel", ic("close"), "icon", "Закрыть") +
      "</div>" +
      html +
      "</div>";
    if (kind === "filters") {
      const input = get(".panel input");
      input.value = draft.query;
      input.oninput = () => {
        draft.query = input.value;
        showDraft();
      };
      showDraft();
    }
    dialog.showModal();
  }
  function select(o, cluster = []) {
    if (!o) return;
    Object.assign(s, {
      mode: "map",
      sheet: "order",
      cluster,
      fromHistory: !isActive(o),
      selected: o.id,
      who: o.courierId,
    });
  }
  function run(action, index = 0, fromFleet = false) {
    const [key, v] = action.split(":"),
      i = Number(v),
      p = model.people[i];
    let fit = false,
      scroll;
    switch (key) {
      case "period":
      case "filters":
      case "layers":
      case "sources":
      case "account":
        return modal(key);
      case "cancel":
        return dialog.close();
      case "tour":
        dialog.close();
        return onTour?.();
      case "install":
        return onInstall?.();
      case "logout":
        dialog.close();
        return logout();
      case "refresh":
        dialog.close();
        return refresh();
      case "reload":
        return city.reload();
      case "plus":
      case "minus":
        return city.zoom(key === "plus" ? 1 : -1);
      case "map":
      case "fleet":
        s.mode = key;
        break;
      case "fold":
        s.fold = !s.fold;
        break;
      case "cars":
        s.cars = !showCouriers();
        saveSetting("cars", s.cars);
        if (s.sheet === "person" || s.sheet === "nearby") close();
        break;
      case "home":
      case "close":
        fit = key === "home" || s.sheet === "person";
        close();
        s.mode = "map";
        break;
      case "sort":
        s.sort = i;
        fleet.scrollTop = 0;
        break;
      case "scope": {
        const scope = s.scope === v ? "all" : v;
        close();
        resetFilter();
        s.scope = scope;
        s.mode = scope === "free" ? "map" : "fleet";
        if (scope === "free") s.sheet = "list";
        fleet.scrollTop = 0;
        fit = scope !== "free";
        break;
      }
      case "arrival":
      case "route":
      case "focus":
        if (!p) return;
        if (key === "arrival" && s.who === p.id && s.sheet === "person") {
          close();
          fit = true;
          break;
        }
        close();
        s.scope = "all";
        s.who = p.id;
        fit = true;
        if (key === "focus" || !p.busy || !p.leg.length) {
          s.mode = "fleet";
          s.open.add(p.id);
          scroll = i;
        } else {
          s.mode = "map";
          s.sheet = "person";
          fit = true;
          scroll = i;
        }
        break;
      case "expand":
        if (!p) return;
        if (s.open.has(p.id)) s.open.delete(p.id);
        else {
          s.open.add(p.id);
          scroll = i;
        }
        break;
      case "list": {
        const open = s.sheet === "list";
        close();
        if (!open) s.sheet = "list";
        break;
      }
      case "nearby":
        close();
        s.sheet = "nearby";
        s.nearby = v.split(",").map((n) => model.people[Number(n)].id);
        sheet.scrollTop = 0;
        break;
      case "cluster": {
        const ids = v.split(",").map(Number);
        close();
        s.mode = "map";
        s.sheet = "cluster";
        s.cluster = ids.slice(index).concat(ids.slice(0, index));
        clusterScroll = 0;
        break;
      }
      case "clusterOrder":
        clusterScroll = sheet.scrollTop;
        select(pageOrders([]).find((o) => o.id === i), s.cluster);
        break;
      case "backToCluster":
        Object.assign(s, { sheet: "cluster", selected: 0, who: null });
        break;
      case "order":
        select(model.orders.find((o) => o.id === i));
        fit = fromFleet;
        break;
      case "next":
      case "prev": {
        const list = pageOrders(visible(model.orders, s));
        if (!list.length) return;
        select(
          list[(list.indexOf(current()) + (key === "next" ? 1 : -1) + list.length) % list.length],
          s.cluster,
        );
        break;
      }
      case "toggle":
        draft.mask ^= 1 << i;
        return showDraft();
      case "mask":
        draft.mask = i;
        return showDraft();
      case "reset":
        draft.mask = activeMask;
        draft.query = get(".panel input").value = "";
        return showDraft();
      case "applyFilter":
        close();
        Object.assign(s, draft, { scope: "all" });
        saveSetting("filter", s.mask === activeMask && !s.query ? null : draft);
        fit = true;
        break;
      case "layer":
        s.layer = i;
        saveSetting("layer", i);
        break;
      case "applyPeriod": {
        const at = cutoff(data.start, get(".panel input").value);
        if (!Number.isFinite(at) || at > model.now) {
          get("[role=alert]").textContent = "Выберите прошедшее время этой смены";
          return;
        }
        s.mark = s.since = at === data.start ? 0 : at;
        break;
      }
      case "since":
        s.since = v === "now" ? data.asOf + Math.max(0, Date.now() - received) : i;
        if (s.since) s.mark = s.since;
        break;
      default:
        return;
    }
    if (dialog.open) dialog.close();
    if (key === "since" || key === "applyPeriod") rebuild();
    if (fit || ["list", "close", "scope", "order", "cluster", "clusterOrder", "next", "prev"].includes(key)) sheet.scrollTop = 0;
    draw(fit);
    if (key === "backToCluster") sheet.scrollTop = clusterScroll;
    if (scroll != null) {
      const card = get('[data-person="' + scroll + '"]');
      if (card && fleet.clientHeight) fleet.scrollTop = card.offsetTop - get(".summary").offsetHeight;
    }
  }
  function rebuild() {
    const now = demoCity ? data.asOf : data.asOf + Math.max(0, Date.now() - received);
    model = buildModel({ ...data, stale: data.stale || offline }, s.since, now);
    for (const p of model.people) {
      if (!colorById.has(p.id)) colorById.set(p.id, palette[colorById.size % palette.length]);
      [p.ink, p.color] = colorById.get(p.id);
    }
    if (s.sheet === "person" && !person()?.leg.length) close();
    if (s.sheet === "nearby" && !model.people.some((q) => s.nearby.includes(q.id) && q.car)) close();
    if (s.cluster.length) {
      const remaining = pageOrders([]);
      if (!remaining.length) close();
      else if (s.sheet === "order" && (!current() || !isActive(current())))
        Object.assign(s, { sheet: "cluster", selected: 0, who: null });
    }
    if (s.selected && (!current() || (!s.fromHistory && !isActive(current())))) close();
    if (s.selected) s.who = current().courierId;
  }
  const resize = new ResizeObserver(() => {
    splitter?.resize();
    const axis = get(".axis");
    if (axis && model) drawAxis(axis, model.people, s, model.now);
  });
  resize.observe(root);
  root.onclick = (e) => {
    if (e.target === dialog) {
      dialog.close();
      return;
    }
    const target = e.target.closest("[data-do]");
    if (target) run(target.dataset.do, Number(target.dataset.index || 0), fleet.contains(target));
  };
  return {
    update(snapshot) {
      const first = !!demoCity || !data || data.start !== snapshot.start;
      if (first) {
        s = fresh(demoCity);
        colorById.clear();
        dialog.close();
      }
      data = snapshot;
      received = Date.now();
      offline = false;
      const newPoints =
        !first &&
        snapshot.orders.some(
          (o) => o.point && !model.orders.some((old) => old.id === o.orderId && old.point),
        );
      rebuild();
      draw(first || (newPoints && !s.sheet));
      if (dialog.open && get(".choices")) showDraft();
    },
    failed() {
      offline = true;
      rebuild();
      draw();
    },
    destroy() {
      dialog.close();
      resize.disconnect();
      splitter?.destroy();
      city.destroy();
      root.onclick = null;
      for (const field of [".fleet", ".overview", ".sheet", ".nav", "dialog"])
        get(field).replaceChildren();
    },
  };
}
