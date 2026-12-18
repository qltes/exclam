import { create } from "zustand";
import { openChesscom } from "../import/chesscom";
import { openLichess } from "../import/lichess";
import type { GameMeta, LoadPage, Site } from "../import/types";

interface LibraryState {
  // whose games these are, see playerKey
  player?: string;
  games: GameMeta[];
  loading: boolean;
  hasOlder: boolean;
  error?: string;
  loadPage?: LoadPage;
  // resolves once the player is known to exist, the games keep coming in after that
  open: (site: Site, username: string) => Promise<void>;
  loadOlder: () => Promise<void>;
}

export const playerKey = (site: Site, username: string) =>
  `${site}/${username.toLowerCase()}`;

// the last search, so asking for the same player twice shares one request
// and a slow search cant replace a newer one
let opening: { player: string; done: Promise<void> } | undefined;

export const useLibraryStore = create<LibraryState>()((set, get) => ({
  games: [],
  loading: false,
  hasOlder: false,

  open: (site, username) => {
    const player = playerKey(site, username);
    if (opening?.player === player) return opening.done;

    const openSite = site === "chesscom" ? openChesscom : openLichess;
    const done = openSite(username)
      .then((loadPage) => {
        if (opening?.player !== player) return;
        set({
          player,
          loadPage,
          games: [],
          loading: false,
          hasOlder: true,
          error: undefined,
        });
        void get().loadOlder();
      })
      .finally(() => {
        if (opening?.player === player) opening = undefined;
      });
    opening = { player, done };
    return done;
  },

  loadOlder: async () => {
    const { loadPage, loading } = get();
    if (!loadPage || loading) return;
    const isCurrent = () => get().loadPage === loadPage;

    set({ loading: true, error: undefined });
    try {
      const hasOlder = await loadPage((page) => {
        if (isCurrent()) set(({ games }) => ({ games: [...games, ...page] }));
      });
      if (isCurrent()) set({ hasOlder, loading: false });
    } catch (e) {
      if (isCurrent()) set({ error: (e as Error).message, loading: false });
    }
  },
}));
