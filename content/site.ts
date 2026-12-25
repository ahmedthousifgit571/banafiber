import type { PhotoId } from "./photos";
/**
 * All words, names and numbers on the site.
 * Names, figures and claims are sample content until the company confirms them.
 */
export const site = {
  name: "GR Groups",
  title: "GR Groups, banana fibre and natural fibre export",
  description: "Banana fibre, cloth, clothing and homeware made in India, with coir, jute, cotton and sisal shipped by the container.",
  phone: "+91 85474 43499",
  /** Digits only, with the country code. */
  whatsapp: "918547443499",
  email: "gopikahhraj@gmail.com",
  address: ["2119, Krishna Vihar, Kolatheri Road", "Poonithura, Thrippunithura", "Ernakulam, Kerala 682038, India"],
};
export const nav = [{ label: "About", href: "/about" }, { label: "Fibres", href: "/fibres" }, { label: "Products", href: "/products" }, { label: "Routes", href: "/#routes" }, { label: "Contact us", href: "/contact" }, { label: "Get a quote", href: "/quote" }];

export const contact = {
  heading: "Talk to us",
  text: "Ask for Gopika Rajmohan. She started the company and still runs it.",
  rows: { call: ["Call", "Ring now"], whatsapp: ["WhatsApp", "Open chat"], email: ["Email", "Write to us"], visit: ["Visit", "See the map"] },
  whatsappText: "Message us on WhatsApp",
};

export const hero = {
  intro: "We export and import natural fibre by the container.",
  steps: [
    { heading: "Follow any cargo back", text: "Past the port, the press and the loom, to where it started." },
    { heading: "Weak alone, strong together", text: "A single coir fibre snaps in your fingers. A few thousand, twisted, will moor a ship." },
    { heading: "Ours begin on the backwaters", text: "We buy from growers and small mills we know by name, then see it all the way to your door." },
  ],
};

export const about = {
  heading: "One company, from the grower to the gate",
  text: "Most fibre changes hands five or six times before it is used. Ours changes hands once. We grade it, press it, book the vessel and handle the paperwork at both ends.",
};

export const fibres: { id: string; name: string; photo: PhotoId; line: string; origin: string; forms: string; uses: string; pack: string; hs: string }[] = [
  { id: "banana", name: "Banana", photo: "bananaWeave", line: "Pale, strong and glossy, from a stem that is cut down after one harvest.", origin: "Kerala", forms: "Raw fibre, cloth and finished pieces", uses: "Paper, mats, clothing, homeware", pack: "Orders from 100 kg", hs: "5305" },
  { id: "coir", name: "Coir", photo: "husks", line: "Springy, salt-proof and slow to rot.", origin: "Kerala and Tamil Nadu", forms: "Bristle, mattress and omat fibre, yarn", uses: "Mats, mattresses, erosion control", pack: "Pressed bales, 100 to 120 kg", hs: "5305" },
  { id: "jute", name: "Jute", photo: "jute", line: "Long, soft and golden. The workhorse of packaging.", origin: "West Bengal and Bangladesh", forms: "Raw jute, yarn, hessian", uses: "Sacks, carpet backing, geotextiles", pack: "Pressed bales, 150 to 180 kg", hs: "5303" },
  { id: "cotton", name: "Cotton", photo: "cotton", line: "Lint sorted by staple length, not by guesswork.", origin: "Gujarat and Maharashtra", forms: "Raw lint, comber noil, yarn", uses: "Spinning, wadding, nonwovens", pack: "Pressed bales, 165 to 170 kg", hs: "5201" },
  { id: "sisal", name: "Sisal", photo: "twist", line: "Stiff, bright and very strong in tension.", origin: "Tanzania, Kenya and Brazil", forms: "Line fibre, tow, twine and rope", uses: "Cordage, polishing cloth, plaster", pack: "Pressed bales, 250 kg", hs: "5305" },
  { id: "matting", name: "Matting", photo: "weave", line: "Woven to order, in widths up to four metres.", origin: "Alappuzha looms", forms: "Handloom and power loom rolls", uses: "Floors, stage sets, sports pitches", pack: "Rolls, wrapped and palletised", hs: "5702" },
];

