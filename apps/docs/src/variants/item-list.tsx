import {
  Avatar,
  AvatarFallback,
  Item,
  ItemContent,
  ItemDescription,
  ItemList,
  ItemMedia,
  ItemMeta,
  ItemTitle,
} from "glowyx-ui";
import { FileTextIcon } from "lucide-react";
import type { ReactNode } from "react";
import type { CombinationOf } from "../content/item.ts";
import type itemList from "../content/items/item-list.ts";

type Look = CombinationOf<typeof itemList>;

// Drawn here: the docs load no pictures from elsewhere.
const photo = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" fill="#bfdbfe"/><circle cx="68" cy="28" r="10" fill="#fef3c7"/><path d="M0 72 30 40l22 22 14-12 30 28v18H0z" fill="#1d4ed8"/></svg>',
)}`;

const pictures: Record<Exclude<Look["media"], "none">, ReactNode> = {
  icon: <FileTextIcon />,
  avatar: (
    <Avatar>
      <AvatarFallback>AS</AvatarFallback>
    </Avatar>
  ),
  // biome-ignore lint/performance/noImgElement: a framework's image component takes the same props.
  image: <img src={photo} alt="" />,
};

export default function ItemListVariant({ variant, size, media, state }: Look) {
  const picture = media !== "none" && <ItemMedia>{pictures[media]}</ItemMedia>;
  return (
    <ItemList variant={variant} size={size} aria-label="Files" className="w-88 max-w-full">
      <Item href="#plan" selected={state === "selected"} disabled={state === "disabled"}>
        {picture}
        <ItemContent>
          <ItemTitle>Floor plan</ItemTitle>
          <ItemDescription>From Ana Silva</ItemDescription>
        </ItemContent>
        <ItemMeta>Monday</ItemMeta>
      </Item>
      <Item href="#budget">
        {picture}
        <ItemContent>
          <ItemTitle>Budget</ItemTitle>
          <ItemDescription>From Ben Okafor</ItemDescription>
        </ItemContent>
        <ItemMeta>Sunday</ItemMeta>
      </Item>
    </ItemList>
  );
}
