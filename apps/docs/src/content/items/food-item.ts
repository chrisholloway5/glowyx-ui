import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "food-item",
  category: "shop-templates",
  family: "food",
  title: "Dish Options",
  description: "One dish with its sizes, extras and wishes, priced as you choose.",
  keywords: [
    "food ordering",
    "menu item",
    "product options",
    "pizza toppings",
    "extras",
    "allergens",
    "add to order",
    "restaurant",
  ],
  usage: `import { FoodItem } from "@/components/food-item/food-item";

export default function Page() {
  return <FoodItem />;
}`,
  makeItYours: [
    {
      text: "The dish stands in `food-item-data.tsx` with its price, its groups and what is in it. A group with `least: 1, most: 1` is a size, `most: 3` allows three, and `free: 2` gives away the two dearest. A group that is left out leaves no gap, and neither does a picture.",
    },
    {
      text: "`contains` names what is in the dish and in each option, by the ids of `euAllergens`, and `[]` says that none of the fourteen are. Leave it out where the kitchen hasn't said: the page then says that it isn't stated, and never that all is well.",
    },
    {
      text: "Give `onAdd` to a client component of yours. It gets the dish, the choices, the number and the note. Return a sentence if it can't be added, such as an extra that has just run out, and the choices stay. Work the price out again on your server.",
      code: "const [lines, setLines] = useState<FoodChoice[]>([]);\n\nreturn <FoodItemForm dish={dish} onAdd={(line) => setLines([...lines, line])} />;",
    },
    {
      text: "Over a menu, `FoodItemDialog` in `food-item-dialog.tsx` has the same choices in a window, and in a sheet on a phone. Pass the line somebody changes as `value`, and what `onAdd` gives you takes its place.",
      code: "<FoodItemDialog\n  dish={open}\n  value={line}\n  onAdd={replace}\n  onRemove={remove}\n  onClose={() => setOpen(null)}\n/>",
    },
    {
      text: "`closed` says why nobody can order now, in your own words. The choices stay for later.",
      code: '<FoodItem closed="The kitchen is closed. It opens again at 11:30." />',
    },
  ],
  keyboard: [
    { keys: "Tab", action: "Goes from group to group, and through the extras of one." },
    { keys: "Arrow keys", action: "Choose within a group of which one is needed." },
    { keys: "Space", action: "Takes an extra, or takes it away." },
    {
      keys: "Enter on the button",
      action: "Adds the dish, or goes to the first group that is still open.",
    },
  ],
  accessibility:
    "Each group is a fieldset with its rule in the legend, and the price belongs to the name of an extra: “Egg, €1.50 more”. The button never goes dead over a missing choice: it moves the focus to the group and says what is missing there. The whole sum is read out a moment after the last choice. What is in the dish is a list of words, and grows with the choices. Without scripts the page shows the dish, its choices and the telephone.",
} as const satisfies Item;
