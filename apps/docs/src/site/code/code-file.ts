/** `ours`: a file as it stands in the repository. `copied`: as the shadcn CLI writes it into an app. */
export type CodeForm = "ours" | "copied";
export type CodeFile = `/code/${CodeForm}/${string}.json`;

/**
 * Where the coloured text of a file is. `path` is from the root of the repository for `ours`
 * ("apps/docs/src/examples/button-basic.tsx"), and from the root of an app for `copied`
 * ("components/ui/button.tsx"). scripts/docs/assets/code.ts writes the files: `Runs`, as JSON.
 */
export const codeFile = (path: string, form: CodeForm): CodeFile => `/code/${form}/${path}.json`;
