import { useState } from "react";
import { ChatIcon, EyeIcon, EyeSlashIcon, XIcon } from "./Icons";
import { RoundButton } from "./Atoms";

interface Props {
  leftPart: React.ReactNode;
  rightPart: React.ReactNode;
}

export function MobileLayout({ leftPart, rightPart }: Props) {
  const [isMessagePanelVisible, setIsMessagePanelVisible] = useState(false);
  const visibilityClasses = isMessagePanelVisible
    ? "opacity-100 visible"
    : "opacity-0 invisible lg:opacity-100 lg:visible";
  return (
    <>
      <div className="flex flex-col lg:flex-row gap-3">
        <div className="w-full lg:max-w-[48rem] lg:flex-1 min-w-0">{leftPart}</div>
        <div
          className={`transition-all session-right-part ${visibilityClasses}`}
        >
          {rightPart}
        </div>
      </div>
      <div className="fixed bottom-5 right-5 z-30 print:invisible visible lg:invisible">
        <RoundButton onClick={() => setIsMessagePanelVisible((v) => !v)}>
          {isMessagePanelVisible ? <EyeSlashIcon /> : <EyeIcon />}
        </RoundButton>
      </div>
    </>
  );
}
