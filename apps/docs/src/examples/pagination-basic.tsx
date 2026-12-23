"use client";

import {
  Pagination,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationList,
  PaginationNext,
  PaginationPrevious,
  paginationRange,
} from "glowyx-ui";
import { useState } from "react";

const pageCount = 10;

export default function PaginationBasic() {
  const [page, setPage] = useState(5);
  const range = paginationRange({ page, pageCount });
  return (
    <Pagination>
      <PaginationList>
        <PaginationItem>
          <PaginationPrevious
            render={
              <button type="button" disabled={page === 1} onClick={() => setPage(page - 1)} />
            }
          />
        </PaginationItem>
        {range.map((item, index) =>
          item === "ellipsis" ? (
            <PaginationItem key={`gap-after-${range[index - 1]}`}>
              <PaginationEllipsis />
            </PaginationItem>
          ) : (
            <PaginationItem key={item}>
              <PaginationLink
                current={item === page}
                render={<button type="button" onClick={() => setPage(item)} />}
              >
                {item}
              </PaginationLink>
            </PaginationItem>
          ),
        )}
        <PaginationItem>
          <PaginationNext
            render={
              <button
                type="button"
                disabled={page === pageCount}
                onClick={() => setPage(page + 1)}
              />
            }
          />
        </PaginationItem>
      </PaginationList>
    </Pagination>
  );
}
