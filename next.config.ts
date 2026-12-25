import type { NextConfig } from "next";
const config: NextConfig = {
  reactStrictMode: true,
  images: { remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com" }], qualities: [75, 85], deviceSizes: [640, 828, 1200, 1920, 2560] },
};
export default config;
