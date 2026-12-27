import type { Person } from "@/lib/people";
import { Picture } from "./picture";

/**
 * Somebody as small as a coin. Our pictures show people from head to foot, so it goes nearer to the head. For portraits
 * of yours, take the class out.
 */
export function Face({ person }: { person: Person }) {
  return (
    <Picture
      file={person.picture}
      alt=""
      sizes="10rem"
      className="origin-[50%_14%] scale-[2.6] object-top"
    />
  );
}
