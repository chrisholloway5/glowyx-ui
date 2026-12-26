/** Variables, collections and styles of the stand-in. */
import type {
  Effect,
  FontName,
  LetterSpacing,
  LineHeight,
  TextField,
  VariableAlias,
  VariableType,
  VariableValue,
} from "../../../apps/figma/src/api.ts";
import type { Document } from "./document.ts";
import { Marked } from "./nodes.ts";
import { checkColour, checkEffects, checkNumber, Refused } from "./rules.ts";

const SCOPES = [
  ...["ALL_SCOPES", "TEXT_CONTENT", "CORNER_RADIUS", "WIDTH_HEIGHT", "GAP", "ALL_FILLS"],
  ...["FRAME_FILL", "SHAPE_FILL", "TEXT_FILL", "STROKE_COLOR", "STROKE_FLOAT", "EFFECT_FLOAT"],
  ...["EFFECT_COLOR", "OPACITY", "COLOR_OPACITY", "FONT_FAMILY", "FONT_STYLE", "FONT_WEIGHT"],
  ...["FONT_SIZE", "LINE_HEIGHT", "LETTER_SPACING", "PARAGRAPH_SPACING", "PARAGRAPH_INDENT"],
];
const isAlias = (value: VariableValue): value is VariableAlias =>
  typeof value === "object" && "type" in value;

/** A slash makes a folder, and Figma takes none of these: . { } */
function checkName(where: string, name: string): void {
  if (name === "" || /[.{}]/.test(name) || name.split("/").some((part) => part.trim() === ""))
    throw new Refused(where, `invalid variable name: "${name}"`);
}

export class StandInCollection extends Marked {
  readonly document: Document;
  readonly modes: { modeId: string; name: string }[];

  constructor(document: Document, name: string) {
    super(document.id("VariableCollectionId"), name);
    this.document = document;
    this.modes = [{ modeId: document.id("Mode"), name: "Mode 1" }];
  }
  get defaultModeId(): string {
    return this.modes[0]?.modeId ?? "";
  }
  get variables(): StandInVariable[] {
    return this.document.variables.filter(({ collection }) => collection === this);
  }
  addMode(name: string): string {
    this.alive("addMode");
    const most = this.document.plan.modes;
    if (this.modes.length >= most) throw new Refused("addMode", `Limited to ${most} modes only`);
    if (this.modes.some((mode) => mode.name === name))
      throw new Refused("addMode", `a mode is called "${name}" already`);
    const modeId = this.document.id("Mode");
    this.modes.push({ modeId, name });
    for (const variable of this.variables) {
      const value = variable.values.get(this.defaultModeId);
      if (value !== undefined) variable.values.set(modeId, value);
    }
    return modeId;
  }
  renameMode(modeId: string, name: string): void {
    this.alive("renameMode");
    const mode = this.modes.find((each) => each.modeId === modeId);
    if (!mode) throw new Refused("renameMode", `no mode has the id "${modeId}"`);
    mode.name = name;
  }
  override remove(): void {
    for (const variable of this.variables) variable.remove();
    super.remove();
    this.document.collections.splice(this.document.collections.indexOf(this), 1);
  }
}

export class StandInVariable extends Marked {
  readonly collection: StandInCollection;
  readonly resolvedType: VariableType;
  readonly values = new Map<string, VariableValue>();
  readonly codeSyntax: { WEB?: string } = {};
  description = "";
  #scopes: string[] = ["ALL_SCOPES"];

