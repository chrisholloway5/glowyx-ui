import {
  Button,
  Checkbox,
  Label,
  ResponsivePopover,
  ResponsivePopoverBody,
  ResponsivePopoverClose,
  ResponsivePopoverContent,
  ResponsivePopoverFooter,
  ResponsivePopoverHeader,
  type ResponsivePopoverProps,
  ResponsivePopoverTitle,
  ResponsivePopoverTrigger,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "glowyx-ui";

const years = ["2019", "2020", "2021", "2022", "2023", "2024", "2025", "2026"];

function Filters(props: Omit<ResponsivePopoverProps, "children">) {
  return (
    <ResponsivePopover {...props}>
      <ResponsivePopoverTrigger render={<Button />}>Filter</ResponsivePopoverTrigger>
      <ResponsivePopoverContent>
        <ResponsivePopoverHeader>
          <ResponsivePopoverTitle>Filter orders</ResponsivePopoverTitle>
        </ResponsivePopoverHeader>
        <ResponsivePopoverBody>
          <Label>
            <Checkbox /> Paid
          </Label>
          <Select defaultValue="2026">
            <SelectTrigger aria-label="Year">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {years.map((year) => (
                <SelectItem key={year} value={year}>
                  {year}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </ResponsivePopoverBody>
        <ResponsivePopoverFooter>
          <ResponsivePopoverClose render={<Button size="sm" />}>Apply</ResponsivePopoverClose>
        </ResponsivePopoverFooter>
      </ResponsivePopoverContent>
    </ResponsivePopover>
  );
}

export const Closed = () => (
  <>
    <Filters />
    <p style={{ height: 2000 }}>Orders</p>
  </>
);
export const Open = () => <Filters defaultOpen />;
