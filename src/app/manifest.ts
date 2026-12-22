import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Mindprint",
    short_name: "Mindprint",
    description: "Discover the uniqueness of your mind. Find what connects you to others.",
    start_url: "/",
    display: "standalone",
    background_color: "#0e1024",
    theme_color: "#0e1024",
    shortcuts: [
      { name: "The Overlap", short_name: "Overlap", url: "/member/community", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Chats", url: "/member/community/chats", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Notifications", url: "/member/community/notifications", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
