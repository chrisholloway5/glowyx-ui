import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type ReactNode, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  ReviewCard,
  ReviewCardBody,
  ReviewCardFacts,
  ReviewCardHeader,
  type ReviewCardOwnProps,
  ReviewCardPhotos,
  ReviewCardReply,
  ReviewCardVote,
  ReviewList,
} from "./review-card.js";

const card = (children?: ReactNode, props: Partial<ReviewCardOwnProps> = {}) => (
  <ReviewCard rating={4} author="Mara K." locale="en-US" {...props}>
    {children ?? <ReviewCardHeader />}
  </ReviewCard>
);
const helpful = () => screen.getByRole("button", { name: /^Helpful/ });
const count = () => document.querySelector("[data-slot=review-card-helpful-count]")?.textContent;
const text = () => document.querySelector("[data-slot=review-card-text]") as HTMLElement;
const photos = (length: number) =>
  Array.from({ length }, (_, i) => ({ src: `/${i}.jpg`, alt: i === 1 ? "The seam" : "" }));

function Fetched({ fetchIt }: { fetchIt: () => Promise<string> }) {
  const [translation, setTranslation] = useState<string>();
  return card(
    <ReviewCardBody
      translation={translation}
      onTranslate={async () => setTranslation(await fetchIt())}
    >
      Hält warm.
    </ReviewCardBody>,
  );
}

function Saved() {
  const [vote, setVote] = useState({ helpful: 1, voted: true });
  return card(
    <ReviewCardVote
      {...vote}
      onVotedChange={(voted) => setVote({ voted, helpful: voted ? 1 : 0 })}
    />,
  );
}

describe("ReviewCard", () => {
  it("is an article named by its title, or by its author without one", async () => {
    const ref = createRef<HTMLElement>();
    const { rerender, container } = render(
      <ReviewCard ref={ref} className="mine" rating={4} title="Warm and light" author="Mara K.">
        <ReviewCardHeader />
        <ReviewCardBody>Good.</ReviewCardBody>
      </ReviewCard>,
    );
    expect(screen.getByRole("article", { name: "Warm and light" })).toBe(ref.current);
    expect(ref.current).toHaveClass("mine");
    expect(screen.getByRole("heading", { level: 3, name: "Warm and light" })).toBeVisible();
    await expectNoA11yViolations(container);
    rerender(card());
    expect(screen.getByRole("article", { name: "Review by Mara K." })).toBeVisible();
    expect(screen.queryByRole("heading")).toBeNull();
    rerender(card(undefined, { author: " " }));
    expect(screen.getByRole("article", { name: "Review by Anonymous" })).toHaveTextContent(
      "Anonymous",
    );
  });

  it("reads its stars, and says who bought it", () => {
    const { rerender } = render(card(undefined, { verified: true }));
    expect(screen.getByRole("img", { name: "Rated 4 out of 5" })).toBeVisible();
    expect(screen.getByText("Verified purchase")).toBeVisible();
    rerender(card(undefined, { rating: 4.5, verified: <a href="#why">Bought here</a> }));
    expect(screen.getByRole("img", { name: "Rated 4.5 out of 5" })).toBeVisible();
    expect(screen.getByRole("link", { name: "Bought here" })).toBeVisible();
    expect(screen.queryByText("Verified purchase")).toBeNull();
  });

  it("writes a day without a time as that day", () => {
    render(card(undefined, { date: "2026-11-03" }));
    expect(screen.getByText("Nov 3, 2026").closest("time")).toHaveAttribute(
      "datetime",
      "2026-11-03",
    );
  });

  it("gives the review's language to its words, and not to the buttons", () => {
    render(
      card(
        <>
          <ReviewCardHeader />
          <ReviewCardBody translation="It keeps warm.">Hält warm.</ReviewCardBody>
        </>,
        { lang: "de", title: "Sehr warm" },
      ),
    );
    expect(screen.getByRole("heading")).toHaveAttribute("lang", "de");
    expect(text()).toHaveAttribute("lang", "de");
    expect(screen.getByRole("article")).not.toHaveAttribute("lang");
    expect(screen.getByRole("button", { name: /^Translate/ }).closest("[lang=de]")).toBeNull();
  });
});

