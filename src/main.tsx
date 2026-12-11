import { StrictMode, Suspense, lazy } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import type { RouteObject } from "react-router-dom";
import "@fontsource/instrument-serif/400.css";
import "@fontsource/instrument-serif/400-italic.css";
import "./index.css";
import App from "./App.tsx";
import { MCPPage } from "./pages/MCPPage.tsx";

const routes: RouteObject[] = [
  { path: "/", element: <App /> },
  { path: "/mcp", element: <MCPPage /> },
];

// Development-only design-system preview. The branch is statically false in
// production builds, so the preview (and its dynamic import) is not bundled.
if (import.meta.env.DEV) {
  const DesignSystemPreview = lazy(() => import("./dev/DesignSystemPreview.tsx"));
  routes.push({
    path: "/design-system",
    element: (
      <Suspense fallback={null}>
        <DesignSystemPreview />
      </Suspense>
    ),
  });
}

const router = createBrowserRouter(routes);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>
);
