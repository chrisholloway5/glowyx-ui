import {
  BottomSheet,
  BottomSheetClose,
  BottomSheetContent,
  BottomSheetDescription,
  BottomSheetFooter,
  BottomSheetHeader,
  BottomSheetTitle,
  BottomSheetTrigger,
  Button,
} from "glowyx-ui";

export default function BottomSheetBasic() {
  return (
    <BottomSheet>
      <BottomSheetTrigger render={<Button variant="outline" />}>Leave the walk</BottomSheetTrigger>
      <BottomSheetContent>
        <BottomSheetHeader>
          <BottomSheetTitle>Leave Saturday's walk?</BottomSheetTitle>
          <BottomSheetDescription>
            Your place goes to the next person on the list. You can join again while there is room.
          </BottomSheetDescription>
        </BottomSheetHeader>
        <BottomSheetFooter>
          <BottomSheetClose render={<Button variant="outline" />}>Stay</BottomSheetClose>
          <BottomSheetClose render={<Button />}>Leave the walk</BottomSheetClose>
        </BottomSheetFooter>
      </BottomSheetContent>
    </BottomSheet>
  );
}
