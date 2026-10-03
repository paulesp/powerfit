import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // El paquete compartido del monorepo se distribuye como TypeScript fuente.
  transpilePackages: ["@powerfit/shared"],
  experimental: {
    // La caché de Turbopack guarda el valor de las variables de entorno que lee el
    // código (incluidos secretos como WHOP_WEBHOOK_SECRET) y el escáner de secretos de
    // Netlify frena el despliegue al encontrarlos. En el build no la necesitamos.
    turbopackFileSystemCacheForBuild: false,
  },
};

export default nextConfig;
