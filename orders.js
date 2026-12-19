export const cafe = [60.031598, 30.365967];
export const minute = 60000;
export const stages = ["Подтверждён", "Готовится", "На доставке"];
export const colors = ["lilac", "blue", "gold"];
export const borders = ["#cda8fe", "#91c8ff", "#ffc574"];
export const activeMask = (1 << stages.length) - 1;
export const delivery = 2;
const delivered = 3;
const timedOut = 4;
export const isActive = (o) => o.s < stages.length;
const formatTime = new Intl.DateTimeFormat("ru", {
  timeZone: "Europe/Moscow",
  hour: "2-digit",
  minute: "2-digit",
});
export const time = (ms) => (ms ? formatTime.format(ms) : "—");
export function markerTime(minutes) {
  if (!Number.isFinite(minutes)) return "";
  const sign = minutes < 0 ? "−" : "";
  const total = Math.abs(minutes);
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  if (!hours) return sign + rest + "м";
  return sign + hours + "ч" + (rest ? " " + rest + "м" : "");
}
export const esc = (text) =>
  String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
export const plural = (n, one, few, many) =>
  n % 100 >= 11 && n % 100 <= 14 ? many : n % 10 === 1 ? one : n % 10 >= 2 && n % 10 <= 4 ? few : many;
export const word = (n) => plural(n, "заказ", "заказа", "заказов");
export function stage(status) {
  switch (status) {
    case "Kitchen":
    case "OrderReady":
    case "Ready":
      return 1;
    case "InWay":
      return delivery;
    case "Received":
      return delivered;
    case "TimedOut":
      return timedOut;
    default:
      return 0;
  }
}
function shorten(address) {
  return address
    .replace(/^(?:Бугры|Мурино|Кудрово|Парголово|Сертолово|Новое Девяткино),\s*/i, "")
    .replace(/^(?:ул\.?|улица|проспект|пр-кт|пр-т|переулок|бульвар)\s+/i, "")
    .replace(/\s+(?:ул\.?|улица|проспект|пр-кт|пр-т|переулок|бульвар),/i, ",");
}
export function normalize(raw, now) {
  const address = raw.address || "Адрес уточняется";
  const point =
    Array.isArray(raw.point) && raw.point.length === 2 && raw.point.every(Number.isFinite) ? raw.point : null;
  const s = stage(raw.status);
  return {
    ...raw,
    s,
    point,
    address,
    short: shorten(address),
    id: raw.orderId,
    left: s <= delivery && raw.deadline ? Math.ceil((raw.deadline - now) / minute) : null,
  };
}
export function visible(orders, { mask, query, scope }) {
  const clean = (s) =>
    s
      .toLowerCase()
      .replaceAll("ё", "е")
      .replace(/[\s№,.-]/g, "");
  const q = clean(query);
  return orders.filter(
    (o) =>
      isActive(o) &&
      mask & (1 << o.s) &&
      (scope !== "free" || (!o.courierId && o.s < delivery)) &&
      (String(o.id).includes(q) || clean(o.address).includes(q)),
  );
}

// Same 11:00 MSK shift boundary as the server, including overnight work.
export function cutoff(start, hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  return start + ((h * 60 + m - 660 + 1440) % 1440) * minute;
}
const distance = (a, b) => Math.hypot((a[0] - b[0]) * 111.2, (a[1] - b[1]) * 55.6);
const weekday = [
  [450, 1],
  [480, 1.35],
  [540, 1.75],
  [600, 1.65],
  [630, 1.35],
  [960, 1.25],
  [1020, 1.45],
  [1080, 1.8],
  [1140, 1.95],
  [1200, 1.65],
  [1230, 1.3],
  [1320, 1.15],
  [1440, 1],
];
const walkToCustomer = 3 * minute;
const walkToCar = 3 * minute;

function roadReserve(m, weekend, fromCafe) {
  if (m >= 450 && m < 960) return 5;
  if (!fromCafe || m < 960) return 0;
  // Only cafe-to-customer trips have measured handover times. Keep other legs unchanged.
  if (m < 1020) return weekend ? 5 : 7;
  if (weekend) return 3;
  if (m < 1080) return 5;
  if (m < 1200) return 3;
  return 4;
}

