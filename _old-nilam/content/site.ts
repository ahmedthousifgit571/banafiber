/**
 * Every word, number and name on the site lives in this file.
 * Nilam is an invented project. Replace the values below with your own.
 */

export type HouseType = "one-court" | "two-court" | "ridge";
export type Status = "available" | "reserved" | "sold";

export const site = {
  name: "Nilam",
  /** Shown as the small mark in the header and loader. Any script works. */
  mark: "നിലം",
  title: "Nilam, eleven courtyard houses on a tea hillside",
  description:
    "Eleven courtyard houses on a working tea slope in the Western Ghats. Drag the sun, walk the hill and choose a plot.",
  phone: "+91 00000 00000",
  email: "hello@example.com",
  address: ["Estate office", "Vagamon Road", "Kerala, India"],
  /** 3D scene: hour of day shown when the page first loads (5.5 to 21). */
  openingHour: 6.7,
};

export const nav = [
  { label: "Houses", href: "/houses" },
  { label: "Plan a visit", href: "/visit" },
];

export const hero = {
  heading: "Nilam",
  intro: "Eleven courtyard houses on a working tea slope, 1,100 metres up in the Western Ghats.",
  dialLabel: "Drag the sun to change the hour",
  /** Shown beside the clock. `until` is the hour each line stops applying. */
  hours: [
    { until: 6.2, text: "Before the pickers start" },
    { until: 8, text: "Mist still in the valley" },
    { until: 11, text: "First round of plucking" },
    { until: 15, text: "Shutters closed, floors cool" },
    { until: 17.6, text: "Light comes under the eaves" },
    { until: 19.2, text: "Lamps on in the courtyards" },
    { until: 24, text: "Frogs, mostly" },
  ],
};

/** Text that appears while the camera flies through the scene. */
export const flight = [
  { heading: "The tea was here first", body: "The bushes went in ninety years ago. We kept the rows and set the houses on ground that was already level." },
  { heading: "Each house wraps a courtyard", body: "Rooms open inward to the sky. Verandahs run round the outside, deep enough to sit through a storm." },
  { heading: "Choose your ground", body: "Eleven plots, from the stream up to the ridge. Select one to see the house on it." },
];

export const plots: { id: number; type: HouseType; status: Status; altitude: number; note: string }[] = [
  { id: 1, type: "one-court", status: "available", altitude: 1078, note: "Closest to the stream. You hear it all year." },
  { id: 2, type: "two-court", status: "sold", altitude: 1081, note: "Second court planted with a jackfruit tree." },
  { id: 3, type: "one-court", status: "available", altitude: 1084, note: "Morning sun reaches the kitchen first." },
  { id: 4, type: "one-court", status: "reserved", altitude: 1090, note: "Backs onto the drying shed path." },
  { id: 5, type: "two-court", status: "available", altitude: 1094, note: "The widest verandah on the hill." },
  { id: 6, type: "one-court", status: "sold", altitude: 1097, note: "Shaded by two old silver oaks." },
  { id: 7, type: "two-court", status: "available", altitude: 1101, note: "Level walk to the bathing tank." },
  { id: 8, type: "one-court", status: "available", altitude: 1105, note: "Looks straight down the valley." },
  { id: 9, type: "ridge", status: "available", altitude: 1110, note: "Upper room clears the tree line." },
  { id: 10, type: "ridge", status: "reserved", altitude: 1113, note: "Sunset side of the ridge." },
  { id: 11, type: "ridge", status: "available", altitude: 1116, note: "The last roof before the grassland." },
];

export const statusLabel: Record<Status, string> = { available: "Available", reserved: "Reserved", sold: "Sold" };

export const houseTypes: Record<
  HouseType,
  { name: string; summary: string; area: string; court: string; bedrooms: string; verandah: string; price: string }
