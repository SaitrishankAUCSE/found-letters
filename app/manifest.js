export default function manifest() {
  return {
    name: "Found Letters", short_name: "Found Letters", description: "Find people by what they write.",
    start_url: "/sky", display: "standalone", background_color: "#fffdf9", theme_color: "#fffdf9",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
