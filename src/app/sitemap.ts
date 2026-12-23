import type { MetadataRoute } from "next";
import { publicSitemap } from "@/lib/community/public";
import { SITE } from "@/lib/site";

/** The home page, the open spaces and their posts. Members-only content is never listed. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const rows = await publicSitemap();
  return [
    { url: SITE.url, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE.url}/s`, changeFrequency: "hourly", priority: 0.8 },
    ...rows.map((r) =>
      r.kind === "space"
        ? { url: `${SITE.url}/s/${r.slug}`, changeFrequency: "hourly" as const, priority: 0.7 }
        : { url: `${SITE.url}/s/${r.slug}/${r.id}`, lastModified: r.updated_at ?? undefined, changeFrequency: "daily" as const, priority: 0.5 },
    ),
  ];
}
