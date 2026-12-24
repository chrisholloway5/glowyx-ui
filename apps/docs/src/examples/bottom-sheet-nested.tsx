import {
  BottomSheet,
  BottomSheetBody,
  BottomSheetClose,
  BottomSheetContent,
  BottomSheetDescription,
  BottomSheetFooter,
  BottomSheetHeader,
  BottomSheetTitle,
  BottomSheetTrigger,
  Button,
} from "glowyx-ui";

export default function BottomSheetNested() {
  return (
    <BottomSheet>
      <BottomSheetTrigger render={<Button variant="outline" />}>Share the album</BottomSheetTrigger>
      <BottomSheetContent>
        <BottomSheetHeader>
          <BottomSheetTitle>Share “Winter at the lake”</BottomSheetTitle>
          <BottomSheetDescription>
            32 pictures. Nobody else can see them yet.
          </BottomSheetDescription>
        </BottomSheetHeader>
        <BottomSheetBody>
          <p className="text-sm leading-relaxed">
            Everybody with the link can look at the pictures and save them. They can't add any.
          </p>
        </BottomSheetBody>
        <BottomSheetFooter>
          <BottomSheet>
            <BottomSheetTrigger render={<Button variant="outline" />}>
              Make a link
            </BottomSheetTrigger>
            <BottomSheetContent>
              <BottomSheetHeader>
                <BottomSheetTitle>How long should it work?</BottomSheetTitle>
              </BottomSheetHeader>
              <BottomSheetFooter>
                <BottomSheetClose render={<Button variant="outline" />}>One week</BottomSheetClose>
                <BottomSheetClose render={<Button />}>Until I stop it</BottomSheetClose>
              </BottomSheetFooter>
            </BottomSheetContent>
          </BottomSheet>
          <BottomSheetClose render={<Button />}>Done</BottomSheetClose>
        </BottomSheetFooter>
      </BottomSheetContent>
    </BottomSheet>
  );
}
