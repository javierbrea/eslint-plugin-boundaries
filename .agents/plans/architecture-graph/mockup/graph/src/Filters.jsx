import { Button, Menu, MenuItem } from "@mui/material";
import { styled } from "@mui/material/styles";
import { useEffect, useRef, useState } from "react";
import { FOCUS_RING, Icon } from "@boundaries/ui-kit";

const Bar = styled("div")({ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, padding: "8px 12px", borderBottom: "1px solid var(--jsb-line)" });
const Field = styled("label")(({ theme }) => ({
  display: "inline-flex", alignItems: "center", gap: 6, height: 30, padding: "0 10px", boxSizing: "border-box", border: "1px solid var(--jsb-line-strong)", borderRadius: "var(--jsb-radius)", color: "var(--jsb-muted)", ...theme.typography.body2,
  "&:focus-within": { outline: FOCUS_RING, outlineOffset: 1 }, "&[data-set='true']": { borderColor: "var(--jsb-accent)", background: "var(--jsb-accent-soft)" },
  "& input": { border: 0, outline: 0, background: "transparent", color: "var(--jsb-ink)", padding: 0, ...theme.typography.mono },
}));
const Trigger = styled(Button)(({ theme }) => ({
  height: 30, padding: "0 8px 0 10px", minWidth: 0, gap: 5, border: "1px solid var(--jsb-line-strong)", borderRadius: "var(--jsb-radius)", color: "var(--jsb-ink)", ...theme.typography.body2, textTransform: "none",
  "&[data-set='true']": { borderColor: "var(--jsb-accent)", background: "var(--jsb-accent-soft)" }, "& span.label": { color: "var(--jsb-muted)" }, "&:hover": { background: "var(--jsb-accent-soft)" },
}));
const Check = styled("span")({ width: 16, display: "inline-grid", placeItems: "center", color: "var(--jsb-accent)" });

/** A button that opens a menu of options, of which one or several are checked. The candidate for the ui-kit */
export function OptionMenu({ label, options, selected, isMultiple = false, onChange, isSet = false }) {
  const [anchor, setAnchor] = useState(null);
  const summary = isMultiple ? (selected.length === options.length ? "all" : selected.length === 0 ? "none" : selected.length === 1 ? options.find(({ id }) => id === selected[0])?.label : `${selected.length} of ${options.length}`) : options.find(({ id }) => id === selected[0])?.label;
  const pick = (id) => {
    if (!isMultiple) { onChange([id]); setAnchor(null); return; }
    onChange(selected.includes(id) ? selected.filter((other) => other !== id) : options.map((option) => option.id).filter((other) => other === id || selected.includes(other)));
  };
  return (<>
    <Trigger data-set={isSet} disableRipple aria-haspopup="menu" aria-expanded={anchor !== null} onClick={(event) => setAnchor(event.currentTarget)}>
      <span className="label">{label}</span>{summary}<Icon name="chevron-down" size={12} />
    </Trigger>
    <Menu open={anchor !== null} anchorEl={anchor} onClose={() => setAnchor(null)} slotProps={{ list: { "aria-label": label, dense: true } }}>
      {options.map((option) => (
        <MenuItem key={option.id} role={isMultiple ? "menuitemcheckbox" : "menuitemradio"} aria-checked={selected.includes(option.id)} onClick={() => pick(option.id)} sx={{ gap: 1, fontSize: 13 }}>
          <Check>{selected.includes(option.id) ? <Icon name="check" size={14} /> : null}</Check>{option.label}
        </MenuItem>
      ))}
    </Menu>
  </>);
}

function DraftField({ label, value, onCommit, placeholder, title, width }) {
  const [draft, setDraft] = useState(value);
  const last = useRef(value);
  useEffect(() => { if (value !== last.current) { last.current = value; setDraft(value); } }, [value]);
  useEffect(() => { if (draft === last.current) return; const timer = setTimeout(() => { last.current = draft; onCommit(draft); }, 350); return () => clearTimeout(timer); }, [draft, onCommit]);
  return (<Field title={title} data-set={value !== ""}>{label}<input value={draft} placeholder={placeholder} style={{ width }} maxLength={200} spellCheck={false} onChange={(event) => setDraft(event.target.value)} /></Field>);
}

