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
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/pagination.ts";

export default function PaginationVariant({ page, pages }: CombinationOf<typeof item>) {
  const current = { first: 1, middle: Math.ceil(pages / 2), last: pages }[page];
  const range = paginationRange({ page: current, pageCount: pages });
  return (
    // Each a landmark, so each has a name of its own.
    <Pagination label={`The ${page} of ${pages} pages`}>
      <PaginationList>
        <PaginationItem>
          <PaginationPrevious href="#previous" disabled={page === "first"} />
        </PaginationItem>
        {range.map((shown, index) => (
          <PaginationItem key={shown === "ellipsis" ? `gap-after-${range[index - 1]}` : shown}>
            {shown === "ellipsis" ? (
              <PaginationEllipsis />
            ) : (
              <PaginationLink href={`#page-${shown}`} current={shown === current}>
                {shown}
              </PaginationLink>
            )}
          </PaginationItem>
        ))}
        <PaginationItem>
          <PaginationNext href="#next" disabled={page === "last"} />
        </PaginationItem>
      </PaginationList>
    </Pagination>
  );
}
