/**
 * The made-to-order ranges, taken from the GR Group x Marslite catalogues and the Maison Khara book.
 * Pictures are in /public/range. Descriptions were written for this site.
 * The catalogues' certificates, test results and staff numbers are left out until the company confirms them.
 */
export type Pic = { src: string; w: number; h: number };
export type Piece = { id: string; name: string; group: string; line: string; cloth?: string; pic: Pic };
export type Scene = { title: string; text: string; pic: Pic; focus?: string };
export type Cloth = { name: string; weave: string; gsm: number; gsmText?: string; use: string; line: string; type: "plain" | "twill" | "knit" | "leaf"; tint: string; back: string; silk: number };
export type RangeId = "clothing" | "fabric" | "home" | "interiors";
export type Range = { id: RangeId; name: string; line: string; heading: string; text: string; hero: Pic; tone: string; strip: Pic[]; unit: string };

const pic = (n: string, w: number, h: number): Pic => ({ src: `/range/${n}.jpg`, w, h });

export const clothes: Piece[] = [
  { id: "kaftan", name: "Kaftan", group: "Everyday", line: "Loose, matte and pale as sand, finished by hand.", cloth: "Banana and silk twill, 180 g/m²", pic: pic("kaftan", 896, 1200) },
  { id: "undyed-suit", name: "Undyed suit", group: "Tailoring", line: "Double-breasted and roomy, left in the colour the fibre grew.", cloth: "Banana twill, 420 g/m²", pic: pic("undyed-suit", 896, 1200) },
  { id: "shoulder-gown", name: "Folded shoulder gown", group: "Occasion", line: "A plain ivory column with one large fold at the shoulder.", cloth: "Heavy banana twill, 800 g/m²", pic: pic("shoulder-gown", 870, 1152) },
  { id: "shirt-dress", name: "Printed shirt dress", group: "Everyday", line: "Deep indigo with a small repeat, cut to move.", pic: pic("shirt-dress", 1245, 1600) },
  { id: "achkan", name: "Achkan", group: "Occasion", line: "A long collared coat with slim trousers, for weddings and festivals.", pic: pic("achkan", 1244, 1600) },
  { id: "knit-top", name: "Knit top", group: "Everyday", line: "Soft in the hand and dyed to order.", cloth: "Banana knit, 180 g/m²", pic: pic("knit-top", 896, 1200) },
  { id: "long-coat", name: "Long coat", group: "Tailoring", line: "Structured, warm and nearly to the ankle.", cloth: "Banana twill, 420 g/m²", pic: pic("long-coat", 640, 1200) },
  { id: "leaf-print-dress", name: "Leaf print dress", group: "Everyday", line: "Real leaves are pressed into the cloth, so no two metres match.", cloth: "Botanical print, 80 to 100 g/m²", pic: pic("leaf-print-dress", 896, 1200) },
  { id: "three-piece", name: "Three-piece suit", group: "Tailoring", line: "Charcoal, with a waistcoat and room for a fine knit beneath.", cloth: "Banana twill, 420 g/m²", pic: pic("three-piece", 896, 1200) },
  { id: "bridal", name: "Embroidered bridal gown", group: "Occasion", line: "Full skirt, long sleeves and a matching veil.", pic: pic("bridal", 832, 1069) },
  { id: "courtyard-set", name: "Shirt and wide trousers", group: "Everyday", line: "An open shirt with cropped trousers, for hot afternoons.", cloth: "Banana twill, 150 g/m²", pic: pic("courtyard-set", 896, 1200) },
  { id: "shirt-trousers", name: "Camp shirt and drawstring trousers", group: "Everyday", line: "Short sleeves, soft collar, nothing to iron flat.", cloth: "Banana linen", pic: pic("shirt-trousers", 779, 1600) },
  { id: "ecru-blazer", name: "Ecru blazer", group: "Tailoring", line: "Double-breasted and oversized, over slim black trousers.", cloth: "Banana twill, 420 g/m²", pic: pic("ecru-blazer", 896, 1152) },
  { id: "bias-gown", name: "Bias gown", group: "Occasion", line: "Black, floor length and cut across the grain so it falls close.", cloth: "Banana and silk, 180 g/m²", pic: pic("bias-gown", 896, 1200) },
  { id: "sleeveless-dress", name: "Sleeveless dress", group: "Everyday", line: "One clean line from shoulder to hem.", cloth: "Plain banana weave, 120 g/m²", pic: pic("sleeveless-dress", 896, 1200) },
  { id: "wrap-dress", name: "Wrap dress", group: "Everyday", line: "Long, tied at the waist and easy to pack.", pic: pic("wrap-dress", 832, 1069) },
];

