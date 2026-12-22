import { styled } from "@mui/material/styles";
import { useState } from "react";
import { Disclosure, FOCUS_RING, HOVER_BACKGROUND, Icon, Note, PaneFrame, PaneHead, STATE_TEXT, SectionTitle, TONE_COLORS } from "@boundaries/ui-kit";

import { count, kindOf, nameOf, policyOf, shortNameOf, VERDICTS } from "./text.js";

const Body = styled("div")(({ theme }) => ({ flex: 1, minHeight: 0, overflowY: "auto", padding: 12, display: "flex", flexDirection: "column", gap: 14, color: "var(--jsb-ink)", ...theme.typography.body1 }));
const Facts = styled("dl")(({ theme }) => ({ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8, margin: 0, "& div": { padding: "8px 10px", border: "1px solid var(--jsb-line)", borderRadius: "var(--jsb-radius)" }, "& dt": { color: "var(--jsb-muted)", ...theme.typography.caption }, "& dd": { margin: 0, ...theme.typography.figure } }));
const List = styled("ul")({ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 2 });
const Row = styled("button")(({ theme }) => ({
  display: "grid", gridTemplateColumns: "16px minmax(0, 1fr) auto", alignItems: "center", gap: 8, width: "100%", padding: "5px 6px", border: 0, borderRadius: 4, background: "none", color: "inherit", textAlign: "left", cursor: "pointer", ...theme.typography.monoSmall,
  "&:hover": { background: HOVER_BACKGROUND }, "&:focus-visible": { outline: FOCUS_RING, outlineOffset: -2 }, "& .path": { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
  "& small": { color: "var(--jsb-muted)", ...theme.typography.monoCaption, whiteSpace: "nowrap" }, "& .second": { gridColumn: "2 / -1", color: "var(--jsb-muted)", ...theme.typography.monoCaption, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
}));
const Swatch = styled("i")({ display: "inline-block", width: 24, height: 0, borderTop: "3px solid" });
const Legend = styled("ul")({ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 6, "& li": { display: "flex", alignItems: "center", gap: 8 } });
const Actions = styled("div")(({ theme }) => ({ display: "flex", flexWrap: "wrap", gap: 8, "& button": { height: 28, padding: "0 10px", border: "1px solid var(--jsb-line-strong)", borderRadius: "var(--jsb-radius)", background: "transparent", color: "var(--jsb-accent)", cursor: "pointer", ...theme.typography.button, "&:hover": { background: HOVER_BACKGROUND }, "&:focus-visible": { outline: FOCUS_RING } } }));
const State = ({ tone, name, label }) => <span style={{ color: TONE_COLORS[tone], display: "inline-grid" }}><Icon name={name} size={14} label={label} /></span>;
const Heading = styled("h3")(({ theme }) => ({ margin: 0, color: "var(--jsb-muted)", ...theme.typography.paneLabel }));

const tail = (path) => path.replace(/^src\//, "");
const sorted = (dependencies) => [...dependencies].sort((a, b) => (b.verdict.status === "disallowed") - (a.verdict.status === "disallowed"));

function DependencyRows({ dependencies, onOpen }) {
  return (<List>{sorted(dependencies).map((result) => {
    const { label, icon, tone } = VERDICTS[result.verdict.status];
    return (<li key={`${result.ref.path}:${result.ref.index}`} style={{ contentVisibility: "auto", containIntrinsicSize: "auto 44px" }}>
      <Row type="button" title={`${result.dependency.from}\n${result.dependency.source}${result.verdict.message ? `\n${result.verdict.message}` : ""}`} onClick={() => onOpen(`${result.dependency.from} → ${result.dependency.source}`)}>
        <State tone={tone} name={icon} label={label} /><span className="path">{tail(result.dependency.from)}</span><small style={{ color: STATE_TEXT[tone] }}>{policyOf(result.verdict)}</small>
        <span className="second">→ {result.dependency.source}</span>
      </Row></li>);
  })}</List>);
}

function EdgeRows({ edges, side, nodes, onSelect }) {
  return (<List>{[...edges].sort((a, b) => b.verdicts.disallowed - a.verdicts.disallowed || b.dependencies.length - a.dependencies.length).map((edge) => {
    const tone = edge.verdicts.disallowed ? "bad" : edge.mutual ? "warn" : edge.verdicts.allowed ? "ok" : "faint";
    const other = side === "pair" ? `${shortNameOf(nodes.get(edge.from))} ↔ ${shortNameOf(nodes.get(edge.to))}` : side === "both" ? `${shortNameOf(nodes.get(edge.from))} → ${shortNameOf(nodes.get(edge.to))}` : shortNameOf(nodes.get(edge[side]));
    return (<li key={edge.id}><Row type="button" onClick={() => onSelect({ kind: "edge", id: edge.id })}>
      <Swatch style={{ width: 14, borderColor: TONE_COLORS[tone], borderTopStyle: tone === "bad" ? "dashed" : "solid" }} /><span className="path">{other}</span>
      <small>{edge.verdicts.disallowed ? <span style={{ color: STATE_TEXT.bad }}>{edge.verdicts.disallowed} of </span> : null}{edge.dependencies.length}</small>
    </Row></li>);
  })}</List>);
}

function Section({ label, total, isInitiallyOpen = true, children }) {
  const [isOpen, setOpen] = useState(isInitiallyOpen);
  if (total === 0) return null;
  return (<Disclosure label={`${label} (${total.toLocaleString("en")})`} isOpen={isOpen} onToggle={() => setOpen(!isOpen)}>{children}</Disclosure>);
}

function Overview({ graph, nodes, onSelect }) {
  const bad = graph.edges.filter((edge) => edge.verdicts.disallowed > 0);
  const mutual = graph.edges.filter((edge) => edge.mutual && edge.from < edge.to);
  const { unusedPolicies, unknownFiles } = graph.metrics;
  return (<>
    <Note>Select a circle to see what it touches, or an edge to list its dependencies. The + of a circle shows what it holds.</Note>
    <Section label="Disallowed" total={bad.length}><EdgeRows edges={bad} side="both" nodes={nodes} onSelect={onSelect} /></Section>
    <Section label="In both directions" total={mutual.length}><EdgeRows edges={mutual} side="pair" nodes={nodes} onSelect={onSelect} /></Section>
    <Section label="Policies that decide nothing" total={unusedPolicies.length} isInitiallyOpen={false}><List>{unusedPolicies.map((policy) => <li key={policy.index} style={{ padding: "3px 6px" }}>policy {policy.index}</li>)}</List></Section>
    <Section label="Unknown files" total={unknownFiles.length} isInitiallyOpen={false}><List>{unknownFiles.map((file) => <li key={file} style={{ padding: "3px 6px", overflowWrap: "anywhere" }}>{file}</li>)}</List></Section>
    <Heading>Legend</Heading>
    <Legend>
      <li><Swatch style={{ borderColor: TONE_COLORS.ok }} />Allowed</li><li><Swatch style={{ borderColor: TONE_COLORS.bad, borderTopStyle: "dashed" }} />Some disallowed</li>
      <li><Swatch style={{ borderColor: TONE_COLORS.warn }} />Allowed, in both directions</li><li><Swatch style={{ borderColor: TONE_COLORS.faint }} />Not checked</li>
      <li style={{ color: "var(--jsb-muted)" }}>A bigger circle has more files, and a thicker edge more dependencies.</li>
    </Legend>
  </>);
}

function NodeDetails({ node, graph, nodes, onSelect, onOpen, onToggle }) {
  const isInside = (id) => { for (let current = nodes.get(id); current; current = nodes.get(current.parent)) if (current.id === node.id) return true; return false; };
  const out = graph.edges.filter((edge) => isInside(edge.from) && !isInside(edge.to));
  const into = graph.edges.filter((edge) => isInside(edge.to) && !isInside(edge.from));
  return (<>
    <div><Heading>{kindOf(node)}</Heading><div style={{ height: 6 }} /><SectionTitle>{nameOf(node)}</SectionTitle></div>
    <Facts><div><dt>{node.files.length ? "Files" : "Modules"}</dt><dd>{(node.files.length || node.childCount || 1).toLocaleString("en")}</dd></div><div><dt>Used by</dt><dd>{node.fanIn.toLocaleString("en")}</dd></div><div><dt>Depends on</dt><dd>{node.fanOut.toLocaleString("en")}</dd></div></Facts>
    {node.expandable || node.expanded || node.kind === "file" ? (<Actions>
      {node.expandable || node.expanded ? <button type="button" onClick={() => onToggle(node.id, !node.expanded)}>{node.expanded ? "Collapse" : `Expand into ${node.childCount}`}</button> : null}
      {node.kind === "file" ? <button type="button" onClick={() => onOpen(node.key)}>Open file</button> : null}
    </Actions>) : null}
    <Section label="Depends on" total={out.length}><EdgeRows edges={out} side="to" nodes={nodes} onSelect={onSelect} /></Section>
    <Section label="Used by" total={into.length}><EdgeRows edges={into} side="from" nodes={nodes} onSelect={onSelect} /></Section>
    <Section label="Dependencies inside" total={node.inside.dependencies.length} isInitiallyOpen={false}><DependencyRows dependencies={node.inside.dependencies} onOpen={onOpen} /></Section>
  </>);
}

function EdgeDetails({ edge, graph, nodes, onSelect, onOpen }) {
  const opposite = edge.mutual ? graph.edges.find((other) => other.from === edge.to && other.to === edge.from) : null;
  return (<>
    <div><Heading>Dependencies</Heading><div style={{ height: 6 }} /><SectionTitle>{`${nameOf(nodes.get(edge.from))} → ${nameOf(nodes.get(edge.to))}`}</SectionTitle></div>
    <Facts><div><dt>Total</dt><dd>{edge.dependencies.length}</dd></div><div><dt>Allowed</dt><dd>{edge.verdicts.allowed}</dd></div><div><dt>Disallowed</dt><dd style={edge.verdicts.disallowed ? { color: STATE_TEXT.bad } : undefined}>{edge.verdicts.disallowed}</dd></div></Facts>
    <Actions><button type="button" onClick={() => onSelect({ kind: "node", id: edge.from })}>{shortNameOf(nodes.get(edge.from))}</button><button type="button" onClick={() => onSelect({ kind: "node", id: edge.to })}>{shortNameOf(nodes.get(edge.to))}</button>{opposite ? <button type="button" onClick={() => onSelect({ kind: "edge", id: opposite.id })}>Opposite direction ({opposite.dependencies.length})</button> : null}</Actions>
    <DependencyRows dependencies={edge.dependencies} onOpen={onOpen} />
  </>);
}

export function InspectorPane(props) {
  const { graph, selection, onSelect } = props;
  const nodes = new Map(graph.nodes.map((node) => [node.id, node]));
  const node = selection?.kind === "node" ? nodes.get(selection.id) : undefined;
  const edge = selection?.kind === "edge" ? graph.edges.find(({ id }) => id === selection.id) : undefined;
  return (<PaneFrame label="Details">
    <PaneHead label={node || edge ? "Selection" : "Overview"} end={node || edge ? <Actions style={{ marginLeft: "auto" }}><button type="button" style={{ height: 24 }} onClick={() => onSelect(null)}>Clear</button></Actions> : undefined} />
    <Body key={selection?.id ?? "overview"}>{node ? <NodeDetails {...props} node={node} nodes={nodes} /> : edge ? <EdgeDetails {...props} edge={edge} nodes={nodes} /> : <Overview {...props} nodes={nodes} />}</Body>
  </PaneFrame>);
}
export { count };
