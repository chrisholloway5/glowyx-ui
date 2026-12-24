"use client";

import { Card, CardContent, CardFooter, CardHeader, CardTitle, Pager, PagerRange } from "glowyx-ui";
import { useState } from "react";

const birds = ["Avocet", "Bittern", "Curlew", "Dunlin", "Eider", "Fulmar", "Gannet", "Heron"];

export default function PagerPhone() {
  const [page, setPage] = useState(2);
  return (
    <Card className="w-full max-w-xs">
      <CardHeader>
        <CardTitle>Birds seen</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="h-14 text-sm leading-7">
          {birds.slice((page - 1) * 2, page * 2).map((bird) => (
            <li key={bird}>{bird}</li>
          ))}
        </ul>
      </CardContent>
      <CardFooter>
        {/* There is no room for numbers in this card, so they become "2 of 4". */}
        <Pager
          label="Pages of birds"
          total={birds.length}
          pageSize={2}
          page={page}
          onPageChange={setPage}
        >
          <PagerRange />
        </Pager>
      </CardFooter>
    </Card>
  );
}
