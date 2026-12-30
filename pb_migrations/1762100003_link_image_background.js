/// <reference path="../pb_data/types.d.ts" />
/** Adds a per-link background choice for uploaded thumbnail images. */
migrate((app) => {
  const links = app.findCollectionByNameOrId("links");
  if (!links.fields.getByName("image_background")) {
    links.fields.add(new SelectField({
      name: "image_background",
      maxSelect: 1,
      values: ["white", "black"],
    }));
    app.save(links);
  }
}, (app) => {
  try {
    const links = app.findCollectionByNameOrId("links");
    links.fields.removeByName("image_background");
    app.save(links);
  } catch (_) {}
});
