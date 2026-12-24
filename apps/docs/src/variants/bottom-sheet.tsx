import {
  BottomSheet,
  BottomSheetBody,
  BottomSheetClose,
  BottomSheetContent,
  BottomSheetFooter,
  BottomSheetHeader,
  BottomSheetTitle,
  BottomSheetTrigger,
  Button,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type bottomSheet from "../content/items/bottom-sheet.ts";

const heights = {
  content: { name: "content", snapPoints: undefined },
  "one-point": { name: "one height", snapPoints: [0.5] },
  "three-points": { name: "three heights", snapPoints: [1 / 3, 2 / 3, 1] },
};

const steps = Array.from({ length: 14 }, (_, index) => `Step ${index + 1}`);

/** The trigger, named after its sheet: those of a whole table can't be open at once. */
export default function BottomSheetVariant({
  height,
  modal,
  width,
  handle,
}: CombinationOf<typeof bottomSheet>) {
  const { name, snapPoints } = heights[height];
  const words = [name, width === "full" && "full", !modal && "page in use"];
  const label = [...words, !handle && "no handle"].filter(Boolean).join(", ");
  return (
    <BottomSheet snapPoints={snapPoints} modal={modal}>
      <BottomSheetTrigger render={<Button variant="outline" size="sm" />}>
        {label}
      </BottomSheetTrigger>
      <BottomSheetContent width={width} showHandle={handle}>
        <BottomSheetHeader>
          <BottomSheetTitle>{label}</BottomSheetTitle>
        </BottomSheetHeader>
        <BottomSheetBody className="flex flex-col gap-4 text-sm">
          {steps.map((step) => (
            <p key={step}>{step}</p>
          ))}
        </BottomSheetBody>
        <BottomSheetFooter>
          <BottomSheetClose render={<Button />}>Done</BottomSheetClose>
        </BottomSheetFooter>
      </BottomSheetContent>
    </BottomSheet>
  );
}
