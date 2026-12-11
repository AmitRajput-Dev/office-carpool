import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Office Carpool",
    short_name: "Carpool",
    description: "Madhapur → T-Hub carpool: book seats, track rides and payments.",
    start_url: "/",
    display: "standalone",
    background_color: "#f2f3f8",
    theme_color: "#2a2380",
    icons: [
      { src: "/icon/192", sizes: "192x192", type: "image/png" },
      { src: "/icon/512", sizes: "512x512", type: "image/png" },
      { src: "/icon/512", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
