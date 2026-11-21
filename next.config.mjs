const API = (process.env.API_BASE_URL ?? 'https://localhost:61847').replace(/\/$/, '');

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  sassOptions: { quietDeps: true },
  // Uploaded images are served by the API under /media. Same-origin URLs keep them cacheable; a CDN can take over this path later.
  async rewrites() {
    return [{ source: '/media/:path*', destination: `${API}/media/:path*` }];
  }
};

export default nextConfig;
