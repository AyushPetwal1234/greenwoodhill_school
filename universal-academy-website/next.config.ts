import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The demo is opened at http://127.0.0.1:3100; without this Next blocks the dev socket and pages never hydrate.
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  // Hide the Next dev badge: it sits on top of the demo switcher during presentations.
  devIndicators: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    // Local demo: all images are pre-processed school photos in /public/media.
    formats: ["image/avif", "image/webp"],
    // 3200/3840 so a full-bleed photo on a Retina laptop gets a 2x file instead of being stretched.
    deviceSizes: [640, 828, 1080, 1280, 1600, 1920, 2560, 3200, 3840],
    // Default is 75, which visibly smeared these phone photos once a scroll scene zoomed them.
    // Every <Image> snaps to the closest allowed value, so this one setting lifts all of them.
    qualities: [85],
  },
};

export default nextConfig;
