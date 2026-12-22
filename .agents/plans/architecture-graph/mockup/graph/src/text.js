// The texts of the graph
const KIND_LABELS = {
  "element-type": "Element type",
  element: "Element",
  "captured-value": "Captured value",
  "file-category": "File category",
  "module-origin": "Module origin",
  folder: "Folder",
  file: "File",
  "external-modules": "External modules",
  "external-module": "External module",
  "core-module": "Core module",
  "unresolved-modules": "Unresolved modules",
  "unresolved-module": "Unresolved module",
};
const MISSING = {
  "element-type": "No element type",
  element: "No element",
  "captured-value": "No value",
  "file-category": "No category",
  "external-modules": "External modules",
  "unresolved-modules": "Unresolved modules",
};
export const VERDICTS = {
  allowed: { label: "Allowed", icon: "check", tone: "ok" },
  disallowed: { label: "Disallowed", icon: "cross", tone: "bad" },
  "not-checked": { label: "Not checked", icon: "skip", tone: "faint" },
  "not-evaluated": { label: "Not evaluated", icon: "skip", tone: "faint" },
};
export const count = (number, one, many = `${one}s`) =>
  `${number.toLocaleString("en")} ${number === 1 ? one : many}`;
export const kindOf = (node) => KIND_LABELS[node.kind];
export const nameOf = (node) => node.key ?? MISSING[node.kind] ?? "Other";
/**
 * The last part of a path, which is what fits under a circle
 * @param node
 */
export const shortNameOf = (node) => {
  const name = nameOf(node);
  if (!["element", "file", "folder"].includes(node.kind) || node.key === null)
    return name;
  const parts = name.split("/");
  const last = parts.at(-1);
  return /^index\./.test(last) && parts.length > 1
    ? `${parts.at(-2)}/${last}`
    : last;
};
export const policyOf = (verdict) => {
  if (!verdict.policy)
    return verdict.status === "not-checked" ? "no policy" : "";
  return verdict.policy.index === null
    ? "default"
    : `policy ${verdict.policy.index}`;
};
export const describeNode = (node) =>
  `${kindOf(node)} ${nameOf(node)}, ${node.files.length > 0 ? count(node.files.length, "file") : count(node.childCount, "module")}, ${node.fanIn} dependencies in, ${node.fanOut} out, ${node.expanded ? "expanded" : "collapsed"}`;
