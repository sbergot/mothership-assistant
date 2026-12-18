import { ChangeEvent, MouseEvent as ReactMouseEvent, useEffect, useMemo, useRef, useState } from "react";
import {
  deletePortrait,
  formatPortraitSize,
  getPortraitDataUrl,
  importPortraitFiles,
  listPortraits,
  PortraitRecord,
} from "Services/portraitLibrary";

interface Props {
  value?: string;
  onChange(value: string): void;
  compact?: boolean;
}

interface PortraitView extends PortraitRecord {
  objectUrl: string;
}

export function PortraitPicker({ value, onChange, compact }: Props) {
  const folderInputRef = useRef<HTMLInputElement>(null);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [portraits, setPortraits] = useState<PortraitView[]>([]);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [importing, setImporting] = useState(false);
  const [importProgress, setImportProgress] = useState({ processed: 0, total: 0 });
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [selectingId, setSelectingId] = useState<string | null>(null);

  useEffect(() => {
    if (!libraryOpen) return;
    let active = true;
    let objectUrls: string[] = [];
    setLoading(true);
    setError("");
    listPortraits()
      .then((records) => {
        if (!active) return;
        const views = records.map((record) => {
          const objectUrl = URL.createObjectURL(record.blob);
          objectUrls.push(objectUrl);
          return { ...record, objectUrl };
        });
        setPortraits(views);
      })
      .catch((reason) => {
        if (active) setError(reason instanceof Error ? reason.message : "Could not load the portrait library.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      objectUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [libraryOpen, refreshKey]);

  useEffect(() => {
    if (!libraryOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !importing && !selectingId) setLibraryOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [libraryOpen, importing, selectingId]);

  const filteredPortraits = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return portraits;
    return portraits.filter((portrait) =>
      `${portrait.name} ${portrait.folder} ${portrait.relativePath}`.toLowerCase().includes(normalized)
    );
  }, [portraits, query]);

  async function handleFolderImport(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    if (!files.length) return;
    setImporting(true);
    setError("");
    setNotice("");
    setImportProgress({ processed: 0, total: files.length });
    try {
      const result = await importPortraitFiles(files, (processed, total) => setImportProgress({ processed, total }));
      setNotice(`${result.added} added · ${result.duplicates} duplicates skipped · ${result.unsupported} unsupported files ignored · ${result.failed} failed.`);
      setRefreshKey((current) => current + 1);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Folder import failed.");
    } finally {
      setImporting(false);
    }
  }

  async function choosePortrait(portrait: PortraitView) {
    setSelectingId(portrait.id);
    setError("");
    try {
      const dataUrl = await getPortraitDataUrl(portrait.id);
      onChange(dataUrl);
      setLibraryOpen(false);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not select this portrait.");
      setRefreshKey((current) => current + 1);
    } finally {
      setSelectingId(null);
    }
  }

  async function removePortrait(event: ReactMouseEvent<HTMLButtonElement>, portrait: PortraitView) {
    event.stopPropagation();
    if (!window.confirm(`Remove “${portrait.name}” from the local portrait library? Existing characters using this image will keep their saved portrait.`)) return;
    try {
      await deletePortrait(portrait.id);
      setNotice(`Removed ${portrait.name} from the library.`);
      setRefreshKey((current) => current + 1);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not remove this portrait.");
    }
  }


  function openFolderPicker() {
    if (!folderInputRef.current) return;
    folderInputRef.current.setAttribute("webkitdirectory", "");
    folderInputRef.current.setAttribute("directory", "");
    folderInputRef.current.click();
  }

  return (
    <>
      <div className={`portrait-picker ${compact ? "portrait-picker-compact" : "portrait-picker-full"}`}>
        <div className="portrait-picker-preview" aria-label="Current character portrait">
          <div className={`portrait-picker-placeholder${value ? " is-covered" : ""}`}>
            <span className="portrait-picker-placeholder-mark">M</span>
            <span>No portrait</span>
          </div>
          {value && (
            <img
              src={value}
              alt="Selected character portrait"
              onError={(event) => { event.currentTarget.style.display = "none"; event.currentTarget.previousElementSibling?.classList.remove("is-covered"); }}
            />
          )}
        </div>
        <div className="portrait-picker-controls">
          <button type="button" className="portrait-library-button" onClick={() => { setLibraryOpen(true); setNotice(""); setError(""); }}>
            Browse portrait library
          </button>
          <input ref={folderInputRef} type="file" accept="image/*" multiple className="sr-only" onChange={handleFolderImport} />
          {value && <button type="button" className="portrait-remove-button" onClick={() => onChange("")}>Remove portrait</button>}
          <span className="portrait-picker-hint">Import a folder once from the library, then choose portraits here.</span>
        </div>
      </div>

      {libraryOpen && (
        <div className="portrait-library-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !importing && !selectingId) setLibraryOpen(false); }}>
          <section className="portrait-library-dialog" role="dialog" aria-modal="true" aria-labelledby="portrait-library-title">
            <header className="portrait-library-header">
              <div>
                <div className="portrait-library-kicker">LOCAL COLLECTION</div>
                <h2 id="portrait-library-title">Portrait library</h2>
                <p>{portraits.length} portraits available on this device</p>
              </div>
              <button type="button" className="portrait-library-close" aria-label="Close portrait library" onClick={() => setLibraryOpen(false)} disabled={importing || !!selectingId}>×</button>
            </header>

            <div className="portrait-library-toolbar">
              <label className="portrait-library-search">
                <span className="sr-only">Search portraits</span>
                <span aria-hidden="true">⌕</span>
                <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search names or folders…" />
              </label>
              <button type="button" className="portrait-library-import" onClick={openFolderPicker} disabled={importing}>
                {importing ? "Importing…" : "Import portrait folder"}
              </button>
            </div>

            {importing && (
              <div className="portrait-library-progress" role="status">
                <div><span>Importing portraits</span><strong>{importProgress.processed} / {importProgress.total}</strong></div>
                <span className="portrait-library-progress-track"><i style={{ width: `${importProgress.total ? (importProgress.processed / importProgress.total) * 100 : 0}%` }} /></span>
              </div>
            )}
            {notice && <p className="portrait-library-notice" role="status">{notice}</p>}
            {error && <p className="portrait-library-error" role="alert">{error}</p>}

            <div className="portrait-library-content">
              {loading ? (
                <div className="portrait-library-empty">Loading your portrait collection…</div>
              ) : filteredPortraits.length ? (
                <div className="portrait-library-grid">
                  {filteredPortraits.map((portrait) => (
                    <div className="portrait-library-card" key={portrait.id}>
                      <button type="button" className="portrait-library-select" onClick={() => choosePortrait(portrait)} disabled={!!selectingId} aria-label={`Use ${portrait.name} portrait`}>
                        <span className="portrait-library-image-wrap"><img src={portrait.objectUrl} alt="" loading="lazy" /></span>
                        <span className="portrait-library-card-name">{portrait.name}</span>
                        <span className="portrait-library-card-meta">{portrait.folder} · {formatPortraitSize(portrait.size)}</span>
                        {selectingId === portrait.id && <span className="portrait-library-selecting">Applying…</span>}
                      </button>
                      <button type="button" className="portrait-library-delete" onClick={(event) => removePortrait(event, portrait)} aria-label={`Remove ${portrait.name} from library`} title="Remove from library">×</button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="portrait-library-empty">
                  <span className="portrait-library-empty-mark">M</span>
                  <strong>{portraits.length ? "No portraits match your search" : "Your portrait library is empty"}</strong>
                  <p>{portraits.length ? "Try another name or folder." : "Choose Import portrait folder to add a whole collection. Images are resized and stored locally on this device."}</p>
                  {!portraits.length && <button type="button" className="portrait-library-import" onClick={openFolderPicker}>Import portrait folder</button>}
                </div>
              )}
            </div>

            <footer className="portrait-library-footer">
              <span>Stored locally in this browser · Available to characters, NPCs and contractors</span>
              <a href="https://ashen-victor.itch.io/sci-fi-character-portraits-poject" target="_blank" rel="noreferrer">Ashen-Victor portrait pack</a>
            </footer>
          </section>
        </div>
      )}
    </>
  );
}
