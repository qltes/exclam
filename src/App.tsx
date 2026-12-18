import { useEffect } from "react";
import { RouterProvider } from "react-router-dom";
import { PieceSprite } from "./components/board/MiniBoard";
import { Toaster } from "./components/ui/Toast";
import { router } from "./routes";
import { useSettingsStore } from "./store/settingsStore";

export function App() {
  const appearance = useSettingsStore((s) => s.appearance);

  useEffect(() => {
    document.documentElement.dataset.theme = appearance;
  }, [appearance]);

  return (
    <>
      <RouterProvider router={router} />
      <Toaster />
      <PieceSprite />
    </>
  );
}
