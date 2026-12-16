import { describe, expect, it } from "vitest";
import { parseRoute, playerViews, routePath, wardenViews } from "./routes";

describe("v0.2.0 workspace routes", () => {
  it("round-trips every player view including session code", () => {
    for (const view of playerViews) {
      const route = { mode: "PlayerSession" as const, characterId: "saved-id", sessionCode: "code+?", view };
      const url = new URL(routePath(route), "https://example.test");
      expect(parseRoute(url.pathname, url.search)).toEqual(route);
    }
  });
  it("round-trips every Warden tool", () => {
    for (const view of wardenViews) {
      const route = { mode: "DmSession" as const, gameId: "game-id", view };
      expect(parseRoute(routePath(route))).toEqual(route);
    }
  });
  it("supports default views and creation", () => {
    expect(parseRoute("/player/abc")).toEqual({ mode: "PlayerSession", characterId: "abc", sessionCode: "", view: "character" });
    expect(parseRoute("/warden/abc/")).toEqual({ mode: "DmSession", gameId: "abc", view: "crew" });
    expect(parseRoute("/characters/new")).toEqual({ mode: "CreateCharacter" });
    expect(parseRoute("/")).toEqual({ mode: "MainMenu" });
  });
  it("handles invalid URLs without throwing", () => {
    for (const path of ["/random", "/player/%", "/player/abc/bad", "/warden/abc/bad", "/player/a%2Fb"]) expect(parseRoute(path)).toEqual({ mode: "NotFound" });
  });
});
