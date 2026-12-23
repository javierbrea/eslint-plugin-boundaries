import type { StateTone } from "@boundaries/ui-kit";

/** A number of the inspector, with what it counts */
export type Figure = {
  /** What it counts */
  readonly label: string;
  /** The number */
  readonly value: number;
  /** The color of the number, when it is not 0. It is the one of the text when it is not given */
  readonly tone?: StateTone;
};

/** Props of {@link FigureList} */
export type FigureListProps = {
  /** The figures, in order. They share the width in columns of the same size */
  readonly figures: readonly Figure[];
};
