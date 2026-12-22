import picomatch from "picomatch";

import { getDecidingPolicy } from "../Endpoints";
import type { Endpoint, Link, ProjectEndpoints } from "../Endpoints";

import type { ProjectFilters } from "./Filters.types";

/**
 * Creates the function that says whether a list keeps a value.
 * @param list The values to keep, or `undefined` to keep all.
 * @returns A function that returns true for every value when there is no list, and otherwise for the values of the list only, so never for `undefined`.
 */
function createListFilter<Value>(
  list: readonly Value[] | undefined
): (value: Value | undefined) => boolean {
  if (list === undefined) {
    return () => true;
  }
  const values = new Set<Value | undefined>(list);
  return (value) => values.has(value);
}

/**
 * Creates the function that says whether the filters of files keep an end of a dependency.
 * @param filters The filters.
 * @param filters.hiddenFileCategories The categories whose files are dropped, none when it is not given.
 * @param filters.pathGlob The glob that the path of a file has to match, from the root of the project. Every file is kept when it is empty or not given.
 * @returns A function that returns true for every module, and for the files that match the glob and have none of the hidden categories.
 */
function createEndpointFilter({
  hiddenFileCategories,
  pathGlob,
}: ProjectFilters): (endpoint: Endpoint) => boolean {
  const hiddenCategories = new Set(hiddenFileCategories);
  // picomatch reads the platform of the host when its options do not give `windows`
  const matchesGlob = pathGlob
    ? picomatch(pathGlob, { windows: false })
    : () => true;

  return ({ kind, key, description }) =>
    kind !== "file" ||
    (matchesGlob(key) &&
      !description?.file.categories?.some((category) =>
        hiddenCategories.has(category)
      ));
}

/**
 * Creates the function that says whether the filters of dependencies keep one, whatever its ends are.
 * @param filters The filters.
 * @returns A function that returns true for the dependencies that every filter keeps. The syntax and the import kind are the ones of the dependency of the project, because its description has the ones of the node that reads it, and none when no node does.
 */
function createLinkFilter(filters: ProjectFilters): (link: Link) => boolean {
  const keepsVerdict = createListFilter(filters.verdicts);
  const keepsPolicy = createListFilter(filters.policies);
  const keepsImportKind = createListFilter(filters.importKinds);
  const keepsSyntax = createListFilter(filters.syntaxes);
  const keepsRelationship = createListFilter(filters.relationships);

  return ({ result }) =>
    keepsVerdict(result.verdict.status) &&
    keepsPolicy(getDecidingPolicy(result)?.index) &&
    keepsImportKind(result.dependency.importKind) &&
    keepsSyntax(result.dependency.syntax) &&
    keepsRelationship(result.description?.dependency.relationship.to ?? null);
}

/**
 * Keeps the files and the dependencies of a project that its filters keep.
 * @param endpoints The files and the dependencies of the project, which are not changed.
 * @param filters What to keep.
 * @returns The files and the links that are kept, the same objects in the same order. A link needs its two ends kept, also the ones that `files` does not have.
 */
export function filterProject(
  endpoints: ProjectEndpoints,
  filters: ProjectFilters
): ProjectEndpoints {
  const { files, links } = endpoints;
  const keepsLink = createLinkFilter(filters);

  // Each end is filtered once, whatever the number of its dependencies
  const ends = new Set(files);
  for (const { from, to } of links) {
    ends.add(from).add(to);
  }
  const keptEnds = new Set([...ends].filter(createEndpointFilter(filters)));

  return {
    files: files.filter((file) => keptEnds.has(file)),
    links: links.filter(
      (link) =>
        keptEnds.has(link.from) && keptEnds.has(link.to) && keepsLink(link)
    ),
  };
}
