let cachedApp = null;
let loadError = null;

export default async function handleApiRequest(request, response) {
  const [pathname, query] = (request.url || "/").split("?");
  if (pathname !== "/api" && !pathname.startsWith("/api/")) {
    request.url = `/api${pathname.startsWith("/") ? pathname : `/${pathname}`}${query ? `?${query}` : ""}`;
  }

  if (!cachedApp && !loadError) {
    try {
      const mod = await import("../server/index.js");
      cachedApp = mod.default;
    } catch (error) {
      loadError = error;
    }
  }

  if (loadError) {
    return response.status(503).json({
      error: loadError.message || "The API could not start. Check database and environment configuration.",
    });
  }

  return cachedApp(request, response);
}
