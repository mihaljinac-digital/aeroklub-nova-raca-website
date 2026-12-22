import type { NextConfig } from "next";

// NEXT_PUBLIC_BASE: podmapa u kojoj stranica živi, npr. "/aeroklub-nova-raca-website" na GitHub Pagesu.
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  basePath: process.env.NEXT_PUBLIC_BASE || undefined,
};

export default nextConfig;
