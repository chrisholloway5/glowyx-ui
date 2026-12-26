/** Makes the library's variables in Figma, or brings those of an earlier run up to date. */
import type { Figma, Variable, VariableCollection, VariableValue } from "./api.ts";
import { type CollectionName, collections, type KitValue, type KitVariable } from "./kit.ts";
import { byMark, mark } from "./marks.ts";
import { type Light, rgb1 } from "./paint.ts";

const LIGHT = "Light";
const DARK = "Dark";

const figmaValue = (value: KitValue): VariableValue =>
  typeof value === "string" || typeof value === "number" ? value : rgb1(value);

/** The variables of the file, by the library's names. */
export class Variables {
  /** Whether one variable has a value for the day and one for the night. If not there are two of each colour. */
  readonly modes: boolean;
  readonly #light: ReadonlyMap<string, Variable>;
  readonly #dark: ReadonlyMap<string, Variable>;

  constructor(
    modes: boolean,
    light: ReadonlyMap<string, Variable>,
    dark: ReadonlyMap<string, Variable>,
  ) {
    this.modes = modes;
    this.#light = light;
    this.#dark = dark;
  }
  get(name: string, light: Light): Variable | undefined {
    return (light === "dark" ? this.#dark.get(name) : undefined) ?? this.#light.get(name);
  }
  /** The lights that components are drawn in. */
  get lights(): readonly Light[] {
    return this.modes ? ["both"] : ["light", "dark"];
  }
}

function collectionOf(
  figma: Figma,
  made: ReadonlyMap<string, VariableCollection>,
  key: string,
  name: string,
): VariableCollection {
  const collection = made.get(key) ?? figma.variables.createVariableCollection(name);
  collection.name = name;
  mark(collection, key);
  return collection;
}

/** The mode for the night, or null where the plan has only one mode for each collection. */
function nightOf(colours: VariableCollection): string | null {
  const known = colours.modes.find(({ name }) => name === DARK);
  if (known) return known.modeId;
  try {
    return colours.addMode(DARK);
  } catch {
    return null;
  }
}

/** Makes the variables of one collection, all in the same modes. `mode` gives the value for each. */
function fill(
  figma: Figma,
  collection: VariableCollection,
  wanted: readonly KitVariable[],
  made: ReadonlyMap<string, Variable>,
  night: string | null,
  suffix: "" | "/dark",
): Map<string, Variable> {
  const found = new Map<string, Variable>();
  const day = collection.defaultModeId;
  const own = new Map(
    [...made.values()]
      .filter(({ variableCollectionId }) => variableCollectionId === collection.id)
      .map((variable) => [variable.name, variable]),
  );
  for (const about of wanted) {
    const key = `variable:${about.name}${suffix}`;
    const before = made.get(key);
    const known =
      before?.resolvedType === about.type && before.variableCollectionId === collection.id
        ? before
        : undefined;
    // One of the same name that carries another mark was called so in an earlier version.
    const other = own.get(about.path);
    if (other && other !== known) other.name = `${about.path} (before)`;
    const variable = known ?? figma.variables.createVariable(about.path, collection, about.type);
    if (variable.name !== about.path) variable.name = about.path;
    own.set(about.path, variable);
    variable.description = about.description;
    variable.scopes = [...about.scopes];
    if (!about.made) variable.setVariableCodeSyntax("WEB", `var(--${about.name})`);
    mark(variable, key);
    found.set(about.name, variable);
  }
  for (const about of wanted) {
    const variable = found.get(about.name) as Variable;
    const { alias, thin, light, dark = light } = about;
    const aliasOf = (name: string | undefined) => {
      const other = name === undefined ? undefined : found.get(name);
      return other && figma.variables.createVariableAlias(other);
    };
    const [follows, whole] = [aliasOf(alias), aliasOf(thin?.of)];
    const set = (mode: string, own: KitValue) => {
      if (whole && thin) {
        try {
          variable.setValueForMode(mode, { color: whole, opacity: thin.percent });
          return;
        } catch {
          // A Figma from before September 2026 knows no part of another colour. It gets the value.
        }
      }
      variable.setValueForMode(mode, follows ?? figmaValue(own));
    };
    set(day, suffix === "/dark" ? dark : light);
    if (night !== null) set(night, dark);
  }
  return found;
}

export async function makeVariables(
  figma: Figma,
  wanted: readonly KitVariable[],
): Promise<Variables> {
  const made = byMark(await figma.variables.getLocalVariablesAsync());
  const madeCollections = byMark(await figma.variables.getLocalVariableCollectionsAsync());
  const of = (name: CollectionName) => wanted.filter(({ collection }) => collection === name);

  const light = new Map<string, Variable>();
  let dark = new Map<string, Variable>();
  let modes = true;
  for (const name of collections) {
    const collection = collectionOf(figma, madeCollections, `collection:${name}`, name);
    let night: string | null = null;
    if (name === "Colours") {
      const [first] = collection.modes;
      if (first && first.name !== LIGHT) collection.renameMode(first.modeId, LIGHT);
      // A file that began with two collections stays so, or what was drawn with the second would be lost.
      const second = madeCollections.get("collection:Colours/dark");
      night = second ? null : nightOf(collection);
      if (night === null) {
        modes = false;
        const other = collectionOf(
          figma,
          madeCollections,
          "collection:Colours/dark",
          `${name}, dark`,
        );
        dark = fill(figma, other, of(name), made, null, "/dark");
      }
    }
    for (const [key, variable] of fill(figma, collection, of(name), made, night, ""))
      light.set(key, variable);
  }
  return new Variables(modes, light, dark);
}
