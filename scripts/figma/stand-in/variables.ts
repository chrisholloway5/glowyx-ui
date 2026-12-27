/** Variables, collections and styles of the stand-in. */
import type {
  ComposedColor,
  Effect,
  FontName,
  LetterSpacing,
  LineHeight,
  Rgb1,
  TextField,
  VariableAlias,
  VariableType,
  VariableValue,
} from "../../../apps/figma/src/api.ts";
import type { Document } from "./document.ts";
import { Marked } from "./nodes.ts";
import { checkColour, checkEffects, checkNumber, Refused } from "./rules.ts";

/** Where each type of variable may be offered. One that is true or false has no such places. */
const SCOPES: Readonly<Record<VariableType, readonly string[]>> = {
  COLOR: [
    ...["ALL_SCOPES", "ALL_FILLS", "FRAME_FILL", "SHAPE_FILL", "TEXT_FILL"],
    ...["STROKE_COLOR", "EFFECT_COLOR"],
  ],
  FLOAT: [
    ...["ALL_SCOPES", "TEXT_CONTENT", "CORNER_RADIUS", "WIDTH_HEIGHT", "GAP", "OPACITY"],
    ...["COLOR_OPACITY", "STROKE_FLOAT", "EFFECT_FLOAT", "FONT_WEIGHT", "FONT_SIZE"],
    ...["LINE_HEIGHT", "LETTER_SPACING", "PARAGRAPH_SPACING", "PARAGRAPH_INDENT"],
  ],
  STRING: ["ALL_SCOPES", "TEXT_CONTENT", "FONT_FAMILY", "FONT_STYLE"],
  BOOLEAN: [],
};
/** Each of these takes in others, and can't stand beside one of them. */
const WIDE = { ALL_SCOPES: /./, ALL_FILLS: /^(FRAME|SHAPE|TEXT)_FILL$/ };
const isAlias = (value: VariableValue): value is VariableAlias =>
  typeof value === "object" && "type" in value;
const isPart = (value: VariableValue): value is ComposedColor =>
  typeof value === "object" && "opacity" in value;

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
      if (!SCOPES[this.resolvedType].includes(scope))
        throw new Refused("set_scopes", `${scope} is no scope of a ${this.resolvedType} variable`);
    if (new Set(scopes).size < scopes.length)
      throw new Refused("set_scopes", "the same scope is there twice");
    for (const [wide, part] of Object.entries(WIDE))
      if (scopes.includes(wide) && scopes.some((other) => other !== wide && part.test(other)))
        throw new Refused("set_scopes", `${wide} can't stand beside a part of it`);
    this.#scopes = [...scopes];
  }
  setValueForMode(modeId: string, value: VariableValue): void {
    const where = "setValueForMode";
    this.alive(where);
    if (!this.collection.modes.some((mode) => mode.modeId === modeId))
      throw new Refused(where, `the collection has no mode "${modeId}"`);
    if (isPart(value)) {
      if (!this.collection.document.parts)
        throw new Refused(where, 'Property "value" failed validation: Unrecognized key "opacity"');
      checkNumber(where, value.opacity, 0);
      if (value.opacity > 100)
        throw new Refused(where, `an opacity goes from 0 to 100, not ${value.opacity}`);
    }
    const alias = isPart(value) ? value.color : value;
    if (isAlias(alias)) {
      const other = this.collection.document.variable(alias.id);
      if (!other) throw new Refused(where, `no variable has the id "${alias.id}"`);
      if (other.resolvedType !== this.resolvedType)
        throw new Refused(where, `an alias needs the same type: ${other.name}`);
      for (let at: StandInVariable | undefined = other; at; at = at.follows())
        if (at === this) throw new Refused(where, `"${this.name}" would follow itself`);
    } else if (this.resolvedType === "COLOR") {
      if (typeof alias !== "object") throw new Refused(where, "a colour needs r, g, b and a");
      checkColour(where, alias, "a" in alias);
    } else if (this.resolvedType === "FLOAT") checkNumber(where, value);
    else if (typeof value !== this.resolvedType.toLowerCase())
      throw new Refused(where, `${String(value)} is no ${this.resolvedType}`);
    this.values.set(modeId, value);
  }
  /** The variable it is an alias or a part of, in its first mode. */
  follows(): StandInVariable | undefined {
    const value = this.values.get(this.collection.defaultModeId);
    const alias = value !== undefined && isPart(value) ? value.color : value;
    return alias !== undefined && isAlias(alias)
      ? this.collection.document.variable(alias.id)
      : undefined;
  }
  /** What it comes to in a mode of this name, or in the first. */
  value(mode?: string): VariableValue {
    const { modes, defaultModeId } = this.collection;
    const id = modes.find(({ name }) => name === mode)?.modeId ?? defaultModeId;
    const value = this.values.get(id) as VariableValue;
    const of = ({ id }: VariableAlias) =>
      (this.collection.document.variable(id) as StandInVariable).value(mode);
    if (isPart(value)) {
      const whole = of(value.color) as Rgb1;
      // One that is see-through already stays as it is.
      return (whole.a ?? 1) < 1 ? whole : { ...whole, a: value.opacity / 100 };
    }
    return isAlias(value) ? of(value) : value;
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
