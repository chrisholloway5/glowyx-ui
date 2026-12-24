import { Listbox, ListboxGroup, ListboxGroupLabel, ListboxItem } from "glowyx-ui";

const contacts = {
  A: ["Ada Okafor", "Anton Weiss"],
  B: ["Beatriz Lima", "Ben Carter", "Birgit Holm"],
  C: ["Chiara Conti"],
  D: ["Daniel Novak", "Dina Haddad"],
};

export default function ListboxGroups() {
  return (
    <Listbox aria-label="Contacts" defaultValue="Ben Carter" maxHeight={232} className="max-w-64">
      {Object.entries(contacts).map(([letter, names]) => (
        <ListboxGroup key={letter}>
          <ListboxGroupLabel>{letter}</ListboxGroupLabel>
          {names.map((name) => (
            <ListboxItem key={name} value={name}>
              {name}
            </ListboxItem>
          ))}
        </ListboxGroup>
      ))}
    </Listbox>
  );
}
