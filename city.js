import { cafe, borders, delivery, esc, markerTime, stages, isActive } from "./orders.js?v=8488daff4a672294";

export const layers = [
  ["Обычная", "none"],
  ["Мягкая", "saturate(.64) brightness(1.03)"],
  ["Яркие дороги", "saturate(1.7) contrast(1.06)"],
  ["Монохромная", "grayscale(.93) brightness(1.03)"],
  ["Тёмная", "invert(1) hue-rotate(180deg) saturate(.48) brightness(.83) contrast(.79)"],
  ["Ночная", "invert(1) hue-rotate(170deg) saturate(1.35) contrast(.74)"],
];

const statusColor = (order) => borders[order.s] ?? "#b5bbc5";

function stackDepth(count) {
  const edges = Math.max(0, count - 1);
  // Keep at least one pixel of color and one of separation for every order.
  return Math.max(2 * edges, Math.min(5 * edges, 36));
}

function stackStyle(group, index) {
  const depth = stackDepth(group.length);
  const step = depth / (group.length - 1);
  const layers = [];
  // The next order in the carousel is directly below the current one.
  for (let i = 1; i < group.length; i++) {
    const color = statusColor(group[(index + i) % group.length]);
    const inset = Math.min(3 * i, Math.round(9 * i / (group.length - 1)));
    const separator = Math.round(step * (i - 1)) + inset + 1;
    const edge = Math.round(step * i) + inset;
    layers.push(`0 ${separator}px 0 -${inset}px #20232a`, `0 ${edge}px 0 -${inset}px ${color}`);
  }
  return `;--depth:${depth}px;--layers:${layers.join(",")}`;
}

function assignedCourier(order, people) {
  return order.s === delivery && order.courierId
    ? people.find((person) => person.id === order.courierId)
    : null;
}

function courierBadge(person) {
  if (!person?.initials) return "";
  const { fill, ink } = courierPaint(person.id);
  return `<span class="assigned" aria-hidden="true" style="background:${fill};color:${ink}">${esc(person.initials)}</span>`;
}

function orderAction(group) {
  return group.length > 1 ? "cluster:" + group.map((o) => o.id).join(",") : "order:" + group[0].id;
}

export function pin(group, view, index = 0) {
  const order = group[index];
  const trip = view.route?.leg;
  const courier = assignedCourier(order, view.people);
  const stack = group.length > 1;
  const color = !stack && order.left < 0 ? "#ff8b93" : statusColor(order);
  const sequence = trip?.findIndex((o) => o.id === order.id);
  const number = sequence >= 0 && trip.length > 1 ? '<span class="stop">' + (sequence + 1) + "</span>" : "";
  const [street, ...house] = order.short.split(", ");
  const label = "<span>" + esc(street) + "</span>" + (house.length ? ", " + esc(house.join(", ")) : "");
  const deadline = markerTime(order.left);
  const info =
    (deadline.includes(" ") ? '<span class="info longTime">' : '<span class="info">') +
    order.id +
    " <i>×" +
    (order.factor ?? "?") +
    '</i><em class="' +
    (order.left < 0 ? "late" : "") +
    '">' +
    deadline +
    "</em></span>";
  const position = index + 1 + "/" + group.length;
  const badge = stack ? '<span class="stack">' + position + "</span>" : number;
  const title =
    esc(order.address) +
    (isActive(order) ? " · " + stages[order.s] : "") +
    (deadline ? " · " + deadline : "") +
    (courier ? " · Курьер " + esc(courier.name) : "") +
    (stack ? " · Заказ " + position : "");
  return (
    '<button class="pin ' +
    (view.focusOrders?.includes(order) ? "picked " : view.focusOrders ? "mutedOrder " : "") +
    (stack ? "cluster" : "") +
    '" style="--t:' +
    color +
    ";--who:" +
    color +
    (stack ? stackStyle(group, index) : "") +
    '" aria-label="' +
    title +
    '" data-do="' +
    orderAction(group) +
    '" data-index="' +
    index +
    '">' +
    courierBadge(courier) +
    badge +
    "<b>" +
    label +
    "</b>" +
    info +
    "</button>"
  );
}

