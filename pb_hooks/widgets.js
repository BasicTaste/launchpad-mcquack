/// <reference path="../pb_data/types.d.ts" />
// Server-side data for the right-hand widgets. The browser never contacts
// third-party sites for this data; PocketBase fetches it, caches it, and returns clean JSON.

const TTL_MS = 15 * 60 * 1000; // refresh at most every 15 minutes
const UA = "Launchpad/1.0 (intranet dashboard)";

// ------------------------------------------------------------------ helpers
const NAMED = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", hellip: "…", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“" };

function decodeEntities(s) {
  return String(s).replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi, function (m, e) {
    if (e[0] === "#") {
      const code = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      if (!isFinite(code) || code <= 0 || code > 0x10ffff) return "";
      try { return String.fromCodePoint(code); } catch (_) { return ""; }
    }
    const v = NAMED[e.toLowerCase()];
    return v === undefined ? m : v;
  });
}

function unCdata(s) {
  return String(s || "").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");
}

function cleanText(s) {
  let t = unCdata(s);
  t = decodeEntities(t);                // some feeds entity-encode their HTML
  t = t.replace(/<[^>]*>/g, " ");       // strip tags
  t = decodeEntities(t);                // and some double-encode
  return t.replace(/\s+/g, " ").trim();
}

function escapeRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }

function tagInner(block, name) {
  const re = new RegExp("<" + escapeRe(name) + "(?:\\s[^>]*)?>([\\s\\S]*?)</" + escapeRe(name) + ">", "i");
  const m = block.match(re);
  return m ? m[1] : "";
}