function travel(a, b, departure, fromCafe, road) {
  const km = distance(a, b);
  if (km < 0.035 && !road) return 0;
  const local = new Date(departure + 180 * minute),
    day = local.getUTCDay(),
    m = local.getUTCHours() * 60 + local.getUTCMinutes();
  const weekend = day === 6 || day === 0;
  const traffic = weekend
    ? m < 480 || m >= 1320
      ? 1
      : day === 6
        ? 1.2
        : 1.13
    : weekday.find(([end]) => m < end)[1];
  const reserve = roadReserve(m, weekend, fromCafe);
  const minutes = road ? road.duration / 60 : ((km * 1.35) / 32) * 60;
  return (minutes * traffic * 1.1 + reserve) * minute;
}
export const roadKey = (a, b) => a + ";" + b;
export const needsRoad = (a, b) => a && b && distance(a, b) >= 0.035;

// OSRM segment times locate the marker on the road, including turns and pauses.
function roadPosition(road, from, to, elapsed, drive) {
  if (elapsed < 0) return { car: from, bearing: null };
  if (elapsed >= drive) return { car: to, bearing: null };
  if (!road) return { bearing: null };
  const { points, times } = road;
  let seconds = (elapsed / drive) * road.duration;
  for (let i = 0; i < times.length; i++) {
    if (seconds < times[i]) {
      const a = points[i],
        b = points[i + 1];
      const east = (b[1] - a[1]) * Math.cos(((a[0] + b[0]) * Math.PI) / 360);
      return {
        car: pointAt(a, b, seconds / times[i]),
        bearing: (Math.atan2(east, b[0] - a[0]) * 180) / Math.PI,
      };
    }
    seconds -= times[i];
  }
  return { car: points.at(-1), bearing: null };
}
const pointAt = (a, b, t) => a.map((v, i) => v + (b[i] - v) * Math.min(1, Math.max(0, t)));
const picked = (o) => o.pickupAt || o.deliveredAt || o.firstPickupAt || 0;
export function groups(rows) {
  const batches = [];
  for (const order of [...rows].sort((a, b) => picked(a) - picked(b))) {
    const batch = batches.at(-1);
    if (
      order.pickupAt &&
      batch?.[0].pickupAt &&
      order.pickupAt - batch[0].pickupAt <= 2 * minute &&
      !batch.some((o) => o.deliveredAt && o.deliveredAt <= order.pickupAt)
    )
      batch.push(order);
    else batches.push([order]);
  }
  return batches.reverse();
}
function lastTrip(rows) {
  // Overlapping pickup-to-delivery intervals keep completed stops on a multi-stop trip.
  const sorted = [...rows].sort((a, b) => picked(a) - picked(b));
  let end = 0,
    trip = [];
  for (const o of sorted) {
    if (picked(o) >= end) trip = [];
    trip.push(o);
    end = Math.max(end, o.s === delivery ? Infinity : o.deliveredAt || picked(o));
  }
  return trip;
}
// Collect directed legs only for live trips and individual active order previews.
export function roadPairs(data) {
  const pairs = new Map();
  const add = (a, b) => {
    if (needsRoad(a, b)) pairs.set(roadKey(a, b), [a, b]);
  };
  const orders = data.orders.map((o) => normalize(o, data.asOf));
  for (const o of orders) if (isActive(o)) add(cafe, o.point);
  for (const c of data.couriers) {
    const trip = lastTrip(orders.filter((o) => o.courierId === c.id && o.s !== timedOut));
    const pending = trip.filter((o) => o.s === delivery);
    const done = trip.filter((o) => o.s === delivered).sort((a, b) => a.deliveredAt - b.deliveredAt);
    if (!pending.length && !(done.at(-1)?.deliveredAt > data.asOf - 90 * minute)) continue;
    let from = cafe;
    for (const o of done) {
      add(from, o.point);
      from = o.point;
    }
    if (!pending.length) add(from, cafe);
    // Deadlines can change the next stop between refreshes.
    for (const o of pending) {
      add(from, o.point);
      add(o.point, cafe);
      for (const other of pending) add(o.point, other.point);
    }
  }
  return pairs;
}

