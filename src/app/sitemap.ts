import type { MetadataRoute } from "next";
import { appUrl } from "@/lib/site";
import { createPublicClient } from "@/lib/supabase/server";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [{ url: appUrl("/"), changeFrequency: "weekly", priority: 1 }];
  try {
    const { data } = await createPublicClient().from("businesses").select("slug, updated_at").limit(5000);
    for (const b of data ?? []) entries.push({ url: appUrl(`/${b.slug}`), lastModified: b.updated_at, changeFrequency: "daily", priority: 0.8 });
  } catch {
    /* sin Supabase configurado en build */
  }
  return entries;
}
