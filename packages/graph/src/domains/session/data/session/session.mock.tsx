import { act, render } from "@testing-library/react";
import { useContext } from "react";
import type { ReactNode } from "react";

import type { GraphEvaluation, GraphProps } from "@/contract";
import { SMALL_ANALYSIS } from "@/shared/testing/analyses";

import type { Session, SessionActions } from "./session.types";
import { SessionActionsContext, SessionContext } from "./sessionContext";
import { SessionProvider } from "./SessionProvider";

/** The evaluation that a session starts with when the spec gives none: the one of the small project */
export const SMALL_EVALUATION: GraphEvaluation = {
  status: "current",
  analysis: SMALL_ANALYSIS,
};

/** What the host passes to the session of a spec */
export type SessionRenderOptions = Pick<GraphProps, "onOpen"> & {
  /** The evaluation that the session starts with; {@link SMALL_EVALUATION} when it is not given */
  readonly evaluation?: GraphEvaluation;
};

/** What {@link renderInSession} returns */
export type SessionRender = {
  /** What the user can do, to act on the session as another part of the graph would. Each action renders what it changes before it returns */
  readonly actions: SessionActions;
  /** What the session has now, to read what a component changed in it */
  readonly session: { readonly current: Session };
  /** Passes another evaluation, as the host does */
  readonly receive: (evaluation: GraphEvaluation) => void;
};

/** What {@link renderHookInSession} returns */
export type SessionHookRender<Result> = SessionRender & {
  /** What the hook returned in each render, in order */
  readonly results: readonly Result[];
  /** What the hook returned in the last render */
  readonly result: { readonly current: Result };
};

/**
 * Renders the actions of a session inside `act`, so that a spec reads what they change.
 * @param actions The actions of the provider.
 * @returns The same actions, which render before they return.
 */
function actOn(actions: SessionActions): SessionActions {
  return {
    changeOptions: (transition) => act(() => actions.changeOptions(transition)),
    setExpanded: (id, isExpanded) =>
      act(() => actions.setExpanded(id, isExpanded)),
    select: (selection) => act(() => actions.select(selection)),
    showView: (viewId) => act(() => actions.showView(viewId)),
    setAnimations: (animations) => act(() => actions.setAnimations(animations)),
  };
}

/**
 * Renders a connected component inside a `SessionProvider`, so that a spec can drive it through the page, act on the session, read it and pass evaluations.
 * @param ui The component, or the components, to render.
 * @param options What the host passes.
 * @param options.evaluation The evaluation that the session starts with; {@link SMALL_EVALUATION} when it is not given.
 * @param options.onOpen Called when the user asks to open something. Nothing can be opened when it is not given.
 * @returns The actions of the session, what it has, and the function that passes another evaluation.
 */
export function renderInSession(
  ui: ReactNode,
  { evaluation = SMALL_EVALUATION, onOpen }: SessionRenderOptions = {}
): SessionRender {
  const holder: { actions?: SessionActions; session?: Session } = {};

  /**
   * Hands to the spec what the provider gives.
   * @returns Nothing to render.
   */
  function SessionProbe(): null {
    holder.actions = useContext(SessionActionsContext) ?? undefined;
    holder.session = useContext(SessionContext) ?? undefined;
    return null;
  }

  /**
   * Draws the session with an evaluation.
   * @param current The evaluation.
   * @returns The provider with the component.
   */
  function draw(current: GraphEvaluation): ReactNode {
    return (
      <SessionProvider evaluation={current} onOpen={onOpen}>
        <SessionProbe />
        {ui}
      </SessionProvider>
    );
  }

  const { rerender } = render(draw(evaluation));

  return {
    // The probe renders with the provider, so both are there once `render` returns
    actions: actOn(holder.actions as SessionActions),
    session: {
      get current(): Session {
        return holder.session as Session;
      },
    },
    receive: (next) => rerender(draw(next)),
  };
}

/**
 * Renders a hook inside a `SessionProvider`, so that a spec can act on the session as another part of the graph would.
 * @param useHook The hook, or a function that calls several.
 * @param options What the host passes, as {@link renderInSession} takes it.
 * @returns What {@link renderInSession} returns, and what the hook returned.
 */
export function renderHookInSession<Result>(
  useHook: () => Result,
  options?: SessionRenderOptions
): SessionHookRender<Result> {
  const results: Result[] = [];

  /**
   * Calls the hook in a component and remembers what it returned.
   * @returns Nothing to render.
   */
  function HookProbe(): null {
    results.push(useHook());
    return null;
  }

  return {
    ...renderInSession(<HookProbe />, options),
    results,
    result: {
      get current(): Result {
        return results[results.length - 1];
      },
    },
  };
}
