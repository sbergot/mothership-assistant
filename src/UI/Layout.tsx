import { Children } from "./types";

export function Layout({ children }: Children) {
  return (
    <div className="min-h-screen w-full bg-mother-2 text-mother-6">
      <header className="sticky top-0 z-30 border-b border-black/10 bg-mother-5 text-white shadow-sm">
        <div className="mx-auto flex w-full max-w-[1280px] flex-wrap items-center justify-between gap-3 px-3 py-3 sm:px-5">
          <a href="/" className="flex min-w-0 items-center gap-3 no-underline" aria-label="Mothership Assistant home">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-sm font-black tracking-tight">M</span>
            <span className="min-w-0">
              <span className="block text-sm font-extrabold leading-tight tracking-[0.08em]">MOTHERSHIP</span>
              <span className="block text-[10px] font-medium leading-tight tracking-[0.12em] text-white/65">ASSISTANT</span>
            </span>
          </a>
          <nav className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-white/75" aria-label="Project links">
            <a className="transition-colors hover:text-white" href="https://www.tuesdayknightgames.com" target="_blank" rel="noreferrer">Tuesday Knight Games</a>
            <a className="transition-colors hover:text-white" href="https://github.com/sbergot/mothership-assistant/issues" target="_blank" rel="noreferrer">Report a bug</a>
            <a className="transition-colors hover:text-white" href="https://discordapp.com/channels/461670627468771329/1097053365004939314" target="_blank" rel="noreferrer">Discord</a>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[1280px] px-3 py-4 text-sm sm:px-5 sm:py-6">
        {children}
      </main>
    </div>
  );
}
