/** An import statement, one name per line once it would pass 80 characters, as a formatter prints it. */
export function importStatement(names: string[], from: string): string {
  const line = `import { ${names.join(", ")} } from "${from}";`;
  if (line.length <= 80) return line;
  return `import {\n${names.map((name) => `  ${name},`).join("\n")}\n} from "${from}";`;
}
