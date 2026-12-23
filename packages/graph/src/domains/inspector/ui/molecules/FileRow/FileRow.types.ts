/** Props of {@link FileRow} */
export type FileRowProps = {
  /** The path of the file from the root of the project */
  readonly path: string;
  /** Called when the user asks to open the file. Without it the row is text */
  readonly onOpen?: () => void;
  /** The test id of the root element, in place of the default one */
  readonly testId?: string;
};
