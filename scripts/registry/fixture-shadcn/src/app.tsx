// Uses each component the check installs beside the four this app already had.
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";
import { Field, FieldLabel } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import {
  Pagination,
  PaginationItem,
  PaginationLink,
  PaginationList,
} from "@/components/ui/pagination";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider, SliderLabel } from "@/components/ui/slider";
import { Toaster, toast } from "@/components/ui/toast";
import { Toggle } from "@/components/ui/toggle";
import { ToggleGroup } from "@/components/ui/toggle-group";

export function App() {
  return (
    <main>
      <Dialog>
        <DialogTrigger render={<Button />}>Rename</DialogTrigger>
        <DialogContent>
          <DialogTitle>Rename the file</DialogTitle>
          <Label htmlFor="name">Name</Label>
          <input id="name" />
        </DialogContent>
      </Dialog>
      <AlertDialog>
        <AlertDialogTrigger render={<Button variant="destructive" />}>Delete</AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogTitle>Delete the file?</AlertDialogTitle>
          <AlertDialogClose render={<Button variant="outline" />}>Cancel</AlertDialogClose>
        </AlertDialogContent>
      </AlertDialog>
      <Drawer>
        <DrawerTrigger render={<Button />}>Filters</DrawerTrigger>
        <DrawerContent>
          <DrawerTitle>Filters</DrawerTitle>
        </DrawerContent>
      </Drawer>
      <Field>
        <FieldLabel>Fruit</FieldLabel>
        <Select items={[{ value: "apple", label: "Apple" }]}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="apple">Apple</SelectItem>
          </SelectContent>
        </Select>
      </Field>
      <Slider defaultValue={40}>
        <SliderLabel>Volume</SliderLabel>
      </Slider>
      <ToggleGroup aria-label="Align" defaultValue={["left"]}>
        <Toggle value="left">Left</Toggle>
        <Toggle value="right" variant="outline" size="sm">
          Right
        </Toggle>
      </ToggleGroup>
      <Pagination>
        <PaginationList>
          <PaginationItem>
            <PaginationLink href="?page=1" current>
              1
            </PaginationLink>
          </PaginationItem>
        </PaginationList>
      </Pagination>
      <Button onClick={() => toast.success("Saved")}>Save</Button>
      <Toaster />
    </main>
  );
}