function tagsAttrs(block, name) {
  const re = new RegExp("<" + escapeRe(name) + "(\\s[^>]*)?/?>", "gi");
  const out = [];
  let m;
  while ((m = re.exec(block)) !== null) {
    const attrs = {};
    const ar = /([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
    let a;
    while ((a = ar.exec(m[1] || "")) !== null) attrs[a[1].toLowerCase()] = decodeEntities(a[2] !== undefined ? a[2] : a[3]);
    out.push(attrs);
    if (out.length > 50) break;
  }
  return out;
}

const isHttp = (u) => /^https?:\/\/\S+$/i.test(u || "");
const isHttps = (u) => /^https:\/\/\S+$/i.test(u || "");

function toIso(s) {
  const t = Date.parse(cleanText(s));
  return isFinite(t) ? new Date(t).toISOString() : "";
}

function findImage(block) {
  for (const a of tagsAttrs(block, "media:thumbnail")) if (isHttps(a.url)) return a.url;
  for (const a of tagsAttrs(block, "media:content")) {
    if (isHttps(a.url) && (a.medium === "image" || /^image\//.test(a.type || "") || /\.(jpe?g|png|gif|webp)(\?|$)/i.test(a.url))) return a.url;
  }
  for (const a of tagsAttrs(block, "enclosure")) if (isHttps(a.url) && /^image\//.test(a.type || "")) return a.url;
  const html = decodeEntities(unCdata(tagInner(block, "content:encoded") || tagInner(block, "description") || tagInner(block, "content")));
  const m = html.match(/<img[^>]+src\s*=\s*["']([^"']+)["']/i);
  return m && isHttps(m[1]) ? m[1] : "";
}

// ------------------------------------------------------------------- RSS
function parseFeed(xml, limit) {
  xml = String(xml || "");
  const max = Math.min(Math.max(parseInt(limit, 10) || 6, 1), 20);
  const isAtom = /<feed[\s>]/i.test(xml) && !/<rss[\s>]/i.test(xml);
  const itemRe = isAtom ? /<entry[\s>][\s\S]*?<\/entry>/gi : /<item[\s>][\s\S]*?<\/item>/gi;
  const firstItem = xml.search(isAtom ? /<entry[\s>]/i : /<item[\s>]/i);
  const head = firstItem > 0 ? xml.slice(0, firstItem) : xml;
  const feedTitle = cleanText(tagInner(head, "title"));

  const items = [];
  let m;
  while ((m = itemRe.exec(xml)) !== null && items.length < max) {
    const b = m[0];
    const title = cleanText(tagInner(b, "title"));
    let link = cleanText(tagInner(b, "link"));
    if (!isHttp(link)) {
      link = "";
      for (const a of tagsAttrs(b, "link")) {
        if (isHttp(a.href) && (!a.rel || a.rel === "alternate")) { link = a.href; break; }
      }
    }
    if (!isHttp(link)) {
      const guid = cleanText(tagInner(b, "guid"));
      if (isHttp(guid)) link = guid;
    }
    if (!title || !isHttp(link)) continue;
    items.push({
      title: title.slice(0, 300),
      link: link,
      date: toIso(tagInner(b, "pubDate") || tagInner(b, "published") || tagInner(b, "updated") || tagInner(b, "dc:date")),
      source: cleanText(tagInner(b, "source")).slice(0, 80),
      image: findImage(b),
    });
  }
  return { feedTitle: feedTitle.slice(0, 120), items: items };
}

function fetchRss(cfg) {
  if (!isHttp(cfg.url)) throw new BadRequestError("This widget needs a feed URL that starts with http:// or https://.");
  const res = $http.send({
    url: cfg.url,
    method: "GET",
    timeout: 10,
    headers: { "User-Agent": UA, "Accept": "application/rss+xml, application/atom+xml, application/xml;q=0.9, text/xml;q=0.8, */*;q=0.5" },
  });
  if (res.statusCode < 200 || res.statusCode >= 300) throw new Error("Feed returned HTTP " + res.statusCode);
  const parsed = parseFeed(res.raw, cfg.limit);
  if (cfg.images === false) parsed.items.forEach((i) => { i.image = ""; });
  return parsed;
}

// --------------------------------------------------------------- weather
function fetchWeather(cfg) {
  const lat = Number(cfg.lat), lon = Number(cfg.lon);
  if (!isFinite(lat) || !isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
    throw new BadRequestError("Pick a location for this weather widget.");
  }
  const units = cfg.units === "c" ? "c" : "f";
  const url = "https://api.open-meteo.com/v1/forecast" +
    "?latitude=" + lat.toFixed(4) + "&longitude=" + lon.toFixed(4) +
    "&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,is_day,wind_speed_10m" +
    "&daily=weather_code,temperature_2m_max,temperature_2m_min" +
    "&timezone=auto&forecast_days=5" +
    (units === "f" ? "&temperature_unit=fahrenheit&wind_speed_unit=mph" : "&wind_speed_unit=kmh");
  const res = $http.send({ url: url, method: "GET", timeout: 10, headers: { "User-Agent": UA } });
  if (res.statusCode !== 200 || !res.json) throw new Error("Weather service returned HTTP " + res.statusCode);
  return normalizeWeather(res.json, cfg, units);
}

function normalizeWeather(j, cfg, units) {
  const c = j.current || {};
  const d = j.daily || {};
  const days = [];
  const n = (d.time || []).length;
  for (let i = 0; i < n && i < 5; i++) {
    days.push({
      date: d.time[i],
      code: Number(d.weather_code[i]),
      max: Math.round(Number(d.temperature_2m_max[i])),
      min: Math.round(Number(d.temperature_2m_min[i])),
    });
  }
  return {
    location: String(cfg.name || "").slice(0, 100),
    units: units,
    current: {
      temp: Math.round(Number(c.temperature_2m)),
      feels: Math.round(Number(c.apparent_temperature)),
      humidity: Math.round(Number(c.relative_humidity_2m)),
      wind: Math.round(Number(c.wind_speed_10m)),
      code: Number(c.weather_code),
      isDay: Number(c.is_day) === 1,
    },
    days: days,
  };
}

// ------------------------------------------------------------- dispatcher
function readConfig(rec) {
  try {
    const raw = rec.getString("config");
    const v = raw ? JSON.parse(raw) : {};
    return v && typeof v === "object" ? v : {};
  } catch (_) {
    return {};
  }
}

function widgetData(app, rec, force) {
  const key = "lp:widget:" + rec.id + ":" + rec.getString("updated");
  const store = app.store();
  let cached = null;
  try { const s = store.get(key); cached = s ? JSON.parse(s) : null; } catch (_) { cached = null; }
  if (cached && !force && Date.now() - cached.at < TTL_MS) return cached;

  const cfg = readConfig(rec);
  const type = rec.getString("type");
  try {
    const data = type === "weather" ? fetchWeather(cfg) : fetchRss(cfg);
    const out = { at: Date.now(), type: type, data: data };
    try { store.set(key, JSON.stringify(out)); } catch (_) {}
    return out;
  } catch (err) {
    if (cached) { cached.stale = true; return cached; }
    app.logger().warn("Launchpad widget fetch failed", "widget", rec.id, "error", String(err));
    if (err && err.status === 400) throw err;
    throw new BadRequestError("Couldn't load this widget right now. Check its settings or try again later.");
  }
}

function geocode(q) {
  // "Springfield, TN" -> search "Springfield"; the user picks from the list
  const name = String(q || "").split(",")[0].trim().slice(0, 80);
  if (name.length < 2) return [];
  const res = $http.send({
    url: "https://geocoding-api.open-meteo.com/v1/search?count=8&language=en&format=json&name=" + encodeURIComponent(name),
    method: "GET",
    timeout: 10,
    headers: { "User-Agent": UA },
  });
  if (res.statusCode !== 200 || !res.json) return [];
  return (res.json.results || []).map((r) => ({
    name: String(r.name || ""),
    region: [r.admin1, r.country_code].filter(Boolean).join(", "),
    lat: Number(r.latitude),
    lon: Number(r.longitude),
  }));
}

module.exports = { widgetData, geocode, parseFeed, normalizeWeather, cleanText };
