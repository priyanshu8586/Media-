import type { MetadataRoute } from "next";
import { serverEnv } from "@/lib/env";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = serverEnv.siteUrl.replace(/\/$/, "");
  return ["", "/privacy", "/terms", "/contact"].map((path) => ({
    url: `${base}${path}`,
    changeFrequency: path === "" ? "monthly" : "yearly",
    priority: path === "" ? 1 : 0.4,
  }));
}
