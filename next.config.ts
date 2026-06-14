import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  eslint: {
    // WARNING: This allows the build to succeed by ignoring ESLint errors.
    // Make sure to fix these errors during development!
    ignoreDuringBuilds: true,
  },
  typescript: {
    // WARNING: This allows the build to succeed by ignoring TypeScript errors.
    // Make sure to fix these errors during development!
    ignoreBuildErrors: true,
  }
};

export default nextConfig;