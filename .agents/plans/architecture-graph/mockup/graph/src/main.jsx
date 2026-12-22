// Mockup of the frame and the Map of the architecture graph, with the real ui-kit, analysis and aggregation. Not production code
import { analyzeConfig, evaluateProject } from "@boundaries/analysis";
import { aggregateProject } from "@boundaries/graph-data";
import { Tab, Tabs } from "@mui/material";
import { styled } from "@mui/material/styles";
import { useCallback, useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { Note, STATE_TEXT, ThemeRoot } from "@boundaries/ui-kit";

import { FiltersBar } from "./Filters.jsx";
import { InspectorPane } from "./Inspector.jsx";
import { MapView } from "./MapView.jsx";
import { count } from "./text.js";

const VIEWS = ["Map", "Focus", "Matrix", "Composition"];
const START = { groupBy: { kind: "element-type" }, expanded: [] };

const Frame = styled("div")({ height: "100%", display: "flex", flexDirection: "column", background: "var(--jsb-card)", color: "var(--jsb-ink)", minWidth: 0 });
const Top = styled("div")(({ theme }) => ({ display: "flex", alignItems: "center", gap: 12, padding: "0 12px 0 4px", borderBottom: "1px solid var(--jsb-line)", "& .MuiTabs-root": { minHeight: 40 }, "& .MuiTab-root": { minHeight: 40, padding: "0 14px", minWidth: 0 }, "& .state": { marginLeft: "auto", ...theme.typography.body2, color: "var(--jsb-muted)" } }));
const Bench = styled("div")({ flex: 1, minHeight: 0, display: "grid", gridTemplateColumns: "minmax(0, 1fr) 320px", "& > :last-child": { borderLeft: "1px solid var(--jsb-line)", minHeight: 0 }, "@container graph (max-width: 820px)": { gridTemplateColumns: "minmax(0, 1fr)", gridTemplateRows: "minmax(0, 3fr) minmax(0, 2fr)", "& > :last-child": { borderLeft: 0, borderTop: "1px solid var(--jsb-line)" } } });
const Metrics = styled("dl")(({ theme }) => ({ display: "flex", flexWrap: "wrap", gap: "4px 20px", margin: 0, padding: "8px 14px", borderTop: "1px solid var(--jsb-line)", ...theme.typography.body2, fontVariantNumeric: "tabular-nums", "& div": { display: "flex", gap: 6 }, "& dt": { color: "var(--jsb-muted)", order: 2 }, "& dd": { margin: 0, fontWeight: 600 } }));
const Center = styled("div")({ height: "100%", display: "grid", placeContent: "center", justifyItems: "center", gap: 10, padding: 24, textAlign: "center", "& h2": { margin: 0, font: "600 16px/1.3 var(--jsb-font-display)" }, "& p": { margin: 0, maxWidth: "52ch", color: "var(--jsb-muted)" } });

function Graph({ analysis, status, direction, onOpen, onTime }) {
  const [options, setOptions] = useState(START);
  const [selection, setSelection] = useState(null);
  // The node that the user has just opened or closed, which the Map goes to. Any other change of the options shows the whole Map
  const [target, setTarget] = useState(null);
  const changeOptions = useCallback((change) => { setTarget(null); setOptions(change); }, []);
  const [view, setView] = useState(0);
  const graph = useMemo(() => (analysis ? aggregateProject(analysis, options) : null), [analysis, options]);
  // It says what to do and does not flip, so that a second press while the Map is still being placed changes nothing
  const toggle = useCallback((id, isExpanded) => {
    setTarget({ id, isExpanded });
    setOptions((current) => ({ ...current, expanded: [...current.expanded.filter((other) => other !== id), ...(isExpanded ? [id] : [])] }));
  }, []);
  const metrics = graph?.metrics;
  const isDrawn = graph && (status === "current" || status === "stale");
  return (
    <Frame style={{ containerType: "inline-size", containerName: "graph" }}>
      <Top>
        <Tabs value={view} onChange={(event, next) => setView(next)} aria-label="Views of the graph">{VIEWS.map((name) => <Tab key={name} label={name} disableRipple />)}</Tabs>
        <span className="state" role="status" style={status === "stale" ? { color: STATE_TEXT.warn } : undefined}>{status === "stale" ? "Out of date: the project is being evaluated again" : null}</span>
      </Top>
      {isDrawn ? <FiltersBar analysis={analysis} graph={graph} options={options} setOptions={changeOptions} /> : null}
      {status === "invalid" ? (<Center role="status"><h2>The config cannot be read</h2><p>The graph draws nothing until the config is fixed. Line 14, column 9: a comma is missing.</p></Center>)
        : !isDrawn ? (<Center role="status"><h2>Evaluating the project…</h2><p>The graph draws as soon as the first evaluation arrives.</p></Center>)
        : (<Bench>
          {view === 0 ? <MapView graph={graph} target={target} selection={selection} onSelect={setSelection} onToggle={toggle} isStale={status === "stale"} direction={direction} onTime={onTime} minWeight={options.minWeight ?? 1} onMinWeight={(minWeight) => changeOptions((current) => ({ ...current, minWeight }))} />
            : <Center><h2>{VIEWS[view]}</h2><Note>This view comes in the next phase, inside this same frame.</Note></Center>}
          <InspectorPane graph={graph} selection={selection} onSelect={setSelection} onOpen={onOpen} onToggle={toggle} />
        </Bench>)}
      {isDrawn ? (<Metrics aria-label="Metrics">
        <div><dt>files</dt><dd>{metrics.files.toLocaleString("en")}</dd></div>
        <div><dt>allowed</dt><dd style={{ color: STATE_TEXT.ok }}>{metrics.verdicts.allowed.toLocaleString("en")}</dd></div>
        <div><dt>disallowed</dt><dd style={{ color: metrics.verdicts.disallowed ? STATE_TEXT.bad : undefined }}>{metrics.verdicts.disallowed}</dd></div>
        {metrics.verdicts["not-checked"] ? <div><dt>not checked</dt><dd>{metrics.verdicts["not-checked"]}</dd></div> : null}
        <div><dt>{metrics.mutualPairs === 1 ? "pair depends" : "pairs depend"} on each other</dt><dd style={{ color: metrics.mutualPairs ? STATE_TEXT.warn : undefined }}>{metrics.mutualPairs}</dd></div>
        <div><dt>unknown files</dt><dd>{metrics.unknownFiles.length}</dd></div>
        {metrics.ignoredFiles.length ? <div><dt>ignored files</dt><dd>{metrics.ignoredFiles.length}</dd></div> : null}
        <div><dt>policies decide nothing</dt><dd>{metrics.unusedPolicies.length}</dd></div>
      </Metrics>) : null}
    </Frame>
  );
}

function Mockup({ projects }) {
  const [id, setId] = useState("playground");
  const [isInvented, setInvented] = useState(true);
  const [status, setStatus] = useState("current");
  const [direction, setDirection] = useState("RIGHT");
  const [opened, setOpened] = useState("");
  const [time, setTime] = useState(null);
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  const project = projects.find((item) => item.id === id);
  const analysis = useMemo(() => evaluateProject(analyzeConfig(project.config), { files: project.files, dependencies: isInvented && project.invented ? [...project.dependencies, ...project.invented] : project.dependencies }), [project, isInvented]);
  return (<>
    <form className="controls" onSubmit={(event) => event.preventDefault()}>
      <b>Mockup</b>
      <label>Project <select id="project" value={id} onChange={(event) => { setId(event.target.value); setOpened(""); }}>{projects.map((item) => <option key={item.id} value={item.id}>{item.title} ({item.files.length} files)</option>)}</select></label>
      {project.invented ? <label><input id="invented" type="checkbox" checked={isInvented} onChange={(event) => setInvented(event.target.checked)} /> {project.invented.length} invented violations</label> : null}
      <label>State <select id="state" value={status} onChange={(event) => setStatus(event.target.value)}><option value="current">up to date</option><option value="stale">out of date</option><option value="loading">loading</option><option value="invalid">config with an error</option></select></label>
      <label>Direction <select id="direction" value={direction} onChange={(event) => setDirection(event.target.value)}><option value="RIGHT">left to right</option><option value="DOWN">top to bottom</option></select></label>
      <button type="button" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>{theme === "dark" ? "Light theme" : "Dark theme"}</button>
      <span className="read">{opened ? `The playground would open ${opened}` : time ? `${count(time.nodes, "node")}, ${count(time.edges, "edge")}, placed in ${Math.round(time.layout)} ms` : ""}</span>
    </form>
    <nav className="host" aria-label="Playground page"><span>Playground</span><span aria-current="page">Graph</span></nav>
    <div className="stage"><ThemeRoot key={theme}><Graph key={id} analysis={analysis} status={status} direction={direction} onOpen={setOpened} onTime={setTime} /></ThemeRoot></div>
  </>);
}

const root = createRoot(document.getElementById("app"));
Promise.all(["data/playground.json", "data/examples.json"].map((url) => fetch(url).then((response) => response.json())))
  .then(([playground, examples]) => root.render(<Mockup projects={[playground, ...examples.map((example) => ({ ...example, title: `Example: ${example.title}` }))]} />))
  .catch((error) => { document.getElementById("app").textContent = `The data did not load: ${error.message}`; });