export const journey = {
  heading: "From field to harbour",
  hint: "Keep scrolling to follow the fibre",
  steps: [
    { photo: "bananaCut" as PhotoId, title: "Cut", text: "Each stem fruits once, then it is cut down.", size: "tall" },
    { photo: "bananaDraw" as PhotoId, title: "Draw", text: "Within hours the stem is opened and the fibre is scraped out, still wet.", size: "wide" },
    { photo: "bananaDry" as PhotoId, title: "Dry", text: "Skeins hang in open shade for three to five days.", size: "tall" },
    { photo: "bananaGrade" as PhotoId, title: "Grade", text: "Strands are sorted by hand, from fine to heavy.", size: "wide" },
    { photo: "bananaLoom" as PhotoId, title: "Weave", text: "Fine fibre becomes cloth. The heaviest becomes seats, rugs and panels.", size: "wide" },
    { photo: "bananaPack" as PhotoId, title: "Pack", text: "Finished pieces are wrapped in card and paper, and tied with twine.", size: "wide" },
    { photo: "cranes" as PhotoId, title: "Load and ship", text: "Packed, sealed and on the next vessel.", size: "tall" },
  ],
};

export const trade = [
  { id: "out", title: "Going out", photo: "outbound" as PhotoId, text: "Coir, jute, cotton and woven goods, from Indian ports to mills and makers overseas.", items: ["Coir fibre and yarn", "Raw jute and hessian", "Cotton lint", "Mats and matting"] },
  { id: "in", title: "Coming in", photo: "ship" as PhotoId, text: "Fibre that Indian mills need and cannot grow enough of at home.", items: ["Sisal from East Africa", "Long-staple cotton", "Flax and hemp tow", "Wood pulp for viscose"] },
];

/** Transit days are examples. Replace with your forwarder's figures. */
export const routes = {
  heading: "Where it goes",
  text: "Turn the globe, or pick a port to see the crossing.",
  origin: { name: "Kochi", lat: 9.97, lon: 76.27 },
  ports: [
    { name: "Jebel Ali", country: "UAE", lat: 25.01, lon: 55.06, days: 7 },
    { name: "Rotterdam", country: "Netherlands", lat: 51.95, lon: 4.14, days: 26 },
    { name: "New York", country: "USA", lat: 40.68, lon: -74.04, days: 32 },
    { name: "Shanghai", country: "China", lat: 31.23, lon: 121.47, days: 18 },
    { name: "Durban", country: "South Africa", lat: -29.87, lon: 31.03, days: 19 },
    { name: "Melbourne", country: "Australia", lat: -37.84, lon: 144.92, days: 24 },
  ],
};

export const quote = {
  heading: "Tell us what you need",
  text: "Choose a fibre or a product, and a rough quantity. We will reply with a price, a sample offer and the next sailing.",
  submit: "Request a quote", sending: "Sending request", success: "Quote requested",
  successText: "We have your details and will reply by email.",
};
export const footer = {
  heading: "You bring the idea, we bring the fibre",
  text: "One strand or a full container, it starts with a message.",
  button: "Get a quote",
};
export const social = [{ label: "LinkedIn", href: "#" }, { label: "Instagram", href: "#" }];

/* ---------- Home: what we handle, and who we supply ---------- */

export const services = {
  heading: "Four jobs, one desk",
  text: "You deal with one person from the first sample to the day your container is opened.",
  items: [
    { title: "Finding the fibre", text: "We match your spec to a grower or mill, and send a sample before you commit to a tonne.", photo: "husks" as PhotoId },
    { title: "Checking it", text: "Moisture, length, colour and dust are tested before pressing. You get the readings with the invoice.", photo: "jute" as PhotoId },
    { title: "Moving it", text: "We book the vessel, load the box and tell you where it is, in both directions.", photo: "cranes" as PhotoId },
    { title: "Staying with it", text: "If a bale arrives below grade, call us. We would rather fix one order than lose the next ten.", photo: "bales" as PhotoId },
  ],
};

