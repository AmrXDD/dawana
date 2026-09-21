import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      { protocol: "https", hostname: "*.supabase.co" },
    ],
  },
  experimental: {
    optimizePackageImports: ["lucide-react", "recharts", "motion"],
    // Room for a PDF attached to a document email (capped at 8 MB in the action).
    serverActions: { bodySizeLimit: "10mb" },
  },
};

export default nextConfig;
