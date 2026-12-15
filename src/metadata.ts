import routes from "../routes.json";
export const pages: Record<string, string[]> = routes;
export function updateMetadata(path = location.pathname) {
  const key = Object.hasOwn(pages, path) ? path : "/404";
  const [title, description] = pages[key];
  document.title = title;
  const canonical = document.querySelector<HTMLLinkElement>(
    'link[rel="canonical"]',
  );
  const url = new URL(key, canonical?.href || location.origin).href;
  if (canonical) canonical.href = url;
  for (const [name, content] of Object.entries({
    description,
    "og:title": title,
    "og:description": description,
    "og:url": url,
    robots: key === "/404" ? "noindex" : "index,follow",
  }))
    document
      .querySelector<HTMLMetaElement>(
        `meta[name="${name}"],meta[property="${name}"]`,
      )
      ?.setAttribute("content", content);
}
