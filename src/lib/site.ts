import { COMMUNITY } from "@/lib/community/config";

/**
 * What the public site shows. The Mindprint quiz, library and member pages are
 * hidden while the product focuses on the parenting community (23 Dec 2026).
 * Nothing is deleted: set mindprint to true to bring them all back.
 */
const MINDPRINT = false;

export const SITE = {
  mindprint: MINDPRINT,
  name: COMMUNITY.name,
  /** The public address, for the sitemap, share links and search engines. */
  url: (
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")
  ).replace(/\/$/, ""),
  /** App icons and favicon (public/icons/<set>/). The mark beside the name is public/brand/symbol.svg. */
  icons: MINDPRINT ? "/icons/mindprint" : "/icons/wevven",
  description: "An anonymous community where parents ask questions, share what’s working and find people going through the same stage.",
};

/** Mindprint-only pages, sent to the home page while Mindprint is hidden. */
export const MINDPRINT_PATHS = ["/mindprint", "/library", "/circle", "/report", "/member/me", "/member/twins", "/member/wavelengths"];
