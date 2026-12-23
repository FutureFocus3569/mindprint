import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound, permanentRedirect } from "next/navigation";
import { PublicPostPage, postPath } from "@/components/parent/PublicCommunity";
import { publicPost } from "@/lib/community/public";
import { SITE } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/s/[slug]/[id]">): Promise<Metadata> {
  const { id } = await params;
  const { post } = await publicPost(id);
  // Search engines wait for metadata, so they get a real 404 here.
  if (!post) notFound();
  const description = (post.body || post.title).replace(/\s+/g, " ").slice(0, 160);
  return {
    title: `${post.title} · ${post.space_name}`,
    description,
    alternates: { canonical: postPath(post) },
    openGraph: { title: post.title, description, type: "article", siteName: SITE.name },
  };
}

export default function Page(props: PageProps<"/s/[slug]/[id]">) {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" aria-busy="true" />}>
      <Post {...props} />
    </Suspense>
  );
}

async function Post({ params }: PageProps<"/s/[slug]/[id]">) {
  const { slug, id } = await params;
  const { post, replies } = await publicPost(id);
  // Members-only, removed and unknown posts all look the same to a visitor.
  if (!post) notFound();
  if (post.space_slug !== slug) permanentRedirect(postPath(post));
  return <PublicPostPage post={post} replies={replies} />;
}
