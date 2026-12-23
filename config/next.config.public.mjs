/**
 * Public Burj build profile.
 *
 * This file is copied into an isolated build workspace by
 * scripts/build-public.mjs. It deliberately produces a static artifact:
 * no Next API routes, Prisma runtime, CRM, sovereignty, or FRE routes are
 * part of the public release.
 */
const nextConfig = {
  output: "export",
  eslint: { ignoreDuringBuilds: true },
  reactStrictMode: true,
  images: {
    unoptimized: true,
  },
  compiler: {
    removeConsole: process.env.NODE_ENV === "production",
  },
};

export default nextConfig;
