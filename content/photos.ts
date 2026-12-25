/**
 * Stand-in photos from Unsplash (free licence).
 * To use your own: put the file in /public/photos, set `file`, and delete the `remote` line.
 * `file` is a smaller local copy that shows instantly. `remote` is the full-size version that replaces it.
 * Photos named banana* come from the GR Group x Marslite catalogues.
 */
const u = (id: string, crop = "") => `https://images.unsplash.com/photo-${id}?q=85&fm=jpg&fit=crop${crop}&w=2400&h=1240`;

export type Photo = { file: string; remote?: string; alt: string };

export const photos = {
  wake: { file: "/photos/wake.jpg", remote: u("1585713181935-d5f622cc2415"), alt: "Container ship under way, seen from above" },
  outbound: { file: "/photos/outbound.jpg", remote: u("1724597500306-a4cbb7d1324e", "&rect=0,464,4022,2078"), alt: "Container ship on bright blue water, seen from above" },
  ship: { file: "/photos/ship.jpg", remote: u("1613690399151-65ea69478674"), alt: "Loaded container ship with a tug alongside" },
  sunset: { file: "/photos/sunset.jpg", remote: u("1568347877321-f8935c7dc5a3"), alt: "Cargo ship heading out to open sea at sunset" },
  cranes: { file: "/photos/cranes.jpg", remote: u("1769144256207-bc4bb75b29db"), alt: "Containers being loaded at a quay" },
  husks: { file: "/photos/husks.jpg", remote: u("1767380009565-52c573e16288"), alt: "Coconut husks packed close together" },
  bales: { file: "/photos/bales.jpg", remote: u("1783068323730-512f8c2d7351", "&crop=bottom"), alt: "Bales of coir fibre stacked in a store" },
  braid: { file: "/photos/braid.jpg", remote: u("1771205867898-497f6a8e9fff"), alt: "Thick braided ropes" },
  twist: { file: "/photos/twist.jpg", remote: u("1712928058036-55864bf79511"), alt: "Twisted natural rope" },
  jute: { file: "/photos/jute.jpg", remote: u("1643139880204-61fc328ca4aa"), alt: "Close view of woven golden fibre" },
  palms: { file: "/photos/palms.jpg", remote: u("1619873068038-b25550eeff69"), alt: "Coconut palms from above" },
  backwater: { file: "/photos/backwater.jpg", remote: u("1774800390341-4952b87881e7"), alt: "Boat on a canal between coconut palms" },
  leaves: { file: "/photos/leaves.jpg", remote: u("1538448728514-b19826b97c9c"), alt: "Banana leaves, close up" },
  bananaCut: { file: "/photos/banana-cut.jpg", alt: "Hands cutting a banana stem with a curved knife" },
  bananaDraw: { file: "/photos/banana-draw.jpg", alt: "Wet banana fibre pulled over a trough" },
  bananaDry: { file: "/photos/banana-dry.jpg", alt: "Skeins of pale fibre drying on a rail" },
  bananaGrade: { file: "/photos/banana-grade.jpg", alt: "A hand fanning out dry strands of fibre" },
  bananaLoom: { file: "/photos/banana-loom.jpg", alt: "Hands weaving banana fibre on a wooden loom" },
  bananaPack: { file: "/photos/banana-pack.jpg", alt: "Orders packed in card and paper, tied with twine" },
  bananaWeave: { file: "/photos/banana-weave.jpg", alt: "Plaited banana fibre, close up" },
  weave: { file: "/photos/weave.jpg", remote: u("1643766882273-335aae5a9309"), alt: "Yarn being woven on a warp" },
  cotton: { file: "/photos/cotton.jpg", remote: u("1770122985578-0fc7023eb6e8"), alt: "Raw cotton" },
  loom: { file: "/photos/loom.jpg", alt: "Hands guiding cloth on a loom" },
} satisfies Record<string, Photo>;
export type PhotoId = keyof typeof photos;
