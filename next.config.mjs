/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  distDir: process.env.NEXT_DIST_DIR || '.next',   // build de teste local sem mexer no servidor que está rodando
};

export default nextConfig;
