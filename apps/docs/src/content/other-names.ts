/**
 * What other libraries call our pieces, for people who come from there: the names of parts, props and
 * packages, which an entry's own keywords leave out. By a piece's id, or the address of another page.
 * An id that isn't there yet does no harm.
 */
export const otherNames: Readonly<Record<string, readonly string[]>> = {
  "alert-dialog": ["AlertDialogAction", "AlertDialogCancel"],
  breadcrumbs: ["Breadcrumb", "BreadcrumbItem", "BreadcrumbList"],
  calendar: ["react-day-picker"],
  carousel: ["embla", "swiper", "slick"],
  command: ["CommandDialog"],
  "data-table": ["tanstack table", "ag grid"],
  "date-picker": ["react-datepicker"],
  dialog: ["DialogOverlay", "lightbox"],
  drawer: ["vaul", "SheetContent", "SheetTrigger"],
  field: ["FormField", "FormItem", "FormControl", "FormMessage"],
  "line-chart": ["recharts", "chart.js"],
  menu: [
    "DropdownMenuItem",
    "DropdownMenuTrigger",
    "DropdownMenuContent",
    "DropdownMenuLabel",
    "DropdownMenuSubContent",
  ],
  "otp-field": ["InputOTP"],
  pagination: ["PaginationContent"],
  "resizable-panels": ["ResizablePanelGroup", "ResizableHandle"],
  select: ["SelectLabel", "SelectGroup", "react-select"],
  toast: ["sonner", "react-hot-toast"],
  "/docs/getting-started/": ["asChild", "onSelect", "shadcn ui"],
};
