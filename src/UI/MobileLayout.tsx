import { useEffect, useRef, useState } from "react";
import { SessionPanelContext } from "./sessionPanelContext";
import { ChatIcon, EyeSlashIcon } from "./Icons";
import { RoundButton } from "./Atoms";

interface Props {
  leftPart: React.ReactNode;
  rightPart: React.ReactNode;
}

/**
 * Session layout shared by players and Wardens.
 *
 * The character/Warden workspace gets the full width by default. The message
 * log is an optional, non-overlapping side column on wide screens and a second
 * row on narrow screens, opened from the floating toggle.
 */
export function MobileLayout({ leftPart, rightPart }: Props) {
  const [isMessagePanelVisible, setIsMessagePanelVisible] = useState(false);
  const panelRef = useRef<HTMLElement|null>(null);
  const toggle = () => setIsMessagePanelVisible(visible => !visible);
  useEffect(() => {
    if (isMessagePanelVisible && !document.body.classList.contains("map-immersive-active") && window.matchMedia("(max-width:760px)").matches) {
      panelRef.current?.scrollIntoView({block:"start",behavior:"auto"});
    }
  }, [isMessagePanelVisible]);
  const gridColumns = isMessagePanelVisible
    ? "xl:grid-cols-[minmax(0,1fr)_minmax(22rem,380px)]"
    : "grid-cols-1";

  return (
    <SessionPanelContext.Provider value={{visible:isMessagePanelVisible,toggle}}>
      <div className={`grid min-w-0 grid-cols-1 items-start gap-4 ${gridColumns}`}>
        <section className="min-w-0 w-full">{leftPart}</section>

        {isMessagePanelVisible && (
          <aside
            ref={panelRef}
            className="min-w-0 w-full session-message-column"
            aria-label="Session messages and revealed information"
          >
            <div className="session-right-part min-w-0 w-full">{rightPart}</div>
          </aside>
        )}
      </div>

      <div className="session-floating-toggle fixed bottom-5 right-5 z-30 visible print:invisible">
        <RoundButton
          onClick={toggle}
          ariaLabel={isMessagePanelVisible ? "Hide session messages" : "Show session messages"}
        >
          {isMessagePanelVisible ? <EyeSlashIcon /> : <ChatIcon />}
        </RoundButton>
      </div>
    </SessionPanelContext.Provider>
  );
}
