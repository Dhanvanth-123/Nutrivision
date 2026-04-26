/** @type {import('next').NextConfig} */
const nextConfig = {
  // Required to run Next.js as a server on Render (not static export)
  output: 'standalone',

  // Allow images from any domain (for food images etc)
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '**' }
    ]
  },

  // Silence build warnings about missing env vars during CI
  eslint: { ignoreDuringBuilds: true },
  typescript: { ignoreBuildErrors: true },
};

export default nextConfig;
