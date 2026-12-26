import {
  MegaMenuColumn,
  MegaMenuLink,
  MegaMenuPanel,
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "glowyx-ui";

const groups = [
  {
    heading: "Read",
    links: [
      { href: "/read/new", title: "New this month", badge: "42" },
      { href: "/read/novels", title: "Novels" },
      { href: "/read/large-print", title: "Large print" },
      { href: "/read/newspapers", title: "Newspapers" },
    ],
  },
  {
    heading: "Watch and listen",
    links: [
      { href: "/watch/films", title: "Films" },
      { href: "/watch/audiobooks", title: "Audiobooks" },
      { href: "/watch/records", title: "Records" },
    ],
  },
  {
    heading: "For children",
    links: [
      { href: "/children/picture-books", title: "Picture books" },
      { href: "/children/school", title: "Help with school" },
      { href: "/children/games", title: "Games to borrow" },
    ],
  },
  {
    heading: "More than books",
    links: [
      { href: "/things/tools", title: "Tools" },
      { href: "/things/instruments", title: "Instruments" },
      { href: "https://example.com/e-books", title: "E-books", external: true },
    ],
  },
];

export default function MegaMenuColumns() {
  return (
    <NavigationMenu label="Library">
      <NavigationMenuList>
        <NavigationMenuItem>
          <NavigationMenuTrigger>Borrow</NavigationMenuTrigger>
          <MegaMenuPanel columns={4}>
            {groups.map(({ heading, links }) => (
              <MegaMenuColumn key={heading} heading={heading}>
                {links.map((link) => (
                  <MegaMenuLink key={link.href} {...link} />
                ))}
              </MegaMenuColumn>
            ))}
          </MegaMenuPanel>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuLink href="/hours">Opening hours</NavigationMenuLink>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  );
}
