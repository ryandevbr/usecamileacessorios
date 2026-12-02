import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { STORE_CONFIG } from "@/config/store.config";
import { applyStoreTheme } from "@/lib/store-theme";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  if (typeof document !== "undefined") {
    applyStoreTheme(STORE_CONFIG.theme, STORE_CONFIG.name);
  }

  // One client per request: a module-level QueryClient leaks cached data between SSR requests.
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    // Lets Query own freshness; set caching defaults on the QueryClient, not the router.
    defaultPreloadStaleTime: 0,
  });

  return router;
};
