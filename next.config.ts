import type { NextConfig } from "next";
import { getConfig } from "./lib/config";

// Loading the settings here makes a build without a required setting fail,
// so the previous deployment keeps serving.
getConfig();

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
};

export default nextConfig;
