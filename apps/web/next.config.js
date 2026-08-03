/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Required by the production Dockerfile — emits a self-contained server
  // bundle so the runtime image does not need the full node_modules tree.
  output: "standalone",
  outputFileTracingRoot: require("path").join(__dirname, "../../"),
  transpilePackages: ["@invergis/shared"],
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "*.s3.*.amazonaws.com" }, // employee photos / receipts
    ],
  },
};

module.exports = nextConfig;
