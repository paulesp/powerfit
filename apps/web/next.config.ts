import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // El paquete compartido del monorepo se distribuye como TypeScript fuente.
  transpilePackages: ["@powerfit/shared"],
};

export default nextConfig;
