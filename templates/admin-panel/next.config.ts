import type { NextConfig } from "next";

const config: NextConfig = {
  // For a site below a path, such as "/shop". `addressOf` in content/ puts it before every address.
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || undefined,
  poweredByHeader: false,
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        // No other site may show a page in a frame and catch the clicks on it.
        { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      ],
    },
  ],
};

export default config;
