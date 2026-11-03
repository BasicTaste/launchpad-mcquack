/// <reference path="../pb_data/types.d.ts" />
/**
 * Creates the first Launchpad admin from environment variables (first start only):
 *   LP_ADMIN_EMAIL, LP_ADMIN_PASSWORD (10+ characters)
 * If they're not set, create the first admin from the PocketBase dashboard (/_/)
 * by adding a user in the "users" collection and ticking "is_admin".
 */
migrate((app) => {
  const email = ($os.getenv("LP_ADMIN_EMAIL") || "").trim();
  const password = $os.getenv("LP_ADMIN_PASSWORD") || "";
  if (!email || !password) return;

  try {
    app.findAuthRecordByEmail("users", email);
    return; // already exists
  } catch (_) {}

  const record = new Record(app.findCollectionByNameOrId("users"));
  record.set("email", email);
  record.set("name", "Administrator");
  record.set("password", password);
  record.set("verified", true);
  record.set("is_admin", true);
  app.save(record);
});
