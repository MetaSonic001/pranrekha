import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@pranrekha/shared"],
  devIndicators: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
