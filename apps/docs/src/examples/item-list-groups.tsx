import {
  Avatar,
  AvatarFallback,
  Item,
  ItemContent,
  ItemList,
  ItemListGroup,
  ItemMedia,
  ItemTitle,
} from "glowyx-ui";

const names = [
  "Ada Lindqvist",
  "Amir Haddad",
  "Ana Silva",
  "Ben Okafor",
  "Bruna Costa",
  "Carlos Vega",
  "Chloé Martin",
  "Clara Vogt",
  "Dev Patel",
  "Dora Novak",
];

const letters = [...new Set(names.map((name) => name.charAt(0)))];
const initials = (name: string) => name.replace(/(\S)\S*\s*/g, "$1");

export default function ItemListGroups() {
  return (
    // The box scrolls, so the letters stick to its top and not below the bar of the page.
    <section
      aria-label="Address book"
      className="h-80 w-full max-w-sm overflow-y-auto rounded-xl border border-border [--glowyx-sticky-top:0px]"
    >
      <ItemList size="sm">
        {letters.map((letter) => (
          <ItemListGroup key={letter} label={letter} sticky className="mt-0!">
            {names
              .filter((name) => name.startsWith(letter))
              .map((name) => (
                <Item key={name} href={`#${name.split(" ")[0]?.toLowerCase()}`}>
                  <ItemMedia>
                    <Avatar>
                      <AvatarFallback>{initials(name)}</AvatarFallback>
                    </Avatar>
                  </ItemMedia>
                  <ItemContent>
                    <ItemTitle>{name}</ItemTitle>
                  </ItemContent>
                </Item>
              ))}
          </ItemListGroup>
        ))}
      </ItemList>
    </section>
  );
}
