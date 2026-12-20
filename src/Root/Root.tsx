import { CharacterCreation } from "CharacterCreation/CharacterCreation";
import { DmSession } from "DmSession/DmSession";
import { MainMenu } from "MainMenu/MainMenu";
import { PlayerSession } from "PlayerSession/PlayerSession";
import { useCallback, useEffect, useState } from "react";
import { Character, Game } from "Rules/types";
import { createRepository } from "Services/storageServices";
import { Schema } from "./types";
import { AppRoute, parseRoute, routePath } from "./routes";
import useLocalStorage from "Services/useLocalStorageCompat";

const useCharacterRepo = createRepository<Character>("characters");
const useGamesRepo = createRepository<Game>("games");
const readLocation = () => parseRoute(window.location.pathname, window.location.search);

export function Root() {
  const characterRepo = useCharacterRepo();
  const gamesRepo = useGamesRepo();
  useLocalStorage<Schema>("schema", { version: "1.0" });
  const [route, setRoute] = useState<AppRoute>(readLocation);
  useEffect(() => {
    const onPopState = () => setRoute(readLocation());
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);
  const navigate = useCallback((next: Parameters<typeof routePath>[0]) => {
    const invite = next.mode === "CreateCharacter" ? new URLSearchParams(window.location.search).get("session") : null;
    const path = routePath(next) + (invite ? `?${new URLSearchParams({session: invite})}` : "");
    if (path !== window.location.pathname + window.location.search) {
      window.history.pushState(null, "", path);
    }
    setRoute(readLocation());
    window.scrollTo(0, 0);
  }, []);
  const goHome = useCallback(() => navigate({ mode: "MainMenu" }), [navigate]);

  function unavailable(message: string) {
    return <div className="main-menu-shell route-unavailable"><h1>Workspace unavailable</h1><p>{message}</p><button className="sheet-dark-button" onClick={goHome}>Back to main menu</button></div>;
  }

  if (route.mode === "MainMenu") {
    return <MainMenu characterEntries={characterRepo.getEntries()} deleteCharacterEntry={characterRepo.deleteEntry}
      saveNewCharacter={characterRepo.saveNew} gameEntries={gamesRepo.getEntries()} deleteGameEntry={gamesRepo.deleteEntry}
      saveNewGame={gamesRepo.saveNew} setMode={navigate} reloadCharacters={characterRepo.reload} reloadGames={gamesRepo.reload} />;
  }
  if (route.mode === "CreateCharacter") {
    return <CharacterCreation onComplete={(c) => {
      const characterId = characterRepo.saveNew(c);
      navigate({ mode: "PlayerSession", characterId, sessionCode: new URLSearchParams(window.location.search).get("session") || "", view: "character" });
    }} onCancel={goHome} />;
  }
  if (route.mode === "PlayerSession") {
    const entry = characterRepo.getEntries().find((item) => item.id === route.characterId);
    if (!entry) return unavailable("This character is not saved in this browser. Import its backup or choose another character from the main menu.");
    return <PlayerSession key={`${route.characterId}:${route.sessionCode}`} character={entry.value}
      setCharacter={(setter) => characterRepo.update(route.characterId, setter)} sessionCode={route.sessionCode}
      view={route.view} onViewChange={(view) => navigate({ ...route, view })} onHome={goHome}
      onSessionChange={(sessionCode) => navigate({ ...route, sessionCode: sessionCode.trim(), view: "online" })} />;
  }
  if (route.mode === "DmSession") {
    const entry = gamesRepo.getEntries().find((item) => item.id === route.gameId);
    if (!entry) return unavailable("This Warden game is not saved in this browser. Import its backup or choose another game from the main menu.");
    return <DmSession key={route.gameId} gameId={route.gameId} game={entry.value} setGame={(setter) => gamesRepo.update(route.gameId, setter)}
      view={route.view} onViewChange={(view) => navigate({ ...route, view })} onHome={goHome} />;
  }
  return <div className="main-menu-shell route-unavailable"><h1>Page not found</h1><p>This address does not match a Mothership Assistant page. Your saved data is unchanged.</p><button className="sheet-dark-button" onClick={goHome}>Back to main menu</button></div>;
}