export function forecast(rows, now, stale = false, roads = {}) {
  const trip = lastTrip(rows.filter((o) => o.s !== timedOut));
  const pending = trip.filter((o) => o.s === delivery);
  const done = trip.filter((o) => o.s === delivered).sort((a, b) => a.deliveredAt - b.deliveredAt);
  const last = done.at(-1);
  const returning = !pending.length;
  const idle = { busy: false, home: 0, leg: [] };
  const unknown = {
    busy: true,
    home: null,
    leg: [...done, ...pending],
    next: pending[0],
    returning,
    completed: done.length,
  };
  if (stale) return { ...unknown, leg: [], stale: true };
  if (!trip.length) return idle;
  const event = last?.deliveredAt || Math.max(...trip.map(picked));
  if (
    returning &&
    (!last?.deliveredAt ||
      now - event >= 90 * minute ||
      rows.some((o) => o.s === timedOut && picked(o) >= event))
  )
    return idle;
  if (!event || pending.some((o) => !o.point) || (last && (!last.deliveredAt || !last.point))) return unknown;
  const origin = last?.point || cafe;
  if (returning && distance(origin, cafe) < 0.035) return idle;
  const remaining = [...pending],
    leg = [...done];
  let at = event,
    from = origin,
    first;
  while (true) {
    const urgent = (o) => (o.deadline && o.deadline <= at + 10 * minute ? o.deadline : Infinity);
    remaining.sort(
      (a, b) => urgent(a) - urgent(b) || distance(from, a.point) - distance(from, b.point) || a.id - b.id,
    );
    const stop = remaining.shift(),
      to = stop?.point || cafe;
    const departure = at + (from === cafe ? 0 : walkToCar);
    const road = roads[roadKey(from, to)];
    const drive = travel(from, to, departure, from === cafe, road);
    const arrival = departure + drive + (stop ? walkToCustomer : 0);
    first ??= { departure, drive, arrival, to, stop, road };
    if (!stop) {
      at = arrival;
      break;
    }
    leg.push(stop);
    // Keep an unconfirmed courier at the current stop until a real handover.
    at = Math.max(arrival, now);
    from = to;
  }
  if (returning && at <= now) return idle;
  const progress = Math.min(1, Math.max(0, (now - event) / Math.max(first.arrival - event, 1)));
  const paths = [];
  let incomplete = false;
  from = cafe;
  for (const to of [...leg.map((o) => o.point), cafe]) {
    const road = roads[roadKey(from, to)];
    if (road) paths.push(road.points);
    else if (!from || !to || needsRoad(from, to)) incomplete = true;
    from = to;
  }
  return {
    busy: true,
    returning,
    leg,
    next: first.stop,
    completed: done.length,
    paths,
    incomplete,
    ...roadPosition(first.road, origin, first.to, now - first.departure, first.drive),
    eta: Math.max(0, Math.ceil((first.arrival - now) / minute)),
    home: Math.ceil((at - now) / minute),
    homeAt: at,
    pct: (100 * (done.length + progress)) / (leg.length + 1),
  };
}
export function buildModel(data, since, now) {
  const orders = data.orders.map((o) => normalize(o, now));
  const stale = data.stale || now - Math.min(data.cheUpdatedAt, data.telegramUpdatedAt) > 3 * minute;
  const people = data.couriers.map((c, i) => {
    const rows = orders.filter((o) => o.courierId === c.id);
    const counted = rows.filter((o) => o.counted && (!since || o.firstPickupAt >= since));
    const total = Number(counted.reduce((n, o) => n + (o.factor ?? 0), 0).toFixed(3));
    const first = c.name.split(" ")[0];
    const label = data.couriers.some((other) => other.id !== c.id && other.name.split(" ")[0] === first)
      ? c.name
      : first;
    return {
      ...c,
      i,
      label,
      initials: c.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase(),
      rows: counted,
      total,
      missing: counted.some((o) => o.factor == null),
      ...forecast(rows, now, stale, data.roads),
    };
  });
  return { orders, people, stale, now, free: orders.filter((o) => !o.courierId && o.s < delivery).length };
}
