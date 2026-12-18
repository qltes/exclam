import {
  createBrowserRouter,
  Navigate,
  type RouteObject,
} from "react-router-dom";
import { Layout } from "./components/layout/Layout";
import { CreditsPage } from "./pages/CreditsPage";
import { HomePage } from "./pages/HomePage";
import { LibraryPage } from "./pages/LibraryPage";
import { ReviewPage } from "./pages/ReviewPage";

const devRoutes: RouteObject[] = import.meta.env.DEV
  ? [
      {
        path: "dev/ui",
        lazy: async () => ({
          Component: (await import("./pages/DevUiPage")).DevUiPage,
        }),
      },
    ]
  : [];

export const router = createBrowserRouter(
  [
    {
      path: "/",
      element: <Layout />,
      hydrateFallbackElement: <></>,
      children: [
        { index: true, element: <HomePage /> },
        { path: "u/:source/:username", element: <LibraryPage /> },
        { path: "review/:gameId", element: <ReviewPage /> },
        { path: "credits", element: <CreditsPage /> },
        ...devRoutes,
        { path: "*", element: <Navigate to="/" replace /> },
      ],
    },
  ],
  // github pages serves it from /exclam/ instead of the root
  { basename: import.meta.env.BASE_URL },
);