export const homeware: Piece[] = [
  { id: "pendant", name: "Pendant light", group: "Lighting", line: "An open weave that throws its pattern on the wall.", pic: pic("pendant", 1024, 1024) },
  { id: "egg-chair", name: "Hanging chair", group: "Seating", line: "A woven shell with a deep cushion.", pic: pic("egg-chair", 858, 1300) },
  { id: "coasters", name: "Coasters", group: "Table", line: "Coiled flat and bound at the rim.", pic: pic("coasters", 1024, 1024) },
  { id: "handled-baskets", name: "Handled baskets", group: "Storage", line: "A nesting set with leather handles.", pic: pic("handled-baskets", 1024, 1024) },
  { id: "throw", name: "Fringed throw", group: "Soft furnishings", line: "Loosely woven, with a knotted edge.", pic: pic("throw", 1024, 1024) },
  { id: "spiral-light", name: "Spiral light", group: "Lighting", line: "One long ribbon of weave, made for stairwells.", pic: pic("spiral-light", 886, 1300) },
  { id: "tote", name: "Tote bag", group: "Carry", line: "A sturdy weave on rolled leather handles.", pic: pic("tote", 676, 914) },
  { id: "lounge-chair", name: "Lounge chair", group: "Seating", line: "A low woven shell on dark legs.", pic: pic("lounge-chair", 1024, 1024) },
  { id: "bread-basket", name: "Bread basket", group: "Table", line: "Deep, round and tightly coiled.", pic: pic("bread-basket", 1024, 1024) },
  { id: "cushions", name: "Cushion covers", group: "Soft furnishings", line: "Woven stripes in undyed and dark thread.", pic: pic("cushions", 1080, 726) },
  { id: "nesting-baskets", name: "Nesting baskets", group: "Storage", line: "Three sizes with handles cut into the wall.", pic: pic("nesting-baskets", 948, 1300) },
  { id: "rope-pendant", name: "Rope pendant", group: "Lighting", line: "Thick cord coiled into a wide, low shade.", pic: pic("rope-pendant", 1200, 1200) },
  { id: "slippers", name: "Slippers", group: "Carry", line: "Crossed straps on a woven sole.", pic: pic("slippers", 1024, 1024) },
  { id: "hall-runner", name: "Hall runner", group: "Soft furnishings", line: "A long, firm rug, made to the length of the hall.", pic: pic("hall-runner", 1024, 1024) },
  { id: "serving-tray", name: "Serving tray", group: "Table", line: "A wide coil with wooden grips.", pic: pic("serving-tray", 1024, 558) },
  { id: "woven-stool", name: "Woven stool", group: "Seating", line: "A drum in herringbone weave that doubles as a side table.", pic: pic("woven-stool", 1024, 1024) },
  { id: "lidded-box", name: "Lidded box", group: "Storage", line: "Green and natural coils under a fitted lid.", pic: pic("lidded-box", 1024, 1024) },
  { id: "napkin-rings", name: "Napkin rings", group: "Table", line: "A few turns of cord, finished so the end disappears.", pic: pic("napkin-rings", 1024, 1024) },
  { id: "table-lamp", name: "Table lamp", group: "Lighting", line: "A caged globe on a turned base.", pic: pic("table-lamp", 986, 856) },
  { id: "pouches", name: "Zip pouches", group: "Carry", line: "Four sizes, from coins to a night away.", pic: pic("pouches", 1024, 1024) },
  { id: "wall-hanging", name: "Wall hanging", group: "Soft furnishings", line: "A woven landscape on a wooden rod.", pic: pic("wall-hanging", 1024, 1024) },
  { id: "desk-organiser", name: "Desk organiser", group: "Storage", line: "Three woven compartments in a slim frame.", pic: pic("desk-organiser", 1024, 1024) },
  { id: "pouf", name: "Pouf", group: "Seating", line: "A looped, rounded seat, light enough to move.", pic: pic("pouf", 1024, 558) },
  { id: "bed-runner", name: "Bed runner", group: "Soft furnishings", line: "Dark blue with flecks of undyed fibre.", pic: pic("bed-runner", 1024, 1024) },
  { id: "document-sleeve", name: "Document sleeve", group: "Carry", line: "Flat, stiff and closed with one clasp.", pic: pic("document-sleeve", 1024, 1024) },
];

export const scenes: Scene[] = [
  { title: "Wall panels", text: "Woven panels for a single wall or a whole lobby, made to the size of the space.", pic: pic("wall-panels", 1300, 786) },
  { title: "Staircases", text: "Balustrade panels that follow the curve of the stair.", pic: pic("staircase", 1300, 757), focus: "62% 50%" },
  { title: "Headboards", text: "Made to the width of the bed, and lifted off in one move for cleaning.", pic: pic("headboard", 1600, 1009), focus: "40% 50%" },
  { title: "Quieter rooms", text: "Tiles and panels that take the edge off an echo in halls, cafés and meeting rooms.", pic: pic("quiet-wall", 1300, 655), focus: "60% 50%" },
  { title: "Folding screens", text: "They divide a room and still let the daylight through.", pic: pic("screen", 1200, 1200) },
  { title: "Lobby curtains", text: "Plaited cord hung in separate bays, so one can come down for cleaning while the rest stay up.", pic: pic("lobby-curtain", 1131, 1600) },
  { title: "Commissions", text: "For large pieces we begin with a site visit and a hand-woven sample. Drawings follow, then the loom.", pic: pic("commission", 760, 1300), focus: "50% 20%" },
];

