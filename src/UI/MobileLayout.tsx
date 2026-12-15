import { useState } from "react";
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
  const gridColumns = isMessagePanelVisible
    ? "xl:grid-cols-[minmax(0,1fr)_minmax(22rem,380px)]"
    : "grid-cols-1";

  return (
    <>
      <div className={`grid min-w-0 grid-cols-1 items-start gap-4 ${gridColumns}`}>
        <section className="min-w-0 w-full">{leftPart}</section>

        {isMessagePanelVisible && (
          <aside
            className="min-w-0 w-full"
            aria-label="Session messages and revealed information"
          >
            <div className="session-right-part min-w-0 w-full">{rightPart}</div>
          </aside>
        )}
      </div>

      <div className="fixed bottom-5 right-5 z-30 visible print:invisible">
        <RoundButton
          onClick={() => setIsMessagePanelVisible((visible) => !visible)}
          ariaLabel={isMessagePanelVisible ? "Hide session messages" : "Show session messages"}
        >
          {isMessagePanelVisible ? <EyeSlashIcon /> : <ChatIcon />}
        </RoundButton>
      </div>
    </>
  );
}
