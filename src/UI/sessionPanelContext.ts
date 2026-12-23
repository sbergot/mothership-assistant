import { createContext } from "react";
/** Shared with the companion rail so narrow screens can open chat without obscuring controls. */
export const SessionPanelContext = createContext<{visible:boolean;toggle():void}|null>(null);
