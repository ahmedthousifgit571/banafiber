"use client";
import { gsap } from "gsap";
import { Draggable } from "gsap/Draggable";
import { InertiaPlugin } from "gsap/InertiaPlugin";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";
if (typeof window !== "undefined") { gsap.registerPlugin(ScrollTrigger, SplitText, Draggable, InertiaPlugin, useGSAP); ScrollTrigger.config({ ignoreMobileResize: true }); }
/** Upright phones and tablets. Keep in step with the same query in styles/site.css. */
export const UPRIGHT = "(max-width: 1100px) and (orientation: portrait), (max-width: 620px)";
export const upright = () => typeof window !== "undefined" && matchMedia(UPRIGHT).matches;
export const reduced = () => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
export { gsap, ScrollTrigger, SplitText, Draggable, useGSAP };
