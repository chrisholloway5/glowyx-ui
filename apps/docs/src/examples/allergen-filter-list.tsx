import { AllergenFilter } from "glowyx-ui";

const allergens = [
  { id: "gluten", label: "Wheat and other gluten" },
  { id: "milk", label: "Milk" },
  { id: "eggs", label: "Eggs" },
  { id: "nuts", label: "Tree nuts" },
  { id: "peanuts", label: "Peanuts" },
  { id: "soya", label: "Soya" },
];

export default function AllergenFilterList() {
  return (
    <AllergenFilter
      view="list"
      allergens={allergens}
      defaultValue={{ without: ["nuts", "peanuts"] }}
      className="max-w-xl"
    >
      <p>We bake everything in one room, so traces of nuts can be in all of it.</p>
    </AllergenFilter>
  );
}
