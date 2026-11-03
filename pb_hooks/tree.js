/// <reference path="../pb_data/types.d.ts" />
// Helpers that keep every folder and link pointed at its top-level category ("root"),
// which is what the permission rules check.

function rootOfFolder(app, folderId) {
  if (!folderId) return "";
  const f = app.findRecordById("folders", folderId);
  return f.getString("root") || f.id;
}

function assignFolderRoot(app, record) {
  const parent = record.getString("parent");
  if (parent && parent === record.id) {
    throw new BadRequestError("A folder can't be placed inside itself.");
  }
  record.set("root", parent ? rootOfFolder(app, parent) : "");
}

function assignLinkRoot(app, record) {
  record.set("root", rootOfFolder(app, record.getString("folder")));
}

function assertNoCycle(app, record) {
  let cur = record.getString("parent");
  let guard = 0;
  while (cur && guard++ < 1000) {
    if (cur === record.id) {
      throw new BadRequestError("A folder can't be moved into one of its own sub-folders.");
    }
    cur = app.findRecordById("folders", cur).getString("parent");
  }
}

// Re-save direct children so their hooks recompute "root" (recurses down the tree).
function propagate(app, record) {
  const kids = app.findRecordsByFilter("folders", "parent = {:id}", "", 0, 0, { id: record.id });
  for (const k of kids) app.save(k);
  const links = app.findRecordsByFilter("links", "folder = {:id}", "", 0, 0, { id: record.id });
  for (const l of links) app.save(l);
}

module.exports = { assignFolderRoot, assignLinkRoot, assertNoCycle, propagate };