> = {
  "one-court": {
    name: "One-court house",
    summary: "Rooms on all four sides of a single square of sky. Everything is one door away from the garden.",
    bedrooms: "2", area: "168 m²", court: "25 m²", verandah: "61 m²", price: "Price on request",
  },
  "two-court": {
    name: "Two-court house",
    summary: "One court for the family and a quieter one for guests, with the kitchen between them.",
    bedrooms: "3 or 4", area: "246 m²", court: "25 + 20 m²", verandah: "84 m²", price: "Price on request",
  },
  ridge: {
    name: "Ridge house",
    summary: "A one-court house with an upper room under its own roof, set where the hill runs out.",
    bedrooms: "3", area: "214 m²", court: "25 m²", verandah: "70 m²", price: "Price on request",
  },
};

export const hill = {
  heading: "A cut through the hill",
  body: "Scroll to walk from the stream to the grassland. Everything shared sits along one path.",
  /** `at` is the position along the drawing, 0 (stream) to 1 (ridge). */
  stops: [
    { at: 0.07, altitude: 1072, title: "Stream", text: "Runs all year. A stone crossing leads to the forest trail." },
    { at: 0.25, altitude: 1081, title: "Lower houses", text: "Plots 1 to 3, a minute from the water." },
    { at: 0.42, altitude: 1090, title: "Drying shed", text: "The old tea loft, now a shared kitchen and long table." },
    { at: 0.59, altitude: 1100, title: "Bathing tank", text: "Stepped stone sides, spring fed, 22 metres long." },
    { at: 0.76, altitude: 1108, title: "Upper houses", text: "Plots 4 to 8, facing down the valley." },
    { at: 0.895, altitude: 1117, title: "Grassland", text: "The estate stops here. The walk carries on for 9 km." },
  ],
};

export const materials = {
  heading: "Four things you will touch",
  hint: "Move across the surface to change the light",
  items: [
    { id: "laterite", name: "Laterite", text: "Cut from the ground nearby and left unplastered. It hardens in air." },
    { id: "oxide", name: "Black oxide", text: "Floors polished by hand with coconut oil. Cool at noon." },
    { id: "tile", name: "Clay tile", text: "Double-layered, with an air gap that keeps the heat out." },
    { id: "wood", name: "Wild jack", text: "Doors, rafters and columns, oiled and never varnished." },
  ],
};

export const rain = {
  heading: "Then it rains",
  body: "From June to September the roofs send every drop into the courtyard, through a chain and into the tank below. You can watch from any room without getting wet.",
  soundOn: "Hear the rain",
  soundOff: "Stop the rain",
};

export const visit = {
  heading: "Come and stand on it",
  body: "A visit takes about three hours, including tea. Pick a month and we will write back with dates.",
  /** `rain` is relative, 0 to 1. It sets the bar height in the month picker. */
  months: [
    { label: "Jan", rain: 0.03, note: "Cold mornings, clear valley" }, { label: "Feb", rain: 0.06, note: "Dry, long views" },
    { label: "Mar", rain: 0.1, note: "First flush of tea" }, { label: "Apr", rain: 0.24, note: "Warm, afternoon showers" },
    { label: "May", rain: 0.36, note: "Clouds building" }, { label: "Jun", rain: 0.84, note: "Monsoon arrives" },
    { label: "Jul", rain: 1, note: "Heaviest rain. Bring boots" }, { label: "Aug", rain: 0.72, note: "Rain and sun by turns" },
    { label: "Sep", rain: 0.46, note: "Everything very green" }, { label: "Oct", rain: 0.52, note: "Evening thunder" },
    { label: "Nov", rain: 0.28, note: "Mist most mornings" }, { label: "Dec", rain: 0.08, note: "Clear and cool" },
  ],
  submit: "Request a visit",
  sending: "Sending request",
  success: "Visit requested",
  successBody: "We have your details and will write back with dates.",
};

export const social = [
  { label: "Instagram", href: "#" },
  { label: "YouTube", href: "#" },
];
