import { cafe, minute, roadKey } from "./orders.js?v=8488daff4a672294";
import { pin, courierMarker, courierPaint, layers } from "./city.js?v=8488daff4a672294";

// Fixed example only. No tiles, geocoding or routing requests for these orders.
export function demoShift() {
  const t = Date.parse("2026-12-17T14:20:00Z"),
    m = minute;
  const couriers = ["Олег В.", "Антон К.", "Илья С.", "Данил Б."].map((name, i) => ({
    name,
    id: ["demo-1", "demo-9", "demo-8", "demo-3"][i],
  }));
  const orders = [],
    roads = {};
  function order(slot, address, status, no, driver, left, factor, ago = 0, done = 0, seconds = 300) {
    const point = [60.037 + no * 0.0004, 30.348 + no * 0.00075],
      at = t - ago * m;
    orders.push({
      orderId: 2075300 + no,
      point,
      address,
      status,
      slot,
      deadline: t + left * m,
      factor,
      ...(driver != null
        ? { courierId: couriers[driver].id, pickupAt: at, firstPickupAt: at, counted: true }
        : {}),
      ...(done ? { deliveredAt: t - done * m } : {}),
    });
    for (const [a, b] of [
      [cafe, point],
      [point, cafe],
    ])
      roads[roadKey(a, b)] = { points: [a, b], duration: seconds, times: [seconds] };
  }
  order(0, "Северный пр-т, 18", "InWay", 12, 1, 24, 10, 9, 0, 170);
  order(0, "пр-т Тореза, 77к1", "Kitchen", 18, null, 38, 15);
  order(0, "Северный пр-т, 20", "Confirmed", 19, null, 74, 10);
  order(1, "ул. Веденеева, 2", "Kitchen", 22, null, 48, 10);
  order(2, "пр-т Науки, 15", "InWay", 23, 2, 36, 15, 7, 0, 340);
  order(1, "Тихорецкий пр-т, 31", "InWay", 24, 3, 56, 10, 6, 0, 485);
  const streets = ["ул. Брянцева, 26", "ул. Верности, 5", "пр-т Художников, 21", "ул. Ушинского, 12"];
  for (let i = 0; i < couriers.length; i++) {
    for (let j = 0; j < (i === 0 ? 4 : 3); j++)
      order(
        0,
        streets[(i + j) % streets.length],
        "Received",
        70 + i * 5 + j,
        i,
        0,
        j === 1 ? 15 : 10,
        105 + j * 38,
        90 + j * 38,
      );
  }
  return { start: t - 380 * m, asOf: t, cheUpdatedAt: t, telegramUpdatedAt: t, couriers, orders, roads };
}

const base =
  '<svg aria-hidden="true" class="streets" viewBox="0 0 400 500" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">' +
  '<defs><pattern id="district" width="97" height="79" patternUnits="userSpaceOnUse" patternTransform="rotate(19)"><path d="M0 0H97V79H0Z" fill="#eceae2"/><path d="M0 79V0H97" fill="none" stroke="#fff" stroke-width="9"/><path d="M48 5v69M3 43H93" stroke="#fdfcf8" stroke-width="2.5"/><path fill="#d9d4ce" d="M10 10h29v5H14v19h-4z M55 11h30v6H55z M30 21h9v16H22v-5h8z M59 24h25v11H59z M12 49h26v6H12z M13 63h25v6H13z M55 50h6v13h19v6H55z M74 50h9v6h-9z"/><path d="M17 18h10v10H17zM64 49h7v11h-7z" fill="#d5e6ca"/></pattern></defs>' +
  '<rect width="400" height="500" fill="url(#district)"/><path fill="#cee4c8" d="M0 0h100L73 85 0 58z M400 146l-55-19-47 107 102 37z M0 325l60 21 117 2 50 22 17 130H0z"/><path d="M-25 375q44 17 78-2T126 382 185 393 246 425 281 424 370 449 440 443" fill="none" stroke="#a3d4ed" stroke-width="9"/>' +
  '<path d="M-10 53L413 204M-10 153L410 302M-5 254L430 412M46 -11L-8 128M250 -20L102 402M375 99L231 515M419 262L331 510M-10 353L412 500M47 426L145 114" fill="none" stroke="#fffcf9" stroke-width="5"/>' +
  '<path d="M-20 312L19 290 76 129 184 169 256 193 420 252M182 -20L77 265 40 315 215 376 399 437M323 -15L256 193 216 300 181 365 200 415 242 511M-10 210L167 270 216 300 420 365M-20 6L415 163" fill="none" stroke="#d3ba8e" stroke-width="9" stroke-linejoin="round"/>' +
  '<path d="M-20 312L19 290 76 129 184 169 256 193 420 252M182 -20L77 265 40 315 215 376 399 437M323 -15L256 193 216 300 181 365 200 415 242 511M-10 210L167 270 216 300 420 365M-20 6L415 163" fill="none" stroke="#fff3c9" stroke-width="7" stroke-linejoin="round"/>' +
  '<g fill="#74736b" stroke="#fff9e6" paint-order="stroke" stroke-width="2.5" font-size="9" font-family="Arial,sans-serif"><text transform="translate(120 94) rotate(20)">проспект Просвещения</text><text transform="translate(39 238) rotate(19)">Северный проспект</text><text transform="translate(228 288) rotate(-70)">Гражданский проспект</text><text transform="translate(64 310) rotate(-58)">проспект Тореза</text><text transform="translate(225 382) rotate(18)">проспект Луначарского</text><text fill="#598351" x="48" y="406">Сосновка</text></g></svg>';

const positions = [
  [49, 31],
  [24, 68],
  [76, 69],
];
const arrows = [null, [59.6, 48, 20], [69, 76, 107], [34, 79, 289]];
function marker([x, y], body, cls = "") {
  return '<div class="marker ' + cls + '" style="left:' + x + "%;top:" + y + '%">' + body + "</div>";
}
export function demoCity(el) {
  function render(view) {
    const focusOrders = view.cluster || view.route?.leg || (view.selected ? [view.selected] : null);
    const color = view.route ? courierPaint(view.route.id).fill : "#277ce9";
    let html = '<div class="basemap" style="filter:' + layers[view.layer][1] + '">' + base + "</div>";
    if (view.route || view.selected) {
      const road =
        'd="M200 415L181 365 216 300 256 193 195 172 196 155" fill="none" stroke-linejoin="round" stroke-linecap="round"';
      html +=
        '<svg aria-hidden="true" class="streets" viewBox="0 0 400 500" preserveAspectRatio="none"><path ' +
        road +
        ' stroke="white" stroke-width="9"/><path ' +
        road +
        ' stroke="' +
        color +
        '" stroke-width="5"/></svg>';
    }
    positions.forEach((point, i) => {
      const group = view.list.filter((o) => o.slot === i);
      if (!group.length) return;
      if (focusOrders)
        group.sort((a, b) => Number(focusOrders.includes(b)) - Number(focusOrders.includes(a)));
      html += marker(point, pin(group, { ...view, focusOrders }), "slot" + i);
    });
    html += marker([50, 83], '<button class="spot"><img src="./che.png" alt="CHE"></button>');
    for (const person of view.drivers) {
      const [x, y, bearing] = arrows[person.i];
      html += marker(
        [x, y],
        courierMarker({ ...person, bearing }, true, !!view.route && person !== view.route),
      );
    }
    el.innerHTML = html;
  }
  return {
    render,
    destroy() {
      el.replaceChildren();
    },
  };
}
