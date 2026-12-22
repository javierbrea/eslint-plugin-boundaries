import { StrictMode, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";

import "@boundaries/design-tokens/tokens.css";
import "@boundaries/design-tokens/fonts.css";
import "../style.css";
import "./harness.css";
import { Graph } from "../src";
import type { GraphEvaluation, GraphTarget } from "../src";

import { CASES } from "./cases";
import type { HarnessCase } from "./cases";

/** Milliseconds between two evaluations of a case, which let see the one before */
const STEP = 300;

/** Props of {@link HostedGraph} */
type HostedGraphProps = Pick<HarnessCase, "evaluations" | "load"> & {
  /** Called with what the user asks to open */
  readonly onOpen: (target: GraphTarget) => void;
};

/**
 * Says what the user asked to open, which a real host would open.
 * @param target The file or the dependency.
 * @returns The text.
 */
function getTargetText(target: GraphTarget): string {
  return target.kind === "file"
    ? target.path
    : `dependency ${target.ref.index} of ${target.ref.path}`;
}

/**
 * Passes to the graph the evaluations of a case, one after the other, as a host does.
 * @param props HostedGraph props.
 * @param props.evaluations The evaluations. The last one stays, unless there is another one to load.
 * @param props.load Loads the evaluation that comes after them.
 * @param props.onOpen Called with what the user asks to open.
 * @returns The graph.
 */
function HostedGraph({
  evaluations,
  load,
  onOpen,
}: Readonly<HostedGraphProps>): ReactNode {
  const [step, setStep] = useState(0);
  const [loaded, setLoaded] = useState<GraphEvaluation | null>(null);
  const isLast = step === evaluations.length - 1;

  useEffect(() => {
    if (isLast) {
      return undefined;
    }
    const timer = setTimeout(() => setStep(step + 1), STEP);

    return () => clearTimeout(timer);
  }, [isLast, step]);

  useEffect(() => {
    if (!isLast || load === undefined) {
      return undefined;
    }
    let isCurrent = true;

    void load().then((evaluation) => {
      if (isCurrent) {
        setLoaded(evaluation);
      }
    });

    return () => {
      isCurrent = false;
    };
  }, [isLast, load]);

  return <Graph evaluation={loaded ?? evaluations[step]} onOpen={onOpen} />;
}

/**
 * Host page of the harness: a bar with what the user last asked the graph to open, the case that is on screen and the theme, which it toggles as the website does, and the graph below it. The harness has no docs pages, so it passes no `guideUrl` and the graph draws no link.
 * @returns The page.
 */
function Harness(): ReactNode {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [caseId, setCaseId] = useState(CASES[0].id);
  const [opened, setOpened] = useState<GraphTarget | null>(null);
  const { id, evaluations, load } =
    CASES.find((harnessCase) => harnessCase.id === caseId) ?? CASES[0];

  const toggleTheme = () => {
    const next = theme === "light" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", next);
    setTheme(next);
  };

  return (
    <>
      <div className="harness-bar">
        <output>
          {opened === null ? null : `Asked to open ${getTargetText(opened)}`}
        </output>
        <label>
          Case
          <select value={id} onChange={({ target }) => setCaseId(target.value)}>
            {CASES.map((harnessCase) => (
              <option
                key={harnessCase.id}
                value={harnessCase.id}
                disabled={harnessCase.isDisabled}
              >
                {harnessCase.label}
              </option>
            ))}
          </select>
        </label>
        <button type="button" onClick={toggleTheme}>
          {theme === "light" ? "Dark theme" : "Light theme"}
        </button>
      </div>
      {/* The graph fills its container, so the stage takes the viewport below the bar */}
      <div className="harness-stage">
        {/* Each case starts a new graph, because the graph keeps its last analysis */}
        <HostedGraph
          key={id}
          evaluations={evaluations}
          load={load}
          onOpen={setOpened}
        />
      </div>
    </>
  );
}

createRoot(document.getElementById("harness") as HTMLElement).render(
  <StrictMode>
    <Harness />
  </StrictMode>
);