export const cloths: Cloth[] = [
  { name: "Musa Luxe Weave", weave: "Plain weave", gsm: 120, use: "Clothing and accessories", line: "The lightest of the plain cloths. Hold it up and the daylight comes through.", type: "plain", tint: "#f1e2c4", back: "#4a2a17", silk: 0.25 },
  { name: "Eco Print", weave: "Printed with real leaves", gsm: 90, gsmText: "80 to 100", use: "Clothing and accessories", line: "Leaves are pressed into the cloth by hand. Every metre comes out different.", type: "leaf", tint: "#f0e4ca", back: "#12301f", silk: 0.12 },
  { name: "Musa Elite 150", weave: "Plain or twill", gsm: 150, use: "Summer tailoring", line: "A soft twill for suits and separates in warm weather.", type: "twill", tint: "#e6d2ab", back: "#5b3a22", silk: 0.15 },
  { name: "Musa Single Jersey", weave: "Banana and cotton knit", gsm: 170, use: "Clothing and decor", line: "Quiet and hard-wearing. Stretches a little and springs back.", type: "knit", tint: "#c4ab80", back: "#0b2b36", silk: 0.05 },
  { name: "Musa Knit 180", weave: "Plain knit", gsm: 180, use: "Summer and travel wear", line: "Soft in the hand, and dyed to the shade you choose.", type: "knit", tint: "#3f9c9e", back: "#10262b", silk: 0.05 },
  { name: "Musa Silken 180", weave: "Banana and silk twill", gsm: 180, use: "Slips, gowns and scarves", line: "Fluid and cool, with a low shine along every fold.", type: "twill", tint: "#dccdb4", back: "#43201c", silk: 1 },
  { name: "Musa Crown 420", weave: "Heavy twill", gsm: 420, use: "Coats, trousers, upholstery", line: "Structured and warm. It keeps the shape you cut.", type: "twill", tint: "#94826c", back: "#1d2a30", silk: 0.03 },
  { name: "Musa Grande 800", weave: "Heavy twill", gsm: 800, use: "Outerwear and home", line: "Dense enough to stand on its own. Watch how little it moves.", type: "twill", tint: "#ead6ac", back: "#33241a", silk: 0.04 },
];

const of = (l: Piece[], ...ids: string[]) => ids.map((i) => l.find((x) => x.id === i)!.pic);

export const ranges: Range[] = [
  { id: "clothing", name: "Clothing", line: "Everyday wear, tailoring and occasion pieces", heading: "Grown in a field, worn anywhere", text: "Banana fibre spins fine enough to wear. These pieces come from Maison Khara, our clothing collection with Marslite.", hero: pic("four-suits", 1243, 1600), tone: "#6b4527", unit: "pieces", strip: of(clothes, "kaftan", "achkan", "shirt-dress", "undyed-suit", "leaf-print-dress", "long-coat", "bridal", "knit-top", "three-piece") },
  { id: "fabric", name: "Fabric", line: "Eight cloths, from sheer to upholstery weight", heading: "Eight cloths from one plant", text: "Sold by the metre, from a cloth you can see through to one that stands up by itself.", hero: pic("draped-cloth", 832, 1069), tone: "#4a2a17", unit: "metres", strip: [pic("draped-cloth", 832, 1069), pic("slip-dress", 896, 1200), pic("jersey", 896, 1200), pic("knit-top", 896, 1200), pic("leaf-print-dress", 896, 1200), pic("long-coat", 640, 1200), pic("bias-gown", 896, 1200)] },
  { id: "home", name: "Home", line: "Lighting, seating, baskets, table and bed", heading: "For every room in the house", text: "Woven, coiled and plaited by hand. Sizes and colours can be changed to suit your order.", hero: pic("egg-chair", 858, 1300), tone: "#12301f", unit: "pieces", strip: of(homeware, "rope-pendant", "egg-chair", "handled-baskets", "napkin-rings", "lounge-chair", "lidded-box", "tote", "throw", "slippers", "pendant") },
  { id: "interiors", name: "Interiors", line: "Walls, screens and pieces for public spaces", heading: "Woven to the size of the building", text: "For architects, hotels and offices. Each piece is drawn, sampled and woven for one space.", hero: pic("commission", 760, 1300), tone: "#0b2b36", unit: "pieces", strip: scenes.map((s) => s.pic).concat(pic("hanging-textile", 1600, 1009)) },
];

export const rangesIntro = { heading: "Wear it, sit on it, build with it", text: "Made to order, and designed with Marslite. Choose a range to look closer.", ready: "Ready to order", readyText: "Our standard pieces. The smallest order is shown with each one.", note: "Pictures are from our catalogues. Every piece is made to order, so yours will vary slightly.", ask: "Ask for a price", next: "Next range" };
