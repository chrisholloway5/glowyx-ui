import { ChoiceChip, ChoiceChips, Field, FieldLabel } from "glowyx-ui";
import {
  EggOffIcon,
  FishIcon,
  LeafIcon,
  MilkOffIcon,
  NutOffIcon,
  WheatOffIcon,
} from "lucide-react";

export default function ChoiceChipsSeveral() {
  return (
    <Field className="w-full max-w-md">
      <FieldLabel>What does the kitchen need to know?</FieldLabel>
      <ChoiceChips multiple max={3} variant="soft" defaultValue={["vegetarian"]}>
        <ChoiceChip value="vegetarian" icon={<LeafIcon />}>
          Vegetarian
        </ChoiceChip>
        <ChoiceChip value="fish" icon={<FishIcon />}>
          Fish is fine
        </ChoiceChip>
        <ChoiceChip value="milk" icon={<MilkOffIcon />}>
          No milk
        </ChoiceChip>
        <ChoiceChip value="nuts" icon={<NutOffIcon />}>
          No nuts
        </ChoiceChip>
        <ChoiceChip value="wheat" icon={<WheatOffIcon />}>
          No wheat
        </ChoiceChip>
        <ChoiceChip value="eggs" icon={<EggOffIcon />}>
          No eggs
        </ChoiceChip>
      </ChoiceChips>
    </Field>
  );
}
