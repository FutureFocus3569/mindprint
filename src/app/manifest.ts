import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: SITE.mindprint ? "Mindprint" : SITE.name,
    short_name: SITE.mindprint ? "Mindprint" : SITE.name,
    description: SITE.mindprint ? "Discover the uniqueness of your mind. Find what connects you to others." : SITE.description,
    start_url: SITE.mindprint ? "/" : "/member/community",
    display: "standalone",
    background_color: SITE.mindprint ? "#0e1024" : "#f6f6f6",
    theme_color: SITE.mindprint ? "#0e1024" : "#f6f6f6",
    shortcuts: [
      { name: SITE.name, short_name: SITE.name, url: "/member/community", icons: [{ src: `${SITE.icons}/icon-192.png`, sizes: "192x192" }] },
      { name: "Chats", url: "/member/community/chats", icons: [{ src: `${SITE.icons}/icon-192.png`, sizes: "192x192" }] },
      { name: "Notifications", url: "/member/community/notifications", icons: [{ src: `${SITE.icons}/icon-192.png`, sizes: "192x192" }] },
    ],
    icons: [
      { src: `${SITE.icons}/icon-192.png`, sizes: "192x192", type: "image/png" },
      { src: `${SITE.icons}/icon-512.png`, sizes: "512x512", type: "image/png" },
      { src: `${SITE.icons}/icon-maskable-512.png`, sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
