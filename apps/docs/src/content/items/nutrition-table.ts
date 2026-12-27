import type {
  Ingredient,
  IngredientListOwnProps,
  NutritionExtra,
  NutritionPortion,
  NutritionPrepared,
  NutritionTableOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const root: PropDocs<NutritionTableOwnProps> = {
  values: {
    type: "NutritionValues",
    required: true,
    description:
      "What is in 100 g or 100 ml: energyKj, energyKcal, fat, saturates, monounsaturates, polyunsaturates, carbohydrate, sugars, polyols, starch, fibre, protein and salt. Energy is in kJ and kcal, everything else in grams, as numbers or as texts such as “7.0”, “<0.5” and “trace”.",
  },
  per: {
    type: '"g" | "ml"',
    default: '"g"',
    description: "Whether that is by weight or by volume.",
  },
  portion: {
    type: "NutritionPortion",
    description:
      "Adds what is in a portion, reckoned from the values by 100: of the prepared food, if you give it.",
  },
  prepared: {
    type: "NutritionPrepared",
    description: "Adds what is in 100 g or 100 ml of the food once it is prepared.",
  },
  extras: {
    type: "readonly NutritionExtra[]",
    description: "Vitamins, minerals and what else you list, below the others.",
  },
  intake: {
    type: "boolean",
    default: "false",
    description:
      "Adds the share of an average adult's reference intake that is in the portion, or in 100 g without one.",
  },
  rows: {
    type: "readonly Nutrient[]",
    description:
      "Which rows there are, and in which order. Default: all that have a value. Tiles have energy, fat, saturates, sugars and salt.",
  },
  estimate: {
    type: "boolean",
    default: "false",
    description: "Works out energy from the other values where it is missing, and marks it.",
  },
  variant: {
    type: '"table" | "tiles"',
    default: '"table"',
    description: "All figures in a table, or those of the portion as tiles.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "Rows of 32 or 40px." },
  caption: {
    type: "ReactNode",
    default: '"Nutrition information"',
    description: "What the figures are about.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of the numbers. Default: the visitor's.",
  },
  labels: {
    type: "Partial<NutritionTableLabels>",
    description:
      "The words, for another language: caption, nutrient, portion, intake, missing, noIntake and estimateNote are text, nutrients and units have one for each, and ofWhich, hundred, prepared, intakeNote, share, lessThan and about are functions.",
  },
  children: {
    type: "ReactNode",
    description: "What else belongs below, such as where the salt comes from.",
  },
};

const portion: PropDocs<NutritionPortion> = {
  amount: {
    type: "number | string",
    required: true,
    description: "How many grams or millilitres it has.",
  },
  label: {
    type: "string",
    default: '"Per portion"',
    description: "The head of its column. The amount follows in brackets.",
  },
  values: {
    type: "NutritionValues",
    description:
      "What is in it, where that can't be reckoned from the values by 100, such as muesli with milk. They are written as they are.",
  },
};

const prepared: PropDocs<NutritionPrepared> = {
  values: {
    type: "NutritionValues",
    required: true,
    description: "What is in 100 g or 100 ml of it.",
  },
  label: {
    type: "string",
    default: '"Per 100 g, prepared"',
    description: "The head of its column.",
  },
};

const extra: PropDocs<NutritionExtra> = {
  id: {
    type: "string",
    description: "Tells it from the others when they change places. Default: its place.",
  },
  label: { type: "string", required: true, description: "Its name, such as “Vitamin C”." },
  value: {
    type: "number | string | null",
    required: true,
    description: "How much of it is in 100 g or 100 ml.",
  },
  unit: { type: "string", required: true, description: "Such as “mg” or “µg”." },
  share: {
    type: "number",
    description:
      "The share of the reference intake that is in 100 g or 100 ml, in percent. That of a portion or of the prepared food is reckoned from it.",
  },
  prepared: {
    type: "number | string | null",
    description: "How much of it is in 100 g or 100 ml of the prepared food.",
  },
  portion: {
    type: "number | string | null",
    description: "How much of it is in a portion, where that isn't reckoned.",
  },
};

const list: PropDocs<IngredientListOwnProps> = {
  items: {
    type: "readonly Ingredient[] | string",
    required: true,
    description:
      "The ingredients, the largest first, or one text with two stars before and after each allergen.",
  },
  contains: {
    type: "readonly string[]",
    description:
      "The allergens in a sentence of its own below. Without it the marked ones are read by screen readers alone, which don't hear what is bold.",
  },
  mayContain: { type: "readonly string[]", description: "What may be in it by chance." },
  title: {
    type: "ReactNode",
    default: '"Ingredients"',
    description: "What stands above. null for nothing.",
  },
  headingLevel: {
    type: "1 | 2 | 3 | 4 | 5 | 6 | null",
    default: "null",
    description: "The level of the title as a heading. null makes it plain text.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of the numbers. Default: the visitor's.",
  },
  labels: {
    type: "Partial<IngredientListLabels>",
    description:
      "The words, for another language: title and separator are text, contains and mayContain are functions that get the names.",
  },
};

const ingredient: PropDocs<Ingredient> = {
  name: { type: "string", required: true, description: "What it is called." },
  percent: {
    type: "number | string",
    description: 'How much of the food it is, in percent: 48, or "<2" for less than two.',
  },
  allergen: {
    type: "boolean",
    default: "false",
    description: "Whether people can be allergic to it: then it is bold, and named again in words.",
  },
  items: {
    type: "readonly Ingredient[]",
    description: "What it is made of. Stands behind it in brackets.",
  },
};

export default {
  kind: "component",
  id: "nutrition-table",
  title: "Nutrition Table",
  description: "What is in a food by 100 g and by portion, with its ingredients and allergens.",
  category: "commerce",
  keywords: [
    "nutrition facts",
    "food label",
    "ingredients",
    "allergens",
    "calories",
    "energy",
    "vitamins",
    "reference intake",
  ],
  imports: ["NutritionTable"],
  usage:
    '<NutritionTable\n  values={{\n    energyKj: 1549,\n    energyKcal: 368,\n    fat: "7.2",\n    saturates: "1.1",\n    carbohydrate: "58.7",\n    sugars: "12.4",\n    protein: "10.8",\n    salt: "0.02",\n  }}\n  portion={{ amount: 45 }}\n/>',
  examples: [
    "nutrition-table-basic",
    "nutrition-table-drink",
    "nutrition-table-tiles",
    "nutrition-table-ingredients",
  ],
  exampleTitles: {
    "nutrition-table-basic": "A jar of muesli",
    "nutrition-table-drink": "By 100 ml and by bottle",
    "nutrition-table-tiles": "Five figures on a dish",
    "nutrition-table-ingredients": "Ingredients with their allergens",
  },
  notes: [
    {
      id: "rules",
      title: "What the law asks for",
      text: "The rows, their order and their names follow the food label of the European Union. Other countries draw forms of their own line by line, such as the Nutrition Facts of the United States: this is not one of them. The component judges nothing and has no traffic lights. What has to stand on your page, and whether allergens may be named a second time below the ingredients, is for you to check.",
    },
    {
      id: "missing",
      title: "Missing isn't zero",
      text: "A value that you leave out has no row, and `null` reads “Not given”. A small amount is what you pass: “<0.5” stays, in a smaller portion too, and grows with one of more than 100 g. An amount that a portion would round to nothing reads “<0.1”.",
    },
    {
      id: "rounding",
      title: "How a portion is rounded",
      text: "Energy and amounts from 10 g up are whole numbers, smaller ones have one digit, and less than a gram of salt has two. Vitamins and minerals keep two figures. The values by 100 are written as you give them, so “7.0” keeps its zero.",
      code: '<NutritionTable\n  values={{ fat: "1.4", carbohydrate: "67", protein: "11", salt: "2.1" }}\n  portion={{\n    label: "With 125 ml of milk",\n    amount: 30,\n    values: { fat: "2.4", carbohydrate: "26", protein: "7.6", salt: "0.76" },\n  }}\n/>',
    },
    {
      id: "energy",
      title: "Energy that is worked out",
      text: "With `estimate`, energy that is missing is worked out from the other values: 37 kJ for a gram of fat, 17 for one of carbohydrate or protein, 8 for one of fibre and 10 for one of polyols. It is marked with ≈, and a sentence below says so. Without fat, carbohydrate and protein there is nothing to work it out from, and it stays away.",
    },
  ],
  props: [
    { component: "NutritionTable", rows: root, inherits: renderNote("div") },
    { component: "NutritionPortion", rows: portion },
    { component: "NutritionPrepared", rows: prepared },
    { component: "NutritionExtra", rows: extra },
    { component: "IngredientList", rows: list, inherits: renderNote("div") },
    { component: "Ingredient", rows: ingredient },
  ],
  variants: {
    axes: {
      variant: ["table", "tiles"],
      size: ["sm", "md"],
      columns: ["by 100", "with a portion", "with the daily share"],
    },
  },
  size: {
    limit: 4100,
    why: "It is a table and tiles with the words of twelve nutrients, and the list of ingredients.",
  },
  accessibility:
    "A real table with a caption, and heads for its rows and columns. A row such as “of which saturates” is read as “Fat, of which saturates”, “<0.5 g” as “less than 0.5 g” and an empty share as “None”. The tiles are a description list in a group with a name. Allergens are strong elements, which most screen readers don't announce, so they are named again in a sentence: in sight with `contains`, and otherwise for screen readers alone.",
  motion: "Nothing moves.",
  variables: [
    {
      name: "--glowyx-nutrition-table-tile-radius",
      type: "radius",
      default: "var(--radius)",
      description: "The corner of one of the Nutrition Tiles.",
      part: "nutrition-tile",
    },
    {
      name: "--glowyx-nutrition-table-tile-gap",
      default: "0.5rem",
      description: "The space between two Nutrition Tiles.",
      part: "nutrition-tiles",
    },
  ],
} as const satisfies Item;
