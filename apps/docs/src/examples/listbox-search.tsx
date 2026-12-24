import { Listbox, ListboxEmpty, ListboxItem, ListboxSearch } from "glowyx-ui";

const languages = [
  "Čeština",
  "Dansk",
  "Deutsch",
  "English",
  "Español",
  "Français",
  "Italiano",
  "Nederlands",
  "Polski",
  "Português",
  "Svenska",
  "Türkçe",
];

export default function ListboxWithSearch() {
  return (
    <Listbox
      aria-label="Languages you speak"
      multiple
      defaultValue={["English"]}
      maxHeight={208}
      search={<ListboxSearch aria-label="Search languages" placeholder="Search languages" />}
      empty={<ListboxEmpty>No language with these letters</ListboxEmpty>}
      className="max-w-64"
    >
      {languages.map((language) => (
        <ListboxItem key={language} value={language}>
          {language}
        </ListboxItem>
      ))}
    </Listbox>
  );
}
