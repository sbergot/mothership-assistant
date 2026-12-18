import { Children } from "./types";

/** Full-bleed application canvas. Player and Warden sessions provide their own Companion sidebar. */
export function Layout({ children }: Children) {
  return (
    <div className="min-h-screen w-full bg-[#eeeeef] text-[#222428]">
      <main className="min-h-screen w-full max-w-none p-0 text-sm">{children}</main>
    </div>
  );
}
