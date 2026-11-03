/// <reference path="../pb_data/types.d.ts" />
/**
 * Launchpad schema.
 *
 * users    - built-in auth collection + `is_admin` flag. No public sign-up.
 * folders  - parent = null  -> top-level category (left menu)
 *            parent = <id>  -> sub-folder
 *            root          -> the top-level category this folder lives in (set by pb_hooks)
 *            viewers       -> users allowed to view a top-level category
 * links    - quick links inside a folder; root is set by pb_hooks.
 *
 * Permission model: admins see/edit everything. Other users can only VIEW
 * categories they are listed in (and everything inside them).
 */
migrate((app) => {
  const AUTHED = '@request.auth.id != ""';
  const ADMIN = AUTHED + ' && @request.auth.is_admin = true';

  // ---------------------------------------------------------------- users
  const users = app.findCollectionByNameOrId("users");
  if (!users.fields.getByName("is_admin")) {
    users.fields.add(new BoolField({ name: "is_admin" }));
  }
  const pw = users.fields.getByName("password");
  if (pw) pw.min = 10;

  users.listRule = AUTHED + " && (id = @request.auth.id || @request.auth.is_admin = true)";
  users.viewRule = users.listRule;
  users.createRule = ADMIN; // no self-registration
  // Users may edit their own name/password, but never their admin flag or email.
  users.updateRule =
    ADMIN +
    " || (id = @request.auth.id && @request.body.is_admin:changed = false && @request.body.email:changed = false && @request.body.verified:changed = false)";
  users.deleteRule = ADMIN + " && id != @request.auth.id";
  users.manageRule = ADMIN; // lets app admins reset other users' passwords
  app.save(users);

  // --------------------------------------------------------------- shared
  const image = (name) => ({
    type: "file",
    name: name,
    maxSelect: 1,
    maxSize: 2 * 1024 * 1024,
    mimeTypes: ["image/png", "image/jpeg", "image/webp", "image/gif"], // no SVG (script risk)
    thumbs: ["0x160"],
    protected: true,
  });
  const autodates = [
    { type: "autodate", name: "created", onCreate: true, onUpdate: false },
    { type: "autodate", name: "updated", onCreate: true, onUpdate: true },
  ];

  // -------------------------------------------------------------- folders
  let folders = new Collection({
    type: "base",
    name: "folders",
    // rules are set below once the self-relations exist
    fields: [
      { type: "text", name: "name", required: true, min: 1, max: 100 },
      { type: "number", name: "sort", onlyInt: true },
      { type: "relation", name: "viewers", collectionId: users.id, maxSelect: 5000, cascadeDelete: false },
      image("thumbnail"),
    ].concat(autodates),
  });
  app.save(folders);

  folders = app.findCollectionByNameOrId("folders");
  folders.fields.add(new RelationField({ name: "parent", collectionId: folders.id, maxSelect: 1, cascadeDelete: true }));
  folders.fields.add(new RelationField({ name: "root", collectionId: folders.id, maxSelect: 1, cascadeDelete: true }));

  const VIEW_FOLDER =
    AUTHED + " && (@request.auth.is_admin = true || viewers.id ?= @request.auth.id || root.viewers.id ?= @request.auth.id)";
  folders.listRule = VIEW_FOLDER;
  folders.viewRule = VIEW_FOLDER;
  folders.createRule = ADMIN;
  folders.updateRule = ADMIN;
  folders.deleteRule = ADMIN;
  folders.indexes = [
    "CREATE INDEX idx_folders_parent ON folders (parent)",
    "CREATE INDEX idx_folders_root ON folders (root)",
  ];
  app.save(folders);

  // ---------------------------------------------------------------- links
  const VIEW_LINK = AUTHED + " && (@request.auth.is_admin = true || root.viewers.id ?= @request.auth.id)";
  const links = new Collection({
    type: "base",
    name: "links",
    listRule: VIEW_LINK,
    viewRule: VIEW_LINK,
    createRule: ADMIN,
    updateRule: ADMIN,
    deleteRule: ADMIN,
    fields: [
      { type: "text", name: "title", required: true, min: 1, max: 100 },
      // Only http(s) URLs are accepted (blocks javascript: and data: links).
      { type: "text", name: "url", required: true, max: 2048, pattern: "^https?://[^\\s]+$" },
      { type: "relation", name: "folder", required: true, collectionId: folders.id, maxSelect: 1, cascadeDelete: true },
      { type: "relation", name: "root", collectionId: folders.id, maxSelect: 1, cascadeDelete: true },
      { type: "bool", name: "same_tab" },
      { type: "number", name: "sort", onlyInt: true },
      image("thumbnail"),
    ].concat(autodates),
    indexes: [
      "CREATE INDEX idx_links_folder ON links (folder)",
      "CREATE INDEX idx_links_root ON links (root)",
    ],
  });
  app.save(links);

  // ------------------------------------------------------------- settings
  const settings = app.settings();
  settings.meta.appName = "Launchpad";
  settings.rateLimits.enabled = true; // throttles login attempts and API abuse
  app.save(settings);
}, (app) => {
  for (const name of ["links", "folders"]) {
    try {
      app.delete(app.findCollectionByNameOrId(name));
    } catch (_) {}
  }
  try {
    const users = app.findCollectionByNameOrId("users");
    users.fields.removeByName("is_admin");
    app.save(users);
  } catch (_) {}
});
