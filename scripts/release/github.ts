/** The files GitHub Actions gives a step to write to. On a person's machine there are none. */
import { appendFileSync } from "node:fs";

/** Prints Markdown, and shows it on the run's page. */
export function summarize(markdown: string): void {
  console.log(`\n${markdown}`);
  const file = process.env.GITHUB_STEP_SUMMARY;
  if (file) appendFileSync(file, `${markdown}\n`);
}

/** Says why on the run's page, and stops. */
export function fail(markdown: string): never {
  summarize(markdown);
  process.exit(1);
}

export function setOutput(name: string, value: boolean | string): void {
  console.log(`${name}=${value}`);
  const file = process.env.GITHUB_OUTPUT;
  if (file) appendFileSync(file, `${name}=${value}\n`);
}