// Match CourierMapLayer.kt using the pseudonymous ID from the shift API.
export function courierPaint(id) {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (Math.imul(31, hash) + id.charCodeAt(i)) >>> 0;
  const hue = (hash * 137) % 360;
  // Android HSV(hue, .8, .9) and the same foreground contrast threshold.
  const channels = [0, 4, 2].map((n) => {
    const k = (n + hue / 60) % 6;
    return Math.round(255 * (0.9 - 0.72 * Math.max(0, Math.min(k, 4 - k, 1))));
  });
  const [r, g, b] = channels.map((value) => ((value / 255 + 0.055) / 1.055) ** 2.4);
  return {
    fill: "rgb(" + channels.join(",") + ")",
    ink: 0.2126 * r + 0.7152 * g + 0.0722 * b <= 0.18 ? "white" : "#141a24",
  };
}

export function courierMarker(p, showName, muted) {
  const { fill, ink } = courierPaint(p.id);
  const symbol = Number.isFinite(p.bearing)
    ? '<path transform="rotate(' + p.bearing + ' 14 14)" d="M14 6.7 20.1 19.6 14 16.9 7.9 19.6Z"/>'
    : '<circle cx="14" cy="14" r="3.3"/>';
  return (
    '<button class="courierPin' + (muted ? " mutedCourier" : "") + '" data-do="route:' +
    p.i +
    '" aria-label="Маршрут ' +
    esc(p.name) +
    '">' +
    '<svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true" fill="' +
    ink +
    '">' +
    '<circle cx="14" cy="14" r="13" fill="#141a24"/><circle cx="14" cy="14" r="12" fill="white"/>' +
    '<circle cx="14" cy="14" r="10.6" fill="' +
    fill +
    '"/>' +
    symbol +
    "</svg>" +
    (showName ? '<span class="caption">' + esc(p.label) + "</span>" : "") +
    "</button>"
  );
}

function groupCouriers(map, drivers, active) {
  const groups = [];
  for (const person of drivers) {
    if (person === active) continue;
    const xy = map.latLngToContainerPoint(person.car);
    const nearby = (active || map.getZoom() <= 16) && groups.find((g) => g.xy.distanceTo(xy) < 37);
    if (!nearby) groups.push({ xy, people: [person] });
    else {
      const n = nearby.people.length;
      nearby.xy = nearby.xy
        .multiplyBy(n)
        .add(xy)
        .divideBy(n + 1);
      nearby.people.push(person);
    }
  }
  if (active?.car) {
    // Keep the selected courier on the route and separate overlapping tap targets.
    const xy = map.latLngToContainerPoint(active.car);
    for (const group of groups) {
      const gap = group.xy.distanceTo(xy);
      if (gap >= 40) continue;
      const offset = gap ? group.xy.subtract(xy).multiplyBy(40 / gap) : [40, 0];
      group.xy = xy.add(offset);
    }
    groups.unshift({ xy, people: [active] });
  }
  return groups;
}

// Measure the real labels in one layout pass, including the current font,
// compact padding and timer. Reuse the measurements while panning and zooming.
function measurePins(el, orders, view) {
  const host = document.createElement("div");
  host.className = "marker";
  host.style.cssText = "position:absolute;visibility:hidden;pointer-events:none";
  host.innerHTML = orders.map((o) => pin([o], view)).join("") + pin(orders.slice(0, 2), { people: [] });
  el.append(host);
  const sizes = Array.from(host.children, (button) => {
    const body = button.getBoundingClientRect();
    const badges = Array.from(button.querySelectorAll(".assigned,.stop,.stack"), (badge) => {
      const rect = badge.getBoundingClientRect();
      return {
        x: rect.left + rect.width / 2 - body.left - body.width / 2,
        width: rect.width,
        height: body.top - rect.top,
      };
    });
    return { width: body.width, height: body.height, badges };
  });
  host.remove();
  const stack = sizes.pop();
  // The courier initials use the same pill as the stack count on the opposite side.
  const [count] = stack.badges;
  const assignedStack = { ...stack, badges: [count, { ...count, x: -count.x }] };
  return { stack, assignedStack, single: new Map(orders.map((order, i) => [order, sizes[i]])) };
}

function coversText(a, b) {
  // Labels are bottom-centred. Let the padding and rounded corners touch.
  const dx = (a.width + b.width) / 2 - Math.abs(a.x - b.x);
  const dy = Math.min(a.y, b.y) - Math.max(a.y - a.height, b.y - b.height);
  return dx > 9 && dy > 6 && dx * dy > 180;
}

