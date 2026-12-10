export function parseAppPath(pathname, managementPageIds) {
  const path = pathname.replace(/\/+$/, "") || "/";
  if (path === "/" || path === "/index.html") return { screen: "landing", page: "dashboard", notFound: false };
  if (path === "/login") return { screen: "login", page: "dashboard", notFound: false };
  if (path === "/dashboard") return { screen: "dashboard", page: "dashboard", notFound: false };
  const match = path.match(/^\/manage\/([a-z_]+)$/);
  if (match && managementPageIds.has(match[1])) return { screen: "dashboard", page: match[1], notFound: false };
  return { screen: "not-found", page: "dashboard", notFound: true };
}

export function getAppPath(screen, page) {
  if (screen === "login") return "/login";
  if (screen === "dashboard") return page === "dashboard" ? "/dashboard" : `/manage/${page}`;
  return "/";
}
