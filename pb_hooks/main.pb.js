/// <reference path="../pb_data/types.d.ts" />
// Note: PocketBase runs each handler in its own isolated context, so helpers
// must be require()'d inside the handler.

// ---- keep "root" (the top-level category) correct for folders ------------
onRecordCreate((e) => {
  require(`${__hooks}/tree.js`).assignFolderRoot(e.app, e.record);
  e.next();
}, "folders");

onRecordUpdate((e) => {
  const tree = require(`${__hooks}/tree.js`);
  const before = e.record.original();
  if (e.record.getString("parent") !== before.getString("parent")) {
    tree.assertNoCycle(e.app, e.record);
  }
  tree.assignFolderRoot(e.app, e.record);
  const rootChanged = e.record.getString("root") !== before.getString("root");
  e.next();
  if (rootChanged) tree.propagate(e.app, e.record);
}, "folders");

// ---- ...and for links ------------------------------------------------------
onRecordCreate((e) => {
  require(`${__hooks}/tree.js`).assignLinkRoot(e.app, e.record);
  e.next();
}, "links");

onRecordUpdate((e) => {
  require(`${__hooks}/tree.js`).assignLinkRoot(e.app, e.record);
  e.next();
}, "links");

// ---- widget data (weather / RSS), fetched and cached server-side ------------
routerAdd("GET", "/api/launchpad/widgets/{id}", (e) => {
  const w = require(`${__hooks}/widgets.js`);
  let rec;
  try {
    rec = e.app.findRecordById("widgets", e.request.pathValue("id"));
  } catch (_) {
    throw new NotFoundError("Widget not found.");
  }
  const admin = !!(e.auth && e.auth.getBool("is_admin"));
  if (!rec.getBool("enabled") && !admin) throw new NotFoundError("Widget not found.");
  const force = admin && e.request.url.query().get("refresh") === "1";
  return e.json(200, w.widgetData(e.app, rec, force));
}, $apis.requireAuth("users"));

// Location search for the weather widget editor (admins only).
routerAdd("GET", "/api/launchpad/geocode", (e) => {
  if (!e.auth || !e.auth.getBool("is_admin")) throw new ForbiddenError("Admins only.");
  const w = require(`${__hooks}/widgets.js`);
  try {
    return e.json(200, { results: w.geocode(e.request.url.query().get("q")) });
  } catch (err) {
    e.app.logger().warn("Launchpad geocode failed", "error", String(err));
    throw new BadRequestError("Location search is unavailable. Check that the server can reach the internet.");
  }
}, $apis.requireAuth("users"));

// ---- security headers ------------------------------------------------------
routerUse((e) => {
  const h = e.response.header();
  h.set("X-Content-Type-Options", "nosniff");
  h.set("X-Frame-Options", "DENY");
  h.set("Referrer-Policy", "same-origin");
  h.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");

  const path = e.request.url.path || "";
  // Strict CSP for the Launchpad UI (the PocketBase dashboard at /_/ manages its own).
  if (!path.startsWith("/_/") && !path.startsWith("/api/")) {
    h.set(
      "Content-Security-Policy",
      "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob: https:; " + // https: = news thumbnails from RSS feeds
        "connect-src 'self'; font-src 'self'; object-src 'none'; base-uri 'self'; " +
        "form-action 'self'; frame-ancestors 'none'"
    );
  }
  return e.next();
});
