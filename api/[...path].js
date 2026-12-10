import app from "../server/index.js";

export default function handleApiRequest(request, response) {
  const [pathname, query] = (request.url || "/").split("?");
  if (pathname !== "/api" && !pathname.startsWith("/api/")) {
    request.url = `/api${pathname.startsWith("/") ? pathname : `/${pathname}`}${query ? `?${query}` : ""}`;
  }
  return app(request, response);
}
