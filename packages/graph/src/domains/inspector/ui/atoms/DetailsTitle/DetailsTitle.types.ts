/** Props of {@link DetailsTitle} */
export type DetailsTitleProps = {
  /** What is selected, such as `Element type`. There is no label without it, when the name says it already */
  readonly kind?: string;
  /** Its name, which is wrapped and never cut */
  readonly title: string;
};
