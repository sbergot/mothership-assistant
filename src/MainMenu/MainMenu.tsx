import {ContentWorkspace} from "Content/ContentWorkspace";
import { emptyCampaign, normalizeCampaign, parseCampaignBackup } from "Campaign/campaignState";
import { useMemo, useState } from "react";
import { Entry } from "BaseTypes";
import { RootModes } from "Root/types";
import { Character, Game } from "Rules/types";
import {
  Block,
  Button,
  ConfirmationButton,
  DividerOr,
  FileImport,
  SelectField,
  Title,
} from "UI/Atoms";
import { downloadJson, parseLibraryImport, useLibrary } from "Services/libraryServices";
import { parseCharacterImport, toCompanionAppExport } from "Services/characterImportExport";

function importRepositoryData<T>(key: string, body: string): void {
  const importedData = JSON.parse(body) as Record<string, unknown>;
  if (!importedData || typeof importedData !== "object" || Array.isArray(importedData)) {
    throw new Error("This file is not a valid Mothership Assistant backup.");
  }
  const storedData = JSON.parse(localStorage.getItem(key) || "{}") as Record<string, unknown>;
  localStorage.setItem(key, JSON.stringify({ ...storedData, ...importedData }));
}

interface Props {
  characterEntries: Entry<Character>[];
  deleteCharacterEntry(c: Entry<Character>): void;
  saveNewCharacter(character: Character): string;
  gameEntries: Entry<Game>[];
  deleteGameEntry(c: Entry<Game>): void;
  saveNewGame(game: Game): string;
  setMode(mode: RootModes): void;
  reloadCharacters(): void;
  reloadGames(): void;
}

