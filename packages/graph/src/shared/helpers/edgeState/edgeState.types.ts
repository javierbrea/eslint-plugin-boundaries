/** What an edge calls the attention to, what needs it most first: some dependency is `disallowed`; the two nodes depend on each other, which is `mutual`, and the edge in the other direction may be disallowed; some dependency is `allowed`; or none is checked or evaluated, so the edge is `undecided` */
export type EdgeState = "disallowed" | "mutual" | "allowed" | "undecided";