const toOptions = (entries) => entries.map(([id, label]) => ({ id, label }));
const EXTERNALS = toOptions([["grouped", "one node"], ["by-module", "one per module"], ["hidden", "hidden"]]);
const LISTS = [
  { key: "verdicts", label: "Verdict", isMain: true, options: () => toOptions([["allowed", "Allowed"], ["disallowed", "Disallowed"], ["not-checked", "Not checked"], ["not-evaluated", "Not evaluated"]]) },
  { key: "policies", label: "Policy", options: (analysis) => [...analysis.policies.map((policy) => ({ id: policy.index ?? null, label: policy.index === null || policy.index === undefined ? "default" : `policy ${policy.index}` })), { id: null, label: "default" }].filter((option, index, all) => all.findIndex(({ id }) => id === option.id) === index) },
  { key: "importKinds", label: "Import", options: () => toOptions([["value", "Values"], ["type", "Types only"]]) },
  { key: "syntaxes", label: "Syntax", options: () => toOptions([["import", "import"], ["export-from", "export … from"], ["require", "require()"], ["dynamic-import", "import()"]]) },
  { key: "relationships", label: "Relationship", options: (analysis) => {
    const found = new Set(analysis.dependencies.map((result) => result.description?.dependency.relationship?.to ?? null));
    return [...found].sort((a, b) => String(a).localeCompare(String(b))).map((id) => ({ id, label: id ?? "none" }));
  } },
];

export function FiltersBar({ analysis, graph, options, setOptions }) {
  const [isOpen, setOpen] = useState(false);
  const set = (key, value) => setOptions((current) => { const next = { ...current }; if (value === undefined) delete next[key]; else next[key] = value; return next; });
  const groupId = options.groupBy.kind === "captured-value" ? `captured:${options.groupBy.key}` : options.groupBy.kind;
  const groups = [...toOptions([["element-type", "element type"], ["element", "element"]]), ...graph.capturedKeys.map((key) => ({ id: `captured:${key}`, label: `captured “${key}”` })), ...toOptions([["file-category", "file category"], ["module-origin", "module origin"], ["folder", "folder"]])];
  const categories = analysis.fileCategories.map(({ category }) => ({ id: category, label: category }));
  const hidden = options.hiddenFileCategories ?? [];
  const list = ({ key, label, options: read }) => {
    const all = read(analysis);
    return all.length < 2 ? null : (<OptionMenu key={key} label={label} isMultiple options={all} selected={options[key] ?? all.map(({ id }) => id)} isSet={options[key] !== undefined} onChange={(ids) => set(key, ids.length === all.length ? undefined : ids)} />);
  };
  const more = [...LISTS.filter(({ isMain }) => !isMain).map(({ key }) => key), "hiddenFileCategories"].filter((key) => options[key] !== undefined).length;
  const isFiltered = Object.keys(options).some((key) => !["groupBy", "expanded"].includes(key) && !(key === "externals" && options.externals === "grouped"));
  return (<>
    <Bar role="group" aria-label="Filters">
      <OptionMenu label="Group by" options={groups} selected={[groupId]} onChange={([id]) => setOptions((current) => ({ ...current, groupBy: id.startsWith("captured:") ? { kind: "captured-value", key: id.slice(9) } : { kind: id }, expanded: [] }))} />
      {LISTS.filter(({ isMain }) => isMain).map(list)}
      <OptionMenu label="External modules" options={EXTERNALS} selected={[options.externals ?? "grouped"]} isSet={(options.externals ?? "grouped") !== "grouped"} onChange={([id]) => set("externals", id === "grouped" ? undefined : id)} />
      <Field title="An edge with fewer dependencies is hidden, unless one of them is disallowed" data-set={(options.minWeight ?? 1) > 1}>Min. dependencies<input type="number" min={1} max={999} style={{ width: 38 }} value={options.minWeight ?? 1} onChange={(event) => { const value = Math.max(1, Number(event.target.value) || 1); set("minWeight", value === 1 ? undefined : value); }} /></Field>
      <DraftField label="Path" placeholder="src/domains/session/**" width={170} title="A glob of whole paths: src/domains/session matches nothing, and src/domains/session/** matches the folder" value={options.pathGlob ?? ""} onCommit={(value) => set("pathGlob", value === "" ? undefined : value)} />
      <Trigger disableRipple data-set={more > 0} aria-expanded={isOpen} onClick={() => setOpen(!isOpen)}>{isOpen ? "Fewer filters" : "More filters"}{more > 0 ? ` (${more})` : ""}</Trigger>
      <span style={{ flex: 1 }} />
      {options.expanded.length > 0 ? <Trigger disableRipple onClick={() => setOptions((current) => ({ ...current, expanded: [] }))}>Collapse all</Trigger> : null}
      {isFiltered ? <Trigger disableRipple onClick={() => setOptions(({ groupBy, expanded }) => ({ groupBy, expanded }))}><Icon name="reset" size={13} />Clear filters</Trigger> : null}
    </Bar>
    {isOpen ? (<Bar role="group" aria-label="More filters">
      {LISTS.filter(({ isMain }) => !isMain).map(list)}
      {categories.length > 0 ? <OptionMenu label="File categories" isMultiple options={categories} selected={categories.map(({ id }) => id).filter((id) => !hidden.includes(id))} isSet={hidden.length > 0} onChange={(ids) => { const next = categories.map(({ id }) => id).filter((id) => !ids.includes(id)); set("hiddenFileCategories", next.length ? next : undefined); }} /> : null}
    </Bar>) : null}
  </>);
}
