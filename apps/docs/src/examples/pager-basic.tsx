"use client";

import { Pager } from "glowyx-ui";
import { useState } from "react";

export default function PagerBasic() {
  const [page, setPage] = useState(4);
  return <Pager total={236} page={page} onPageChange={setPage} />;
}
