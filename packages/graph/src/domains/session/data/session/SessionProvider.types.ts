import type { ReactNode } from "react";

import type { GraphProps } from "@/contract";

/** Props of {@link SessionProvider} */
export type SessionProviderProps = Pick<GraphProps, "evaluation" | "onOpen"> & {
  /** What reads the session */
  readonly children: ReactNode;
};
