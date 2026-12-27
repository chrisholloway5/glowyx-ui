"use client";

import { type ComponentType, useEffect, useState } from "react";

const Nothing = () => null;

/**
 * A part of a page that comes along when it is wanted, such as the register. Until it is there `Waiting` stands in its
 * place, also for as long as there is no connection to fetch it with. `load` fetches it before it is wanted.
 */
export function later<Props extends object>(
  fetchPart: () => Promise<ComponentType<Props>>,
  Waiting: ComponentType<Props> = Nothing,
) {
  let part: ComponentType<Props> | undefined;
  const load = async () => {
    part ??= await fetchPart().catch(() => undefined);
    return part;
  };

  function Later(props: Props) {
    const [Part, setPart] = useState(() => part);
    useEffect(() => {
      if (Part) return;
      let isHere = true;
      let again: ReturnType<typeof setTimeout> | undefined;
      const get = async () => {
        const found = await load();
        if (!isHere) return;
        if (found) setPart(() => found);
        else again = setTimeout(get, 2000);
      };
      void get();
      return () => {
        isHere = false;
        clearTimeout(again);
      };
    }, [Part]);
    return Part ? <Part {...props} /> : <Waiting {...props} />;
  }
  return Object.assign(Later, { load });
}
