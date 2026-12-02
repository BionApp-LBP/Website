/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: "/",
          destination: "/bion-colour-city.html",
        },
      ],
    };
  },
};

export default nextConfig;
