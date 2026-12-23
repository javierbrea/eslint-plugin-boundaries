import { createContext } from "react";

import type { Session, SessionActions } from "./session.types";

/** What there is to show. `SessionProvider` provides it; the hooks of the session read it */
export const SessionContext = createContext<Session | null>(null);

/** What the user does. It has its own context, whose value never changes, so that a component that only acts does not render again with the state */
export const SessionActionsContext = createContext<SessionActions | null>(null);
