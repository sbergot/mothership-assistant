import { Children } from "./types";

export function Layout({ children }: Children) {
  return (
    <div className="min-h-screen w-full bg-mother-1 text-mother-6">
      <div className="mx-auto w-full max-w-[1500px] px-3 py-3 sm:px-5 sm:py-4">
        <header className="mb-4 border-b border-mother-3 pb-3">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h1 className="text-lg sm:text-xl font-black uppercase tracking-[0.12em]">
              <a href="/">{import.meta.env.VITE_TITLE}</a>
            </h1>
            <span className="text-xs text-mother-4">Mothership sci-fi horror RPG companion</span>
          </div>
          <nav className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-mother-4">
            <a className="hover:text-mother-6 underline" href="https://www.tuesdayknightgames.com" target="_blank" rel="noreferrer">Tuesday Knight Games</a>
            <a className="hover:text-mother-6 underline" href="https://github.com/sbergot/mothership-assistant/issues" target="_blank" rel="noreferrer">Report a bug</a>
            <a className="hover:text-mother-6 underline" href="https://discordapp.com/channels/461670627468771329/1097053365004939314" target="_blank" rel="noreferrer">Discord</a>
          </nav>
        </header>
        <main className="text-sm leading-snug">{children}</main>
      </div>
    </div>
  );
}