export function pinsOverlap(a, b) {
  if (coversText(a, b)) return true;
  // Only the protruding badge can cover the timer above it, not the whole top edge.
  const lower = a.y - a.height > b.y - b.height ? a : b;
  const upper = lower === a ? b : a;
  return lower.badges?.some((badge) =>
    coversText({ ...badge, x: lower.x + badge.x, y: lower.y - lower.height }, upper),
  ) ?? false;
}

export function createCity(el, close) {
  const L = window.L;
  const map = L.map(el, {
    attributionControl: false,
    zoomControl: false,
    zoomSnap: 0.25,
    minZoom: 9,
    maxZoom: 19,
    zoomAnimation: false,
    fadeAnimation: false,
    markerZoomAnimation: false,
  }).setView(cafe, 13);
  const tiles = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    updateWhenIdle: true,
  });
  const source = el.parentNode.querySelector(".mapSource");
  source.hidden = false;
  const intro = setTimeout(() => { source.hidden = true; }, 5000);
  const error = el.parentNode.querySelector(".tileError");
  tiles.on("tileerror", () => {
    error.hidden = false;
  });
  tiles.on("tileload", () => {
    error.hidden = true;
  });
  tiles.addTo(map);
  const graphics = L.layerGroup().addTo(map);
  let frame = 0,
    view,
    needsFit = true,
    manualView = false,
    points = [cafe],
    lastSize = "";
  let stacks = [], pinSizes;
  const hover = matchMedia("(hover:hover)");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const cycle = setInterval(() => {
    if (
      document.hidden ||
      reducedMotion.matches ||
      !el.clientWidth ||
      el.closest("#che-returns").querySelector("dialog[open]")
    )
      return;
    for (const stack of stacks) {
      if (stack.cycleCount === 1 || stack.orders[stack.index] === view.selected ||
          view.cluster?.includes(stack.orders[stack.index])) continue;
      const button = stack.element.querySelector("button");
      if (button.matches(":focus, :active") || (hover.matches && button.matches(":hover"))) continue;
      stack.index = (stack.index + 1) % stack.cycleCount;
      stack.element.innerHTML = pin(stack.orders, view, stack.index);
    }
  }, 5000);
  function marker(pt, html, z) {
    return L.marker(pt, {
      icon: L.divIcon({ html, className: "marker", iconSize: [0, 0] }),
      keyboard: false,
      zIndexOffset: z,
    }).addTo(graphics);
  }
  function paint() {
    if (!view || !el.clientWidth) return;
    const { list, drivers, route, selected, paths, focusOrders } = view;
    const focus = el.contains(document.activeElement) ? document.activeElement.dataset.do : null;
    const previous = new Map(stacks.map((stack) => [stack.key, stack.orders[stack.index].id]));
    stacks = [];
    graphics.clearLayers();
    if (paths.length) {
      // Separate subpaths keep snapped endpoints and missing legs disconnected.
      const line = { interactive: false, smoothFactor: 0.5 };
      L.polyline(paths, { ...line, weight: 7, color: "#fff", opacity: 0.93 }).addTo(graphics);
      L.polyline(paths, {
        ...line,
        weight: 4,
        color: route ? courierPaint(route.id).fill : "#277ce9",
      }).addTo(graphics);
    }
    const activeCourier = selected ? null : route;
    const couriers = groupCouriers(map, drivers, activeCourier);
    const groups = [];
    // A selection from courier history can fall outside the active map filters.
    const orders = selected && !list.includes(selected) ? [...list, selected] : list;
    const sorted = orders.filter((o) => o.point).sort(
      (a, b) => (a.left ?? Infinity) - (b.left ?? Infinity) || a.s - b.s || a.id - b.id,
    );
    // Keep the anchor independent of the currently displayed card in a rotating stack.
    const courierView = route && !selected;
    const priority = view.cluster ? sorted.filter((o) => view.cluster.includes(o)) : focusOrders;
    const markers = priority ? [...new Set([...priority, ...sorted])].filter((o) => o.point) : sorted;
    if (markers.length > 1) pinSizes ??= measurePins(el, markers, view);
    for (const o of markers) {
      const xy = map.latLngToContainerPoint(o.point);
      // Match the upward offset when a courier is standing at the door.
      const lift = couriers.some((c) => Math.abs(c.xy.x - xy.x) < 88 && Math.abs(c.xy.y - xy.y) < 12);
      const box = { ...pinSizes?.single.get(o), x: xy.x, y: xy.y - (lift ? 20 : 6) };
      let group;
      for (const candidate of groups) {
        if (!pinsOverlap(candidate.box, box)) continue;
        if (!group || xy.distanceTo(candidate.xy) < xy.distanceTo(group.xy)) group = candidate;
      }
      if (group && courierView && focusOrders.includes(o) && xy.distanceTo(group.xy) > 34) {
        // Labels extend upwards. Compact the lower stop so its label cannot cover the one above.
        if (group.xy.y > xy.y) group.small = true;
        groups.push({ xy, box, lift, orders: [o], small: group.xy.y <= xy.y });
      } else if (group) {
        group.orders.push(o);
        const assigned = group.orders.some((order) => assignedCourier(order, view.people));
        group.box = {
          ...(assigned ? pinSizes.assignedStack : pinSizes.stack),
          x: group.xy.x,
          y: group.xy.y - (group.lift ? 20 : 4),
          height: pinSizes.stack.height + stackDepth(group.orders.length),
        };
      } else groups.push({ xy, box, lift, orders: [o] });
    }
    for (const group of groups) {
      const selectedIndex = group.orders.indexOf(selected);
      const o = selectedIndex >= 0 ? selected : group.orders[0];
      const picked = focusOrders?.includes(o);
      if (group.small) {
        const index = route.leg.indexOf(o) + 1;
        const courier = assignedCourier(o, view.people);
        const extra = group.orders.length - 1;
        const layer = marker(
          o.point,
          '<button class="pin smallpin picked" data-do="' +
            orderAction(group.orders) +
            '" style="--t:' +
            route.color +
            '" aria-label="' +
            esc(o.address) +
            (courier ? " · Курьер " + esc(courier.name) : "") +
            (extra ? " · Ещё заказов рядом " + extra : "") +
            '">' +
            courierBadge(courier) +
            index +
            (extra ? '<span class="extraStops">+' + extra + "</span>" : "") +
            "</button>",
          3000,
        );
        if (couriers.some((c) => c.xy.distanceTo(group.xy) < 32)) layer.getElement().classList.add("lift");
      } else {
        const key = group.orders.map((o) => o.id).join(",");
        // Keep the entire stack browsable, but only cycle through the selected courier's stops.
        const cycleCount = courierView && picked
          ? group.orders.filter((order) => focusOrders.includes(order)).length
          : group.orders.length;
        const lastIndex = group.orders.findIndex((order) => order.id === previous.get(key));
        const index = selectedIndex >= 0 ? selectedIndex : Math.max(0, lastIndex) % cycleCount;
        const layer = marker(
          o.point,
          pin(group.orders, view, index),
          picked ? 3000 : 1000,
        );
        if (group.lift) layer.getElement().classList.add("lift");
        if (group.orders.length > 1)
          stacks.push({ key, orders: group.orders, index, cycleCount, element: layer.getElement() });
      }
    }
    marker(
      cafe,
      '<button class="spot" data-do="home" aria-label="Чабрец"><img src="./che.png" alt="CHE"></button>',
      500,
    );
    // Reserve room for order pins and the restaurant before placing names.
    const occupied = groups.map((g) => {
      if (g.small) return { x: g.xy.x, y: g.xy.y, w: g.orders.length > 1 ? 32 : 19, h: 19 };
      const extra = stackDepth(g.orders.length) / 2;
      return { x: g.xy.x, y: g.xy.y - (g.lift ? 44 : 30) - extra, w: 76, h: 31 + extra };
    });
    occupied.push({ ...map.latLngToContainerPoint(cafe), w: 22, h: 22 });
    const { x: width, y: height } = map.getSize();
    const bottom = height - el.closest(".geo").querySelector(".sheet").offsetHeight;
    const parent = el.getBoundingClientRect();
    for (const control of el.parentNode.querySelectorAll(".tools button,.zoom button,.mapInfo")) {
      const rect = control.getBoundingClientRect();
      if (rect.width)
        occupied.push({
          x: rect.left - parent.left + rect.width / 2,
          y: rect.top - parent.top + rect.height / 2,
          w: rect.width / 2,
          h: rect.height / 2,
        });
    }
    for (const { xy } of couriers) occupied.push({ x: xy.x, y: xy.y, w: 14, h: 14 });
    for (const { xy, people } of couriers) {
      const person = people[0];
      const muted = activeCourier && person !== activeCourier;
      const point = map.containerPointToLatLng(xy);
      if (people.length > 1) {
        const ids = people.map((p) => p.i).join(",");
        marker(
          point,
          '<button class="courierPin' + (muted ? " mutedCourier" : "") + '" data-do="nearby:' +
            ids +
            '" aria-label="Курьеров рядом · ' +
            people.length +
            '"><span class="courierCount">' +
            people.length +
            "</span></button>",
          2000,
        );
        continue;
      }
      const label = { x: xy.x, y: xy.y + 25, w: person.label.length * 3.9 + 4, h: 9 };
      const showName =
        label.x > label.w &&
        label.x < width - label.w &&
        label.y < bottom - label.h &&
        !occupied.some(
          (b) => Math.abs(label.x - b.x) < label.w + b.w && Math.abs(label.y - b.y) < label.h + b.h,
        );
      if (showName) occupied.push(label);
      marker(point, courierMarker(person, showName, muted), person === activeCourier ? 2500 : 2000);
    }
    if (focus) el.querySelector('[data-do="' + CSS.escape(focus) + '"]')?.focus({ preventScroll: true });
  }
  function fit() {
    if (!el.clientWidth || !view) return;
    const h = el.clientHeight,
      w = el.clientWidth;
    const sheet = el.closest(".geo").querySelector(".sheet").offsetHeight;
    const bottom = Math.min(h * 0.7, sheet + 38);
    // Reserve room below the filter for the badge, pin and colored edges.
    const fitOrders = view.focusOrders ?? view.list;
    const top = !view.selected && (fitOrders.length > 1 || fitOrders[0]?.s === delivery)
      ? Math.max(25, Math.min(134 + stackDepth(fitOrders.length), (h - bottom) * 0.78))
      : Math.max(25, Math.min(view.paths.length ? 86 : 124, (h - bottom) * 0.49));
    const side = Math.min(88, w * 0.24);
    map.fitBounds(L.latLngBounds(points), {
      animate: false,
      maxZoom: view.selected ? 16 : 14.5,
      paddingTopLeft: [side, top],
      paddingBottomRight: [side + 16, bottom],
    });
    needsFit = false;
    manualView = false;
  }
  function layout() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      if (!el.clientWidth) return;
      const size = el.clientWidth + "x" + el.clientHeight;
      el.parentNode.style.setProperty("--sheet-height", sheet.offsetHeight + "px");
      if (lastSize !== size) {
        pinSizes = null;
        map.invalidateSize({ pan: manualView, debounceMoveend: true });
        lastSize = size;
        needsFit ||= !manualView;
      }
      if (needsFit) fit();
      paint();
    });
  }
  const observer = new ResizeObserver(layout);
  const sheet = el.closest(".geo").querySelector(".sheet");
  observer.observe(el);
  observer.observe(sheet);
  map.on("dragstart zoomstart", () => { manualView = true; });
  map.on("moveend", paint);
  map.on("click", (e) => {
    if (!e.originalEvent.target.closest("button")) close();
  });
  return {
    render(model, refit) {
      pinSizes = null;
      const hasRoads = !!view?.paths.length;
      const focusOrders = model.selected ? [model.selected] : model.cluster ?? model.route?.leg.filter(isActive);
      view = { ...model, focusOrders };
      const fitOrders = focusOrders ?? model.list;
      const fitDrivers = model.route ? model.drivers.filter((p) => p === model.route) : model.drivers;
      points = [...fitOrders.map((o) => o.point).filter(Boolean), ...fitDrivers.map((p) => p.car)];
      for (const path of model.paths) points.push(...path);
      if (!model.selected || !points.length) points.push(cafe);
      el.style.setProperty("--tone", layers[model.layer][1]);
      // An order preview can receive its road after the sheet is already open.
      needsFit ||= refit || (!model.selected && !hasRoads && !!model.paths.length);
      layout();
    },
    zoom(delta) {
      map.setZoom(map.getZoom() + delta);
    },
    reload() {
      tiles.redraw();
    },
    destroy() {
      clearTimeout(intro);
      clearInterval(cycle);
      stacks = [];
      observer.disconnect();
      cancelAnimationFrame(frame);
      map.remove();
    },
  };
}
