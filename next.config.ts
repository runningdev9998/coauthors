import type { NextConfig } from "next";

// Get backend URL from environment variable, fallback to https://localhost:3000
const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'https://localhost:3000';

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${backendUrl}/api/:path*`,
      },
      {
        source: '/ws',
        destination: `${backendUrl}/ws`,
      },
    ];
  },
};

export default nextConfig;
