// Trenutni vjetar s postaje INOVAR35 (Weather Underground). Ključ je u postavci WU_API_KEY na Azureu, nikad u kodu.
const STATION = "INOVAR35", TTL = 60e3, MAX_AGE = 30 * 60e3;
let cache = { at: 0, body: { ok: false } }, pending = null;
const num = (v) => (typeof v === "number" && Number.isFinite(v) ? v : null);
const kt = (kmh) => (num(kmh) === null ? null : Math.round(kmh / 1.852));

async function load(log) {
  const key = process.env.WU_API_KEY;
  if (!key) return { ok: false };
  try {
    const r = await fetch(`https://api.weather.com/v2/pws/observations/current?stationId=${STATION}&format=json&units=m&numericPrecision=decimal&apiKey=${encodeURIComponent(key)}`, { signal: AbortSignal.timeout(6000) });
    if (r.status !== 200) { log(`postaja: HTTP ${r.status}`); return { ok: false }; }
    const o = (await r.json()).observations?.[0], m = o?.metric, speed = kt(m?.windSpeed), dir = num(o?.winddir), time = Date.parse(o?.obsTimeUtc);
    if (speed === null || (dir === null && speed > 0) || !(Date.now() - time < MAX_AGE)) return { ok: false };
    return { ok: true, dir, kt: speed, gust: kt(m.windGust), temp: num(m.temp), time: new Date(time).toISOString() };
  } catch (e) { log(`postaja: ${e.name}`); return { ok: false }; }
}

module.exports = async function (context) {
  if (Date.now() - cache.at > TTL) {
    pending ??= load((t) => context.log(t)).then((body) => { cache = { at: Date.now(), body }; }).finally(() => { pending = null; });
    await pending;
  }
  context.res = { status: 200, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }, body: JSON.stringify(cache.body) };
};
