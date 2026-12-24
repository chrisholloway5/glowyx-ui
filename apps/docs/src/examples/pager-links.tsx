"use client";

import { Pager, PagerJump } from "glowyx-ui";

// Each page has an address. In an app, take the page from the address and pass it as `page`.
export default function PagerLinks() {
  return (
    <Pager
      total={1840}
      pageSize={10}
      defaultPage={17}
      hrefFor={(page) => (page === 1 ? "#articles" : `#articles?page=${page}`)}
    >
      <PagerJump />
    </Pager>
  );
}
