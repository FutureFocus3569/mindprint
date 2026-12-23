import type { Metadata } from "next";
import { PublicIndex } from "@/components/parent/PublicCommunity";
import { publicPosts, publicSpaces } from "@/lib/community/public";

export const metadata: Metadata = {
  title: "Read the community",
  description: "Questions and experiences from parents, in the community’s open spaces.",
  alternates: { canonical: "/s" },
};

export default async function PublicCommunityPage() {
  const [spaces, posts] = await Promise.all([publicSpaces(), publicPosts(null)]);
  return <PublicIndex spaces={spaces} posts={posts} />;
}
