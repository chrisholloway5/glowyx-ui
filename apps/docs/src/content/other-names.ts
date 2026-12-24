/**
 * What other libraries call our pieces, for people who come from there: the names of parts, props and
 * packages, which an entry's own keywords leave out, and more words that people type. By a piece's id,
 * or the address of another page.
 */
export const otherNames: Readonly<Record<string, readonly string[]>> = {
  "alert-dialog": ["AlertDialogAction", "AlertDialogCancel"],
  breadcrumbs: ["Breadcrumb", "BreadcrumbItem", "BreadcrumbList"],
  calendar: ["react-day-picker"],
  command: ["CommandDialog"],
  "date-picker": ["react-datepicker"],
  dialog: ["DialogOverlay"],
  drawer: ["vaul", "SheetContent", "SheetTrigger"],
  field: ["FormField", "FormItem", "FormControl", "FormMessage"],
  "file-upload": ["upload image", "image upload", "uploader"],
  lightbox: ["image gallery", "photo gallery"],
  "line-chart": ["recharts", "chart.js"],
  menu: [
    "DropdownMenuItem",
    "DropdownMenuTrigger",
    "DropdownMenuContent",
    "DropdownMenuLabel",
    "DropdownMenuSubContent",
  ],
  navbar: ["NavigationMenu"],
  "otp-field": ["InputOTP", "one-time password"],
  pagination: ["PaginationContent"],
  "phone-input": ["phone number"],
  "photo-collage": ["image gallery", "photo gallery"],
  "resizable-panels": ["ResizablePanelGroup", "ResizableHandle"],
  "scroll-row": ["embla", "swiper", "slick", "image slider", "image carousel"],
  select: ["SelectLabel", "SelectGroup", "react-select"],
  stepper: ["step indicator"],
  table: ["tanstack table", "ag grid"],
  "tags-input": ["chips input"],
  toast: ["sonner", "react-hot-toast"],
  "/docs/categories/ai/": ["ai chat", "chatbot"],
  "/docs/getting-started/": ["asChild", "onSelect", "shadcn ui", "tailwind 3", "tailwind v3"],
};
