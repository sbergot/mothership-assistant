import { ReactNode, useContext, useEffect, useState } from "react";
import { SessionPanelContext } from "./sessionPanelContext";
import { ChatIcon, EyeSlashIcon } from "./Icons";

export type CompanionIconName =
  | "home"
  | "character"
  | "roll"
  | "online"
  | "gear"
  | "crew"
  | "tables"
  | "timers"
  | "connections"
  | "library"
  | "ships"
  | "command"
  | "campaign"
  | "journal"
  | "encounter"
  | "map";

export interface CompanionNavItem {
  id: string;
  label: string;
  icon: CompanionIconName;
  onClick(): void;
  active?: boolean;
  badge?: string | number;
  disabled?: boolean;
  title?: string;
}

interface Props {
  items: CompanionNavItem[];
  footer?: ReactNode;
  brandLabel?: string;
  onHome?(): void;
}

function Glyph({ name }: { name: CompanionIconName }) {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  const paths: Record<CompanionIconName, ReactNode> = {
    command: <><rect x="3" y="3" width="18" height="18" rx="1.5"/><path d="M3 9h18M10 9v12M6 6h2M11 6h2M14 13h4M14 17h4"/></>,
    journal: <><rect x="4" y="3" width="17" height="18" rx="1"/><path d="M8 3v18M2 7h4M2 12h4M2 17h4M11 7h6M11 11h6M11 15h4"/></>,
    campaign: <><path d="M4 5l5-2 6 2 5-2v16l-5 2-6-2-5 2zM9 3v16M15 5v16"/></>,
    map: <><rect x="3" y="3" width="18" height="18" rx="1.5"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/><circle cx="15" cy="9" r="3" fill="currentColor"/></>,
    encounter: <><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></>,
    home: <><path d="M3 11 12 3l9 8M5 10v10h14V10M10 20v-6h4v6" /></>,
    character: <><circle cx="12" cy="8" r="3.2" /><path d="M5.5 19c.7-3.1 3-4.8 6.5-4.8s5.8 1.7 6.5 4.8" /><rect x="3.5" y="2.5" width="17" height="19" rx="2.5" /></>,
    roll: <><rect x="3.5" y="3.5" width="17" height="17" rx="3" /><circle cx="8" cy="8" r=".8" fill="currentColor" /><circle cx="16" cy="8" r=".8" fill="currentColor" /><circle cx="12" cy="12" r=".8" fill="currentColor" /><circle cx="8" cy="16" r=".8" fill="currentColor" /><circle cx="16" cy="16" r=".8" fill="currentColor" /></>,
    online: <><path d="M4 9a12 12 0 0 1 16 0" /><path d="M7 12a7.5 7.5 0 0 1 10 0" /><path d="M10 15a3 3 0 0 1 4 0" /><circle cx="12" cy="18.5" r=".8" fill="currentColor" /></>,
    gear: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-1.8 1.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5v.2h-2.6v-.2a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1-1.8-1.8.1-.1A1.7 1.7 0 0 0 8 15a1.7 1.7 0 0 0-1.5-1H6.3v-2.6h.2A1.7 1.7 0 0 0 8 10a1.7 1.7 0 0 0-.3-1.9l-.1-.1 1.8-1.8.1.1a1.7 1.7 0 0 0 1.9.3 1.7 1.7 0 0 0 1-1.5v-.2H15v.2a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1 1.8 1.8-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.5 1h.2v2.6h-.2a1.7 1.7 0 0 0-1.5 1z" /></>,
    crew: <><circle cx="9" cy="8" r="3" /><path d="M3.5 19c.5-2.8 2.4-4.3 5.5-4.3s5 1.5 5.5 4.3" /><path d="M16 5.5a3 3 0 0 1 0 5.8M17 14.8c2 .5 3.2 1.9 3.5 4.2" /></>,
    tables: <><rect x="3" y="4" width="18" height="16" rx="1.5" /><path d="M3 9h18M9 4v16M15 4v16" /></>,
    timers: <><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.8 1.7M9 2h6M12 2v3" /></>,
    connections: <><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="6" r="2.5" /><circle cx="18" cy="18" r="2.5" /><path d="m8.2 10.8 7.5-3.6M8.2 13.2l7.5 3.6" /></>,
    library: <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 1 4 17.5z" /><path d="M4 5.5v12M8 7h8M8 11h8M8 15h5" /></>,
    ships: <><path d="M12 3 4 8l2 9h12l2-9z" /><path d="M4 8h16M8 17l-2 3M16 17l2 3M12 8v9" /></>,
  };
  return <svg viewBox="0 0 24 24" aria-hidden="true" {...common}>{paths[name]}</svg>;
}

export function CompanionSidebar({ items, footer, brandLabel = "COMPANION", onHome }: Props) {
  const messagePanel = useContext(SessionPanelContext);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return window.localStorage.getItem("mothership-sidebar-collapsed") === "true";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem("mothership-sidebar-collapsed", String(collapsed));
    } catch {
      // The sidebar remains usable when browser storage is unavailable.
    }
  }, [collapsed]);

  return (
    <aside className={`companion-sidebar${collapsed ? " is-collapsed" : ""}`} aria-label="Application navigation">
      <div className="companion-sidebar-brand">
        <span className="companion-sidebar-mark" aria-hidden="true">M</span>
        <span className="companion-sidebar-brand-copy">
          <strong>MOTHERSHIP</strong>
          <small>{brandLabel}</small>
        </span>
        {messagePanel && <button type="button" className="companion-mobile-chat" aria-label={messagePanel.visible?"Hide session messages":"Show session messages"} aria-pressed={messagePanel.visible} onClick={messagePanel.toggle} title={messagePanel.visible?"Hide session messages":"Show session messages"}>{messagePanel.visible?<EyeSlashIcon/>:<ChatIcon/>}</button>}
        <button
          type="button"
          className="companion-sidebar-toggle"
          onClick={() => setCollapsed((value) => !value)}
          aria-label={collapsed ? "Expand navigation" : "Collapse navigation"}
          aria-expanded={!collapsed}
          aria-controls="companion-sidebar-navigation"
          title={collapsed ? "Expand navigation" : "Collapse navigation"}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            {collapsed ? <path d="m9 5 7 7-7 7" /> : <path d="m15 5-7 7 7 7" />}
          </svg>
        </button>
      </div>
      <nav id="companion-sidebar-navigation" className="companion-sidebar-nav">
        {(onHome ? [{ id: "home", label: "Main menu", title: "Back to main menu", icon: "home" as const, onClick: onHome }, ...items] : items).map((item: CompanionNavItem) => (
          <button
            key={item.id}
            type="button"
            className={`companion-sidebar-item${item.active ? " is-active" : ""}`}
            onClick={item.onClick}
            disabled={item.disabled}
            title={item.title ?? item.label}
            aria-label={item.title ?? item.label}
            aria-current={item.active ? "page" : undefined}
          >
            <span className="companion-sidebar-icon"><Glyph name={item.icon} /></span>
            <span className="companion-sidebar-label">{item.label}</span>
            {item.badge !== undefined && <span className="companion-sidebar-badge">{item.badge}</span>}
          </button>
        ))}
      </nav>
      {footer && <div className="companion-sidebar-footer">{footer}</div>}
    </aside>
  );
}
