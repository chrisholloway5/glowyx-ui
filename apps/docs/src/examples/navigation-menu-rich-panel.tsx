import {
  Link,
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuPanelLink,
  NavigationMenuTrigger,
} from "glowyx-ui";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  ClipboardList,
  LifeBuoy,
  MessageSquare,
  ReceiptText,
  Users,
} from "lucide-react";

const parts = [
  {
    href: "/product/calendar",
    icon: <CalendarDays />,
    title: "Calendar",
    description: "Appointments for the whole practice, side by side.",
  },
  {
    href: "/product/reminders",
    icon: <MessageSquare />,
    title: "Reminders",
    description: "A text the day before, and fewer empty chairs.",
  },
  {
    href: "/product/records",
    icon: <ClipboardList />,
    title: "Records",
    description: "Every visit on one page, with its pictures.",
  },
  {
    href: "/product/invoices",
    icon: <ReceiptText />,
    title: "Invoices",
    description: "Written at the front desk and paid by phone.",
  },
];

export default function NavigationMenuRichPanel() {
  return (
    <NavigationMenu label="Main">
      <NavigationMenuList>
        <NavigationMenuItem>
          <NavigationMenuTrigger>Product</NavigationMenuTrigger>
          <NavigationMenuContent columns={2}>
            {parts.map((part) => (
              <NavigationMenuPanelLink key={part.href} {...part} />
            ))}
            <div className="border-border border-t bg-muted/50 px-4 py-3 text-sm">
              <Link
                standalone
                variant="quiet"
                href="/product"
                icon={<ArrowRight className="rtl:-scale-x-100" />}
              >
                Everything it can do
              </Link>
            </div>
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuTrigger>Help</NavigationMenuTrigger>
          <NavigationMenuContent>
            <NavigationMenuPanelLink
              href="/help"
              icon={<BookOpen />}
              title="Guides"
              description="From the first day to the yearly report."
            />
            <NavigationMenuPanelLink
              href="/help/courses"
              icon={<Users />}
              title="Courses"
              description="An hour by video, for up to ten people."
            />
            <NavigationMenuPanelLink
              href="/help/contact"
              icon={<LifeBuoy />}
              title="Ask us"
              description="We answer on the same day."
            />
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuLink href="/prices">Prices</NavigationMenuLink>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  );
}
