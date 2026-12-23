import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PublicSpacePage } from "@/components/parent/PublicCommunity";
import { publicPosts, publicSpaces } from "@/lib/community/public";

export async function generateMetadata({ params }: PageProps<"/s/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const space = (await publicSpaces()).find((s) => s.slug === slug);
  // Search engines wait for metadata, so they get a real 404 here.
  if (!space) notFound();
  return { title: space.name, description: space.about, alternates: { canonical: `/s/${slug}` } };
}

export default function Page(props: PageProps<"/s/[slug]">) {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" aria-busy="true" />}>
      <Space {...props} />
    </Suspense>
  );
}

async function Space({ params, searchParams }: PageProps<"/s/[slug]">) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const space = (await publicSpaces()).find((s) => s.slug === slug);
  // Members-only and unknown spaces look the same to a visitor.
  if (!space) notFound();
  const before = typeof sp.before === "string" && !Number.isNaN(Date.parse(sp.before)) ? sp.before : null;
  const posts = await publicPosts(slug, before);
  return <PublicSpacePage space={space} posts={posts} older={posts.length === 20 ? posts[19].created_at : null} />;
}
