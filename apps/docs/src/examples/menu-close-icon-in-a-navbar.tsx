import {
  Button,
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
  MenuCloseIcon,
} from "glowyx-ui";

const pages = ["Bread", "Cakes", "Opening hours", "Find us"];

export default function MenuCloseIconInANavbar() {
  return (
    <header className="flex w-full max-w-sm items-center justify-between rounded-lg border border-border bg-card py-2 ps-4 pe-2 text-card-foreground">
      <a href="#home" className="rounded-sm font-semibold">
        Hill Street Bakery
      </a>
      {/* From below, the drawer leaves the bar in sight, and a press on the cross closes it. */}
      <Drawer side="bottom">
        <DrawerTrigger render={<Button variant="ghost" size="icon" aria-label="Menu" />}>
          <MenuCloseIcon size="md" align="start" />
        </DrawerTrigger>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Pages</DrawerTitle>
          </DrawerHeader>
          <nav aria-label="Pages">
            <ul className="flex flex-col gap-1">
              {pages.map((page) => (
                <li key={page}>
                  <a
                    href={`#${page.toLowerCase().replaceAll(" ", "-")}`}
                    className="block rounded-md px-3 py-2.5 hover:bg-muted"
                  >
                    {page}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </DrawerContent>
      </Drawer>
    </header>
  );
}