  constructor(name: string, collection: StandInCollection, type: VariableType) {
    super(collection.document.id("VariableID"), name);
    this.collection = collection;
    this.resolvedType = type;
    const first = { COLOR: { r: 1, g: 1, b: 1, a: 1 }, FLOAT: 0, STRING: "", BOOLEAN: false }[type];
    for (const { modeId } of collection.modes) this.values.set(modeId, first);
  }
  override get name(): string {
    return super.name;
  }
  override set name(name: string) {
    checkName("set_name", name);
    if (this.collection.variables.some((other) => other !== this && other.name === name))
      throw new Refused("set_name", `duplicate variable name: "${name}"`);
    super.name = name;
  }
  get variableCollectionId(): string {
    return this.collection.id;
  }
  get scopes(): string[] {
    return [...this.#scopes];
  }
  set scopes(scopes: string[]) {
    this.alive("set_scopes");
    for (const scope of scopes)
      if (!SCOPES.includes(scope)) throw new Refused("set_scopes", `no scope: ${scope}`);
    if (scopes.length > 1 && scopes.includes("ALL_SCOPES"))
      throw new Refused("set_scopes", "ALL_SCOPES can't stand beside another");
    this.#scopes = [...scopes];
  }
  setValueForMode(modeId: string, value: VariableValue): void {
    const where = "setValueForMode";
    this.alive(where);
    if (!this.collection.modes.some((mode) => mode.modeId === modeId))
      throw new Refused(where, `the collection has no mode "${modeId}"`);
    if (isAlias(value)) {
      const other = this.collection.document.variable(value.id);
      if (!other) throw new Refused(where, `no variable has the id "${value.id}"`);
      if (other.resolvedType !== this.resolvedType)
        throw new Refused(where, `an alias needs the same type: ${other.name}`);
      for (let at: StandInVariable | undefined = other; at; at = at.follows())
        if (at === this) throw new Refused(where, `"${this.name}" would follow itself`);
    } else if (this.resolvedType === "COLOR") {
      if (typeof value !== "object") throw new Refused(where, "a colour needs r, g, b and a");
      checkColour(where, value, "a" in value);
    } else if (this.resolvedType === "FLOAT") checkNumber(where, value);
    else if (typeof value !== this.resolvedType.toLowerCase())
      throw new Refused(where, `${String(value)} is no ${this.resolvedType}`);
    this.values.set(modeId, value);
  }
  /** The variable it is an alias of, in its first mode. */
  follows(): StandInVariable | undefined {
    const value = this.values.get(this.collection.defaultModeId);
    return value !== undefined && isAlias(value)
      ? this.collection.document.variable(value.id)
      : undefined;
  }
  /** What it comes to in a mode of this name, or in the first. */
  value(mode?: string): VariableValue {
    const { modes, defaultModeId } = this.collection;
    const id = modes.find(({ name }) => name === mode)?.modeId ?? defaultModeId;
    const value = this.values.get(id) as VariableValue;
    return isAlias(value)
      ? (this.collection.document.variable(value.id) as StandInVariable).value(mode)
      : value;
  }
  number(): number {
    return Number(this.value());
  }
  setVariableCodeSyntax(platform: "WEB", value: string): void {
    this.alive("setVariableCodeSyntax");
    if (value === "") throw new Refused("setVariableCodeSyntax", "expected some code");
    this.codeSyntax[platform] = value;
  }
  override remove(): void {
    super.remove();
    const { variables } = this.collection.document;
    variables.splice(variables.indexOf(this), 1);
  }
}

export class StandInTextStyle extends Marked {
  readonly document: Document;
  description = "";
  readonly bound = new Map<string, StandInVariable>();
  #font: FontName = { family: "Inter", style: "Regular" };
  #size = 12;
  letterSpacing: LetterSpacing = { value: 0, unit: "PERCENT" };
  lineHeight: LineHeight = { unit: "AUTO" };

  constructor(document: Document) {
    super(document.id("S"), "Text style");
    this.document = document;
  }
  get fontName(): FontName {
    return this.#font;
  }
  set fontName(font: FontName) {
    this.document.checkFont("set_fontName", font);
    this.#font = font;
  }
  get fontSize(): number {
    return this.#size;
  }
  set fontSize(size: number) {
    this.document.checkFont("set_fontSize", this.#font);
    checkNumber("set_fontSize", size, 1);
    this.#size = size;
    this.bound.delete("fontSize");
  }
  setBoundVariable(field: TextField, variable: StandInVariable | null): void {
    this.document.checkFont("setBoundVariable", this.#font);
    if (!variable) {
      this.bound.delete(field);
      return;
    }
    variable.alive("setBoundVariable");
    if (field === "fontSize") this.#size = variable.number();
    else this.#font = this.document.closest(this.#font, variable.number());
    this.bound.set(field, variable);
  }
  override remove(): void {
    super.remove();
    this.document.textStyles.splice(this.document.textStyles.indexOf(this), 1);
  }
}

export class StandInEffectStyle extends Marked {
  readonly document: Document;
  description = "";
  #effects: readonly Effect[] = [];

  constructor(document: Document) {
    super(document.id("S"), "Effect style");
    this.document = document;
  }
  get effects(): readonly Effect[] {
    return this.#effects;
  }
  set effects(effects: readonly Effect[]) {
    this.alive("set_effects");
    checkEffects("set_effects", effects);
    this.document.checkBound("set_effects", effects, this.#effects);
    this.#effects = structuredClone(effects);
  }
  override remove(): void {
    super.remove();
    this.document.effectStyles.splice(this.document.effectStyles.indexOf(this), 1);
  }
}
