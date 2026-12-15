import { useState } from "react";
import { EyeIcon, EyeSlashIcon } from "./Icons";
import { RoundButton } from "./Atoms";

interface Props {
  leftPart: React.ReactNode;
  rightPart: React.ReactNode;
}

/**
 * Session layout shared by players and Wardens.
 *
 * On wide screens the character/Warden workspace and message log occupy
 * independent grid columns. On smaller screens the log is placed after the
 * main workspace and can be shown/hidden with the floating toggle.
 */
export function MobileLayout({ leftPart, rightPart }: Props) {
  const [isMessagePanelVisible, setIsMessagePanelVisible] = useState(false);

  return (
    <>
      <div className="grid min-w-0 grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(20rem,0.85fr)]">
        <section className="min-w-0 w-full">{leftPart}</section>

        <aside
          className={`min-w-0 w-full ${
            isMessagePanelVisible ? "block" : "hidden xl:block"
          }`}
          aria-label="Session messages and revealed information"
        >
          <div className="session-right-part min-w-0 w-full">{rightPart}</div>
        </aside>
      </div>

      <div className="fixed bottom-5 right-5 z-30 visible print:invisible xl:hidden">
        <RoundButton
          onClick={() => setIsMessagePanelVisible((visible) => !visible)}
          ariaLabel={isMessagePanelVisible ? "Hide messages" : "Show messages"}
        >
          {isMessagePanelVisible ? <EyeSlashIcon /> : <EyeIcon />}
        </RoundButton>
      </div>
    </>
  );
}
