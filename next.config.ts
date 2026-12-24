import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { hostname: 'res.cloudinary.com' },
      { hostname: 'apod.nasa.gov' },
    ],
  },
  serverExternalPackages: ['cloudinary'],
};

export default nextConfig;
