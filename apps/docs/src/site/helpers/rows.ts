/** A file of helper functions, as the page of them shows it. */
export interface HelperRow {
  /** Its name in the registry. */
  id: string;
  title: string;
  description: string;
  functions: readonly string[];
  /** Its file, from the root of the repository. */
  source: string;
}
