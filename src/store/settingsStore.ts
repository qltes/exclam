import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { DepthPreset } from "../analysis/config";
import type { Site } from "../import/types";

export const APPEARANCES = ["system", "light", "dark"] as const;
export type Appearance = (typeof APPEARANCES)[number];

interface SettingsState {
  appearance: Appearance;
  setAppearance: (appearance: Appearance) => void;
  // TODO picking this goes in the settings sheet (phase 4)
  depth: DepthPreset;
  // fills in the home page field and the library button
  lastPlayer?: { site: Site; username: string };
  rememberPlayer: (site: Site, username: string) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      appearance: "system",
      setAppearance: (appearance) => set({ appearance }),
      depth: "standard",
      rememberPlayer: (site, username) =>
        set({ lastPlayer: { site, username } }),
    }),
    // index.html reads this key too
    { name: "exclam-settings" },
  ),
);
