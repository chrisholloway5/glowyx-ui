/** What has to hold for the list of all items, `/r/registry.json`, which the shadcn CLI searches. */

/** As much of one of shadcn's own schemas as is used here. */
export interface Schema {
  safeParse(value: unknown): {
    error?: { issues: readonly { path: readonly PropertyKey[]; message: string }[] } | undefined;
  };
}

/** What shadcn's package exports as `shadcn/schema`. */
export interface Schemas {
  registrySchema: Schema;
  registryItemSchema: Schema;
}

/** What a schema has against a value: where, and what. */
const problemsIn = (schema: Schema, value: unknown) =>
  schema.safeParse(value).error?.issues.map(({ path, message }) => ({ path, message })) ?? [];

const line = (...parts: readonly string[]) => parts.filter(Boolean).join(": ");
const dotted = (path: readonly PropertyKey[]) => path.map(String).join(".");

/**
 * One line for each thing that shadcn's schemas have against the list, or against an item by itself.
 * The CLI refuses a whole list for a single wrong item, so each line names the item.
 */
export function schemaProblems(
  list: { items: readonly { name: string }[] },
  serve: (name: string) => unknown,
  { registrySchema, registryItemSchema }: Schemas,
): string[] {
  const inList = problemsIn(registrySchema, list).map(({ path, message }) => {
    const [items, index, ...rest] = path;
    const name = items === "items" ? list.items[Number(index)]?.name : undefined;
    return name === undefined
      ? line("r/registry.json", dotted(path), message)
      : line("r/registry.json", name, dotted(rest), message);
  });
  const alone = list.items.flatMap(({ name }) =>
    problemsIn(registryItemSchema, serve(name)).map(({ path, message }) =>
      line(`r/${name}.json`, dotted(path), message),
    ),
  );
  return [...inList, ...alone];
}