describe("ReviewCardBody", () => {
  it("keeps typed line breaks, one empty line of many, and shows markup as text", () => {
    render(card(<ReviewCardBody>{"\nOne\r\nTwo\n \n\n\n<b>Three</b> \n"}</ReviewCardBody>));
    expect(text().textContent).toBe("One\nTwo\n\n<b>Three</b>");
    expect(text()).toHaveClass("whitespace-pre-line");
    expect(text().querySelector("b")).toBeNull();
  });

  it("draws nothing without words", () => {
    const { rerender } = render(card(<ReviewCardBody>{""}</ReviewCardBody>));
    expect(text()).toBeNull();
    rerender(card(<ReviewCardBody>{" \n "}</ReviewCardBody>));
    expect(text()).toBeNull();
    rerender(card(<ReviewCardBody>{false}</ReviewCardBody>));
    expect(text()).toBeNull();
  });

  it("offers no translation when it was given an empty one", () => {
    render(card(<ReviewCardBody translation="">Warm.</ReviewCardBody>));
    expect(screen.queryByRole("button", { name: /^Translate/ })).toBeNull();
  });

  it("goes to the translation and back", async () => {
    const user = userEvent.setup();
    render(
      card(<ReviewCardBody translation="It keeps warm.">Hält warm.</ReviewCardBody>, {
        lang: "de",
      }),
    );
    await user.click(screen.getByRole("button", { name: "Translate Review by Mara K." }));
    expect(text()).toHaveTextContent("It keeps warm.");
    expect(text()).not.toHaveAttribute("lang");
    await user.click(screen.getByRole("button", { name: /^Show original/ }));
    expect(text()).toHaveTextContent("Hält warm.");
  });

  it("fetches a translation, and says so when that fails", async () => {
    const user = userEvent.setup();
    const fetchIt = vi.fn(async () => "It keeps warm.").mockRejectedValueOnce(new Error("offline"));
    render(<Fetched fetchIt={fetchIt} />);
    await user.click(screen.getByRole("button", { name: /^Translate/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent("That didn't work. Try again.");
    expect(text()).toHaveTextContent("Hält warm.");
    await user.click(screen.getByRole("button", { name: /^Translate/ }));
    await waitFor(() => expect(text()).toHaveTextContent("It keeps warm."));
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("ReviewCardPhotos", () => {
  it("names each photo, and says how many more there are on the last", async () => {
    const user = userEvent.setup();
    const onPhotoClick = vi.fn();
    render(card(<ReviewCardPhotos photos={photos(7)} onPhotoClick={onPhotoClick} />));
    const buttons = within(screen.getByRole("list")).getAllByRole("button");
    expect(buttons).toHaveLength(4);
    expect(buttons[1]).toHaveAccessibleName("Photo 2 of 7 by Mara K.: The seam");
    expect(buttons[3]).toHaveAccessibleName("Photo 4 of 7 by Mara K., and 3 more");
    expect(buttons[3]).toHaveTextContent("+3");
    // Or a page from right to left writes "3+".
    expect(screen.getByText("+3")).toHaveAttribute("dir", "auto");
    await user.click(buttons[3] as HTMLElement);
    expect(onPhotoClick.mock.calls[0]?.[0]).toBe(3);
  });

  it("shows a single one more, and all of them when they can't be opened", () => {
    const { rerender } = render(
      card(<ReviewCardPhotos photos={photos(5)} onPhotoClick={() => {}} />),
    );
    expect(screen.getAllByRole("button")).toHaveLength(5);
    rerender(card(<ReviewCardPhotos photos={photos(7)} />));
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getAllByRole("img", { name: /^Photo/ })).toHaveLength(7);
    fireEvent.error(screen.getByRole("img", { name: /The seam/ }));
    expect(screen.getByRole("img", { name: /The seam/ })).not.toHaveAttribute("src");
    rerender(card(<ReviewCardPhotos photos={[]} />));
    expect(screen.queryByRole("list")).toBeNull();
  });
});

describe("ReviewCardVote", () => {
  it("moves the number by one, and a second press takes the vote back", async () => {
    const user = userEvent.setup();
    const onVotedChange = vi.fn();
    render(card(<ReviewCardVote helpful={12} onVotedChange={onVotedChange} />));
    expect(helpful()).toHaveAccessibleName(
      "Helpful, 12 people found this helpful, Review by Mara K.",
    );
    await user.click(helpful());
    expect(helpful()).toHaveAttribute("aria-pressed", "true");
    expect(count()).toBe("13");
    await user.click(helpful());
    expect(count()).toBe("12");
    expect(onVotedChange.mock.calls).toEqual([[true], [false]]);
  });

  it("doesn't count a vote twice that the owner has saved", async () => {
    const user = userEvent.setup();
    render(<Saved />);
    expect(count()).toBe("1");
    expect(helpful()).toHaveAccessibleName(/^Helpful, 1 person found/);
    await user.click(helpful());
    await waitFor(() => expect(count()).toBeUndefined());
    await user.click(helpful());
    await waitFor(() => expect(count()).toBe("1"));
  });

  it("goes back and says so when the vote didn't arrive", async () => {
    const user = userEvent.setup();
    let refuse = (_: Error) => {};
    const sending = () =>
      new Promise((_, reject) => {
        refuse = reject;
      });
    render(card(<ReviewCardVote helpful={3} onVotedChange={sending} />));
    await user.click(helpful());
    expect(count()).toBe("4");
    await act(async () => refuse(new Error("offline")));
    expect(count()).toBe("3");
    expect(screen.getByRole("alert")).toHaveTextContent("That didn't work.");
  });
});

describe("ReviewList", () => {
  it("is a named list that hands its look to the cards", async () => {
    const user = userEvent.setup();
    const onLoadMore = vi.fn(async () => {});
    const { container } = render(
      <ReviewList
        label="What people say"
        variant="card"
        controls={<button type="button">Newest</button>}
        labels={{ review: (author) => `Meinung von ${author}` }}
        onLoadMore={onLoadMore}
        hasMore
        loaded={2}
        total={9}
      >
        <ReviewCard key="a" rating={5} author="Ida">
          <ReviewCardHeader />
          <ReviewCardFacts facts={[{ label: "Size bought", value: "M" }]} />
          <ReviewCardReply author="Oak and Loom" date="2026-11-04">
            Thank you.
          </ReviewCardReply>
        </ReviewCard>
        <ReviewCard key="b" rating={2} author="Tom" variant="plain">
          <ReviewCardHeader />
        </ReviewCard>
      </ReviewList>,
    );
    const list = screen.getByRole("list", { name: "What people say" });
    expect(within(list).getAllByRole("article")).toHaveLength(2);
    expect(screen.getByRole("article", { name: "Meinung von Ida" })).toHaveAttribute(
      "data-variant",
      "card",
    );
    expect(screen.getByRole("article", { name: "Meinung von Tom" })).toHaveAttribute(
      "data-variant",
      "plain",
    );
    expect(screen.getByRole("group", { name: "Reply from Oak and Loom" })).toHaveTextContent(
      "Thank you.",
    );
    expect(screen.getByRole("term")).toHaveTextContent("Size bought");
    expect(screen.getByText("2 of 9")).toBeVisible();
    await expectNoA11yViolations(container);
    await user.click(screen.getByRole("button", { name: "Load more" }));
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });

  it("says that there is none", () => {
    render(<ReviewList emptyLabel="Be the first to write one." />);
    expect(screen.getByText("Be the first to write one.")).toBeVisible();
    expect(screen.queryByRole("list")).toBeNull();
  });
});
