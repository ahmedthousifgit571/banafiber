/** The story that plays before the ship: a finished bag, taken apart to the plant and made again. */
export const tale = {
  open: ["This bag", "was a plant"],
  lead: "Scroll to take it apart, back to the stem it came from.",
  skip: "Skip the story",
  steps: [
    { heading: "Look closer", text: "Up close, the cloth is only thread, passing over and under itself." },
    { heading: "Pull one thread", text: "It comes apart in your hand. Each thread is a bundle of long, fine strands." },
    { heading: "This is where they grew", text: "The strands run the full length of a banana stem. It fruits once, then it is cut down." },
    { heading: "Opened, scraped, hung to dry", text: "What farms usually leave in the field becomes fibre." },
    { heading: "Twisted into thread", text: "Loose strands are spun until they hold on to each other." },
    { heading: "Woven into cloth", text: "One row at a time, over and under." },
    { heading: "Stitched into a bag", text: "Two panels, one long seam and a pair of handles." },
    { heading: "Then it goes to sea", text: "Packed at our end, opened at yours." },
  ],
  photos: {
    farm: { file: "/story/farm.jpg", alt: "Banana trees at dawn" },
    hung: { file: "/story/hung.jpg", small: "/story/hung-small.jpg", alt: "Bundles of fibre hanging to dry" },
    bag: { file: "/story/bag.webp", alt: "Woven banana fibre bag with two handles" },
  },
};
