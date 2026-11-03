/// <reference path="../pb_data/types.d.ts" />
/**
 * widgets   - right-hand column cards (weather, RSS news). Admin-managed, visible to all signed-in users.
 *             config (JSON):
 *               weather: { name, lat, lon, units: "f"|"c" }
 *               rss:     { url, limit, images }
 * favorites - per-user starred links. Users only ever see their own.
 */
migrate((app) => {
  const AUTHED = '@request.auth.id != ""';
  const ADMIN = AUTHED + " && @request.auth.is_admin = true";
  const users = app.findCollectionByNameOrId("users");
  const links = app.findCollectionByNameOrId("links");

  const widgets = new Collection({
    type: "base",
    name: "widgets",
    listRule: AUTHED + " && (enabled = true || @request.auth.is_admin = true)",
    viewRule: AUTHED + " && (enabled = true || @request.auth.is_admin = true)",
    createRule: ADMIN,
    updateRule: ADMIN,
    deleteRule: ADMIN,
    fields: [
      { type: "select", name: "type", required: true, maxSelect: 1, values: ["weather", "rss"] },
      { type: "text", name: "title", max: 100 },
      { type: "json", name: "config", maxSize: 20000 },
      { type: "bool", name: "enabled" },
      { type: "number", name: "sort", onlyInt: true },
      { type: "autodate", name: "created", onCreate: true, onUpdate: false },
      { type: "autodate", name: "updated", onCreate: true, onUpdate: true },
    ],
  });
  app.save(widgets);

  const OWN = AUTHED + " && user = @request.auth.id";
  const favorites = new Collection({
    type: "base",
    name: "favorites",
    listRule: OWN,
    viewRule: OWN,
    createRule: AUTHED + " && @request.body.user = @request.auth.id",
    updateRule: null,
    deleteRule: OWN,
    fields: [
      { type: "relation", name: "user", required: true, collectionId: users.id, maxSelect: 1, cascadeDelete: true },
      { type: "relation", name: "link", required: true, collectionId: links.id, maxSelect: 1, cascadeDelete: true },
      { type: "autodate", name: "created", onCreate: true, onUpdate: false },
    ],
    indexes: ["CREATE UNIQUE INDEX idx_favorites_user_link ON favorites (user, link)"],
  });
  app.save(favorites);
}, (app) => {
  for (const name of ["favorites", "widgets"]) {
    try { app.delete(app.findCollectionByNameOrId(name)); } catch (_) {}
  }
});
