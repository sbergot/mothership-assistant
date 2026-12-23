import type { RootModes } from "./types";

export const playerViews = ["character", "gear", "crew", "roll", "online", "campaign", "maps", "journal"] as const;
export const wardenViews = ["command", "missions", "world", "journal", "sessions", "campaign", "encounters", "crew", "tables", "roll", "timers", "connections", "library", "ships", "maps", "map-studio"] as const;
export type PlayerView = typeof playerViews[number];
export type WardenView = typeof wardenViews[number];
export type AppRoute =
  | { mode: "MainMenu" }
  | { mode: "CreateCharacter" }
  | { mode: "PlayerSession"; characterId: string; sessionCode: string; view: PlayerView }
  | { mode: "DmSession"; gameId: string; view: WardenView }
  | { mode: "NotFound" };

export function parseRoute(pathname: string, search = ""): AppRoute {
  const path = pathname.replace(/\/+$/, "") || "/";
  if (path === "/") return { mode: "MainMenu" };
  if (path === "/characters/new") return { mode: "CreateCharacter" };
  const match = /^\/(player|warden)\/([^/]+)(?:\/([^/]+))?$/.exec(path);
  if (!match) return { mode: "NotFound" };
  let id: string;
  try { id = decodeURIComponent(match[2]); } catch { return { mode: "NotFound" }; }
  if (!id || id.includes("/")) return { mode: "NotFound" };
  if (match[1] === "player") {
    const view = match[3] || "character";
    if (!playerViews.includes(view as PlayerView)) return { mode: "NotFound" };
    return { mode: "PlayerSession", characterId: id, sessionCode: new URLSearchParams(search).get("session") || "", view: view as PlayerView };
  }
  const view = match[3] || "command";
  if (!wardenViews.includes(view as WardenView)) return { mode: "NotFound" };
  return { mode: "DmSession", gameId: id, view: view as WardenView };
}

export function routePath(route: RootModes | Exclude<AppRoute, { mode: "NotFound" }>): string {
  switch (route.mode) {
    case "MainMenu": return "/";
    case "CreateCharacter": return "/characters/new";
    case "PlayerSession": {
      const query = route.sessionCode ? `?${new URLSearchParams({ session: route.sessionCode })}` : "";
      return `/player/${encodeURIComponent(route.characterId)}/${"view" in route ? route.view : "character"}${query}`;
    }
    case "DmSession": return `/warden/${encodeURIComponent(route.gameId)}/${"view" in route ? route.view : "command"}`;
  }
}
