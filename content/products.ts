/**
 * The product range. Facts (colour, use, how it is made, minimum order) come from the company's listing at
 * grexporters.co.in/products.htm. Descriptions were written for this site.
 *
 * `cut` is a picture with its background removed, in /public/products, with its width and height in pixels.
 * `ties` are the points where the thread meets the product, as fractions of the picture: [across, down].
 * `size` makes a product larger or smaller next to the others. 1 is normal.
 */
export type Product = { id: string; name: string; short: string; line: string; cut: { src: string; w: number; h: number }; ties: [number, number][]; size: number; min: number; unit: "pieces" | "kg"; /** Set for lamps, to light them. */ glow?: boolean; facts: [string, string][] };

const cut = (name: string, w: number, h: number) => ({ src: `/products/${name}.webp`, w, h });

export const range = {
  heading: "What a banana plant becomes",
  text: "Each trunk fruits once and is then cut down. The fibre inside it can go on to be any of these.",
  all: "See all products",
  page: { heading: "Made from banana fibre", text: "Made in India, by hand and by machine, from the stem of the banana plant." },
};

export const products: Product[] = [
  { id: "natural-fibre", name: "Natural banana fibre", short: "Natural fibre", line: "The raw strand, in its own brown. Everything else here begins with it.", cut: cut("fibre", 450, 749), ties: [[0.47, 0.03]], size: 1, min: 100, unit: "kg", facts: [["Colour", "Brown"], ["Used for", "Paper making, mats"]] },
  { id: "basket", name: "Banana fibre basket", short: "Basket", line: "Round, finely finished, with two handles to carry it by.", cut: cut("basket", 675, 555), ties: [[0.03, 0.02], [0.94, 0.02]], size: 0.98, min: 100, unit: "pieces", facts: [["Colour", "Brown"], ["Made", "By hand or machine"], ["Used in", "Homes"]] },
  { id: "bag", name: "Handmade banana fibre bag", short: "Bag", line: "A plain rectangular carrier on a pair of handles.", cut: cut("bag", 455, 821), ties: [[0.47, 0.01]], size: 1.05, min: 100, unit: "pieces", facts: [["Colour", "Light brown"], ["Made", "By hand"], ["Size", "Standard"]] },
  { id: "cube-lamp", name: "Cube pendant banana fibre paper lamp", short: "Cube lamp", line: "Switch it on and the strands in the paper show.", cut: cut("lamp", 516, 497), ties: [[0.475, 0.02]], size: 0.86, glow: true, min: 100, unit: "pieces", facts: [["Colour", "Light yellow"], ["Made", "By hand or machine"], ["Used in", "Homes"]] },
  { id: "rug", name: "Handwoven banana fibre rug", short: "Rug", line: "For homes and offices, plain or printed. It washes easily.", cut: cut("rug", 892, 892), ties: [[0.5, 0.01]], size: 1, min: 100, unit: "pieces", facts: [["Colour", "Brown"], ["Made", "On handlooms or by machine"], ["Used in", "Homes, offices"]] },
  { id: "table-runner", name: "Handwoven banana fibre table runner", short: "Table runner", line: "A fringed length for the dining table or the boardroom.", cut: cut("runner", 562, 839), ties: [[0.01, 0.01], [0.99, 0.01]], size: 1, min: 100, unit: "pieces", facts: [["Colour", "Natural brown"], ["Made", "By hand or machine"], ["Used in", "Homes, offices"]] },
  { id: "planter", name: "Banana fibre planter", short: "Planter", line: "A woven jacket for a house plant, with handles for moving it.", cut: cut("planter", 564, 846), ties: [[0.13, 0.66], [0.68, 0.66]], size: 1.12, min: 100, unit: "pieces", facts: [["Colour", "Light yellow"], ["Used for", "Planting"], ["Size", "Standard"]] },
  { id: "wall-mirror", name: "Banana fibre wall mirror", short: "Wall mirror", line: "Round glass in a frame wrapped strand by strand.", cut: cut("mirror", 930, 935), ties: [[0.5, 0.01]], size: 1, min: 100, unit: "pieces", facts: [["Made from", "Banana fibre, glass"], ["Finish", "Uncoated"], ["Used in", "Homes, hotels"]] },
  { id: "tray", name: "Banana fibre tray", short: "Tray", line: "A coiled oval with a raised rim, so nothing slides off.", cut: cut("tray", 792, 532), ties: [[0.1, 0.1], [0.86, 0.36]], size: 1.05, min: 100, unit: "pieces", facts: [["Colour", "Light brown"], ["Used in", "Homes"], ["Size", "Standard"]] },
  { id: "mat", name: "Handwoven banana fibre mat", short: "Mat", line: "Plain weave, fringed ends, rolls up small.", cut: cut("mat", 571, 820), ties: [[0.74, 0.01]], size: 1.02, min: 100, unit: "pieces", facts: [["Colour", "Light brown"], ["Shape", "Rectangle"], ["Used in", "Homes"]] },
  { id: "ceiling-hanging", name: "Banana fibre ceiling hanging", short: "Ceiling hanging", line: "A knotted cradle, a small basket and three long tassels.", cut: cut("hanging", 293, 650), ties: [[0.52, 0.01]], size: 1.15, min: 100, unit: "pieces", facts: [["Colour", "Light brown"], ["Used for", "Decoration"], ["Size", "Standard"]] },
  { id: "paper", name: "Banana fibre paper", short: "Paper", line: "Sheets with the plant still visible in them.", cut: cut("paper", 910, 634), ties: [[0.51, 0.01]], size: 1, min: 100, unit: "pieces", facts: [["Colour", "Brown"], ["Finish", "Fine"], ["Size", "Standard"]] },
  { id: "plate", name: "Banana fibre plate", short: "Plate", line: "A light, smooth plate for serving food.", cut: cut("plate", 569, 456), ties: [[0.49, 0.01]], size: 0.92, min: 100, unit: "pieces", facts: [["Colour", "Light brown"], ["Used for", "Food"], ["Size", "Standard"]] },
];