export function MainMenu({
  characterEntries,
  deleteCharacterEntry,
  saveNewCharacter,
  gameEntries,
  deleteGameEntry,
  saveNewGame,
  setMode,
  reloadCharacters,
  reloadGames,
}: Props) {
  const [sessionCode, setSessionCode] = useState(() => new URLSearchParams(window.location.search).get("session") ?? "");
  const [selectedCharId, setSelectedCharId] = useState("");
  const [selectedGameId, setSelectedGameId] = useState("");
  const [newGameName, setNewGameName] = useState("");
  const [notice, setNotice] = useState("");
  const { library, setLibrary } = useLibrary(false);
  const selectedCharacter = useMemo(
    () => characterEntries.find((entry) => entry.id === selectedCharId),
    [characterEntries, selectedCharId]
  );
  const selectedGame = useMemo(
    () => gameEntries.find((entry) => entry.id === selectedGameId),
    [gameEntries, selectedGameId]
  );

  function importAppCharacters(body: string) {
    try {
      const imported = parseCharacterImport(body);
      imported.forEach(saveNewCharacter);
      reloadCharacters();
      setNotice(`Imported ${imported.length} character${imported.length === 1 ? "" : "s"}.`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Character import failed.");
    }
  }

  return (
    <div className="main-menu-shell">
      <header className="main-menu-brand">
        <span className="companion-sidebar-mark" aria-hidden="true">M</span>
        <span><strong>MOTHERSHIP</strong><small>ASSISTANT · v0.6.0</small></span>
        <nav className="main-menu-links" aria-label="Project links">
          <a href="https://www.tuesdayknightgames.com" target="_blank" rel="noreferrer">Tuesday Knight Games</a>
          <a href="https://github.com/sbergot/mothership-assistant/issues" target="_blank" rel="noreferrer">Report a bug</a>
          <a href="https://discordapp.com/channels/461670627468771329/1097053365004939314" target="_blank" rel="noreferrer">Discord</a>
        </nav>
      </header>
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
      <section className="flex min-w-0 flex-col gap-2">
        <Title>Characters</Title>
        <Block variant="light">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
            <SelectField
              label="Select character"
              value={selectedCharId}
              onChange={setSelectedCharId}
              placeholder="Choose a character"
              options={characterEntries.map((entry) => ({ value: entry.id, label: entry.value.name || "Unnamed character" }))}
            />
            <Button dark disabled={!selectedCharacter} onClick={() => setMode({ mode: "PlayerSession", characterId: selectedCharId, sessionCode: "" })}>Solo session</Button>
          </div>
          {selectedCharacter && (
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-mother-4">
              <span>{selectedCharacter.value.characterClass}</span>
              <span>•</span>
              <span>HP {selectedCharacter.value.health}/{selectedCharacter.value.maxHealth}</span>
              <span>•</span>
              <span>Wounds {selectedCharacter.value.wounds}/{selectedCharacter.value.maxWounds}</span>
            </div>
          )}
          <div className="mt-3 flex flex-wrap gap-2 border-t border-mother-4 pt-3">
            <Button onClick={() => setMode({ mode: "CreateCharacter" })}>Create character</Button>
            <Button light disabled={!selectedCharacter} onClick={() => selectedCharacter && downloadJson(`${selectedCharacter.value.name || "character"}-companion.json`, toCompanionAppExport(selectedCharacter.value))}>Export Companion JSON</Button>
            <Button light onClick={() => downloadJson("mothership-assistant-characters.json", JSON.parse(localStorage.getItem("characters") || "{}"))}>Export all (app backup)</Button>
            <FileImport light label="Import app backup" onLoad={(body) => {
              try { importRepositoryData("characters", body); reloadCharacters(); setNotice("Character backup imported."); }
              catch (error) { setNotice(error instanceof Error ? error.message : "Import failed."); }
            }} />
            <FileImport light label="Import Companion JSON" onLoad={importAppCharacters} />
            <ConfirmationButton
              key={selectedCharId}
              label="Delete character"
              confirmLabel="Confirm deletion"
              light
              disabled={!selectedCharacter}
              onConfirm={() => {
                if (selectedCharacter) deleteCharacterEntry(selectedCharacter);
                setSelectedCharId("");
              }}
            />
          </div>
        </Block>
        <Block variant="light" small>
          <Title>Library backup</Title>
          <details className="mb-2"><summary className="cursor-pointer font-semibold">Community content</summary><ContentWorkspace/></details>
          <div className="flex flex-wrap gap-2">
            <Button dark onClick={() => downloadJson("mothership-assistant-library.json", { app: "mothership-assistant", version: 1, library })}>Export library</Button>
            <FileImport light label="Import library" onLoad={(body) => {
              try {
                const nextLibrary = parseLibraryImport(body);
                if (window.confirm("Replace the current local library with the imported tables?")) {
                  setLibrary(nextLibrary);
                  setNotice("Library imported.");
                }
              } catch (error) {
                setNotice(error instanceof Error ? error.message : "Library import failed.");
              }
            }} />
          </div>
          <p className="mt-2 text-[11px] text-mother-4">Library tables are stored in this browser’s local storage. Export a backup before clearing browser data or moving to another device.</p>
        </Block>
      </section>

      <section className="flex min-w-0 flex-col gap-2">
        <Title>Campaigns & sessions</Title>
        <Block variant="light">
          <div className="flex flex-col gap-2">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-semibold tracking-wide">Session code</span>
                <input className="input" placeholder="Enter a Warden session code" value={sessionCode} onChange={(event) => setSessionCode(event.target.value.trim())} />
              </label>
              <Button dark disabled={!selectedCharacter || !sessionCode} onClick={() => setMode({ mode: "PlayerSession", sessionCode, characterId: selectedCharId })}>Join session</Button>
            </div>
            <DividerOr />
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-semibold tracking-wide">Create a new campaign</span>
                <input className="input" placeholder="Campaign name" value={newGameName} onChange={(event) => setNewGameName(event.target.value)} />
              </label>
              <Button dark disabled={!newGameName.trim()} onClick={() => {
                const newId = saveNewGame({ title: newGameName.trim(), monsters: [], npcs: [], customEntries: [], messages: [], timers: [], ships: [], campaign: emptyCampaign() });
                setMode({ mode: "DmSession", gameId: newId });
              }}>New campaign</Button>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
              <SelectField
                label="Saved campaigns"
                value={selectedGameId}
                onChange={setSelectedGameId}
                placeholder="Choose a campaign"
                options={gameEntries.map((entry) => ({ value: entry.id, label: entry.value.title || "Untitled campaign" }))}
              />
              <Button dark disabled={!selectedGame} onClick={() => selectedGame && setMode({ mode: "DmSession", gameId: selectedGameId })}>Open Command Center</Button>
            </div>
            {selectedGame && <div className="campaign-menu-summary"><strong>{selectedGame.value.title}</strong><span>{normalizeCampaign(selectedGame.value.campaign).status} · {normalizeCampaign(selectedGame.value.campaign).missions.length} missions · {normalizeCampaign(selectedGame.value.campaign).sessions.length} sessions</span><small>{selectedGame.value.monsters.length} threats · {selectedGame.value.npcs.length} NPCs · {selectedGame.value.ships?.length??0} ships</small></div>}
            <div className="flex flex-wrap gap-2 border-t border-mother-4 pt-3">
              <Button light onClick={() => downloadJson("mothership-assistant-games.json", JSON.parse(localStorage.getItem("games") || "{}"))}>Export games</Button>
              <FileImport light label="Import games" onLoad={(body) => {
                try {
                  const imported = parseCampaignBackup(body);
                  const local = JSON.parse(localStorage.getItem("games") || "{}") as Record<string,unknown>;
                  const conflicts = Object.keys(imported).filter(id => Object.prototype.hasOwnProperty.call(local,id));
                  if (conflicts.length && !window.confirm(`Replace ${conflicts.length} existing campaign(s) with the backup? Export your current games first if needed.`)) return;
                  localStorage.setItem("games",JSON.stringify({...local,...imported}));
                  reloadGames(); setNotice(`Imported ${Object.keys(imported).length} campaign(s).`);
                }
                catch (error) { setNotice(error instanceof Error ? error.message : "Import failed."); }
              }} />
              <ConfirmationButton
                key={selectedGameId}
                label="Delete campaign"
                confirmLabel="Confirm deletion"
                light
                disabled={!selectedGame}
                onConfirm={() => {
                  if (selectedGame) deleteGameEntry(selectedGame);
                  setSelectedGameId("");
                }}
              />
            </div>
          </div>
        </Block>
      </section>
      {notice && (
        <div className="col-span-full rounded-md border border-mother-4 bg-mother-2 px-3 py-2 text-xs" role="status">
          <div className="flex items-center justify-between gap-2">
            <span>{notice}</span>
            <button type="button" className="underline" onClick={() => setNotice("")}>Dismiss</button>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