/** `fibres` are the ids of the fibres each trade buys most. */
export const industries = {
  heading: "Who buys fibre",
  hint: "Choose a trade to see what it usually orders",
  items: [
    { name: "Bedding", fibres: ["coir", "cotton"], note: "Springy layers for mattresses and clean lint for wadding." },
    { name: "Horticulture", fibres: ["coir"], note: "Liners, poles and mulch mats that drain well and break down slowly." },
    { name: "Packaging", fibres: ["jute"], note: "Sacks and wraps that breathe, stack and can be used again." },
    { name: "Clothing and textiles", fibres: ["cotton", "jute"], note: "Lint and yarn sorted by staple length, lot by lot." },
    { name: "Flooring", fibres: ["matting", "coir", "sisal"], note: "Rolls and doormats woven to your width." },
    { name: "Marine and rope", fibres: ["sisal", "coir"], note: "Line fibre and twine for makers of cordage." },
    { name: "Roads and rivers", fibres: ["coir", "jute"], note: "Netting that holds a bank in place until the roots take over." },
  ],
};

/* ---------- About page ---------- */

/** Text in [square brackets] is a blank for the company to fill in. It shows highlighted on the site. */
export const aboutPage = {
  heading: "Fibre people first, traders second",
  intro: "We sell what grows on the coast and in the fields around us, to people who make things with it.",
  /** The company in brief. Delete any line you would rather not publish. */
  company: {
    heading: "The company in brief",
    text: "GR Groups began in 2025 in Ernakulam, Kerala. We make, export and supply banana fibre, both as raw strand and as finished pieces for homes, offices and hotels.",
    facts: [
      ["Business", "Manufacturer, exporter and supplier"],
      ["Founder", "Ms. Gopika Rajmohan"],
      ["Established", "2025"],
      ["People", "20 to 50"],
      ["Markets", "Worldwide"],
      ["Annual turnover", "Rs. 0.5 to 2.5 crore, approx."],
      ["Legal status", "Sole proprietorship"],
      ["GST number", "32FYFPR9524E1Z9"],
    ],
  },
  belief: {
    heading: "What we believe",
    paragraphs: [
      "Plants have been making strong thread for longer than anyone has been spinning it.",
      "Our work is to keep that strength intact, through the soaking, the drying, the press and six thousand miles of salt air.",
      "Do that honestly, pay the people at the start of the line on time, and the rest of the business looks after itself.",
    ],
  },
  mission: {
    heading: "Our mission",
    points: ["Ship fibre that matches its sample, every time", "Pay growers and mills a fair price, on the day we promised", "Show buyers where each lot came from", "Waste nothing that can be spun, pressed or composted"],
  },
  vision: { heading: "Our vision", text: "A world where natural fibre is the first thing a maker reaches for, and a village on the backwaters is as easy to buy from as a factory next door." },
  story: {
    heading: "How we got here",
    text: "Highlighted milestones are samples. Replace them with the company's own.",
    /** Set `next: true` for something that has not happened yet. */
    milestones: [
      { year: "2025", title: "GR Groups begins", text: "Gopika Rajmohan sets up the company in Ernakulam, to make and export banana fibre." },
      { year: "[Year]", title: "The first container", text: "[The first export: which fibre, which port, and who bought it.]" },
      { year: "[Year]", title: "A yard of our own", text: "[When the company opened a store, a press or a testing room.]" },
      { year: "[Year]", title: "Trade in both directions", text: "[When imports began, and what came in first.]" },
      { year: "[Year]", title: "What comes next", text: "[A plan the company is happy to announce.]", next: true },
    ],
  },
  values: {
    heading: "What you can hold us to",
    items: [
      { word: "Straight", text: "The grade on the paper is the grade in the bale.", photo: "bales" as PhotoId },
      { word: "Patient", text: "Good fibre takes months. We plan for that instead of cutting it short.", photo: "backwater" as PhotoId },
      { word: "Curious", text: "New uses for old plants reach us every week. We test the good ones.", photo: "weave" as PhotoId },
      { word: "Lasting", text: "We like buyers who are still calling ten years later.", photo: "braid" as PhotoId },
    ],
  },
  founder: {
    heading: "The person who answers the phone",
    name: "Gopika Rajmohan", role: "Founder", photo: "loom" as PhotoId,
    paragraphs: ["Gopika started GR Groups in 2025 and leads it from Ernakulam.", "[Two or three sentences on how she came to banana fibre, and one in her own words about why she does it.]"],
  },
  invite: { heading: "Bring us a difficult order", text: "An odd width, a short deadline, a fibre nobody else will quote for. Start there.", button: "Get a quote" },
};
