import os from "node:os";
import type { NextConfig } from "next";

function currentLanHosts() {
  const hosts = new Set<string>();

  for (const addresses of Object.values(os.networkInterfaces())) {
    for (const address of addresses ?? []) {
      const family = String(address.family);
      if ((family === "IPv4" || family === "4") && !address.internal) {
        hosts.add(address.address);
      }
    }
  }

  return [...hosts];
}

const nextConfig: NextConfig = {
  poweredByHeader: false,
  allowedDevOrigins: currentLanHosts(),
};

export default nextConfig;
