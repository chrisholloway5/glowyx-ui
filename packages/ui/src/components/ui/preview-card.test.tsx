import { PreviewCard as BasePreviewCard } from "@base-ui/react/preview-card";
import { render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { defaultClasses } from "../../../test/default-classes.js";
import { Dialog, DialogContent, DialogTitle } from "./dialog.js";
import {
  PreviewCard,
  PreviewCardContent,
  type PreviewCardProps,
  PreviewCardTrigger,
  type PreviewCardTriggerProps,
} from "./preview-card.js";

interface Member {
  name: string;
  email: string;
}

const ada: Member = { name: "Ada Lovelace", email: "ada@example.com" };
const grace: Member = { name: "Grace Hopper", email: "grace@example.com" };

// A wrapper that names our props types keeps the payload's type.
function MemberPreviewCard(props: PreviewCardProps<Member>) {
  return <PreviewCard {...props} />;
}

function MemberTrigger(props: PreviewCardTriggerProps<Member>) {
  return <PreviewCardTrigger {...props} />;
}

function Demo({ defaultOpen }: { defaultOpen?: boolean }) {
  return (
    <PreviewCard defaultOpen={defaultOpen}>
      <PreviewCardTrigger href="https://base-ui.com" delay={0} closeDelay={0}>
        Base UI
      </PreviewCardTrigger>
      <PreviewCardContent>Unstyled, accessible components.</PreviewCardContent>
    </PreviewCard>
  );
}

describe("PreviewCard", () => {
  it("is a link to its href", () => {
    render(<Demo />);
    expect(screen.getByRole("link", { name: "Base UI" })).toHaveAttribute(
      "href",
      "https://base-ui.com",
    );
  });

  it("shows the preview on hover and hides it when the pointer leaves", async () => {
    render(<Demo />);
    const link = screen.getByRole("link", { name: "Base UI" });
    await userEvent.hover(link);
    expect(await screen.findByText("Unstyled, accessible components.")).toHaveAttribute(
      "data-slot",
      "preview-card-content",
    );
    await userEvent.unhover(link);
    await waitFor(() => expect(screen.queryByText("Unstyled, accessible components.")).toBeNull());
  });

  it("Escape inside a Dialog closes the preview card but not the dialog", async () => {
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogTitle>Order</DialogTitle>
          <PreviewCard>
            <PreviewCardTrigger href="https://base-ui.com" delay={0}>
              Docs
            </PreviewCardTrigger>
            <PreviewCardContent>The docs preview</PreviewCardContent>
          </PreviewCard>
        </DialogContent>
      </Dialog>,
    );
    const link = await screen.findByRole("link", { name: "Docs" });
    link.focus();
    await screen.findByText("The docs preview");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByText("The docs preview")).toBeNull());
    expect(screen.getByRole("dialog", { name: "Order" })).toBeInTheDocument();
    expect(link).toHaveFocus();
  });

  it("portals into container and passes placement to the positioner", async () => {
    const host = document.createElement("div");
    document.body.append(host);
    render(
      <PreviewCard defaultOpen>
        <PreviewCardTrigger href="#a">Base UI</PreviewCardTrigger>
        <PreviewCardContent container={host} side="top">
          Card
        </PreviewCardContent>
      </PreviewCard>,
    );
    const card = await screen.findByText("Card");
    expect(host.contains(card)).toBe(true);
    expect(host.querySelector("[data-slot=preview-card-positioner]")).toHaveAttribute(
      "data-side",
      "top",
    );
    host.remove();
  });

  it("merges className last and forwards ref on PreviewCardContent", async () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <PreviewCard defaultOpen>
        <PreviewCardTrigger href="#a">Base UI</PreviewCardTrigger>
        <PreviewCardContent ref={ref} className="p-2 extra">
          Card
        </PreviewCardContent>
      </PreviewCard>,
    );
    const card = await screen.findByText("Card");
    expect(ref.current).toBe(card);
    expect(defaultClasses(card)).toEqual(expect.arrayContaining(["extra", "p-2", "w-80"]));
    expect(card).not.toHaveClass("p-4");
  });

  it("puts data-slot on every part", async () => {
    render(<Demo defaultOpen />);
    const card = await screen.findByText("Unstyled, accessible components.");
    expect(screen.getByRole("link", { name: "Base UI" })).toHaveAttribute(
      "data-slot",
      "preview-card-trigger",
    );
    expect(card).toHaveAttribute("data-slot", "preview-card-content");
    expect(card.closest("[data-slot=preview-card-positioner]")).not.toBeNull();
  });

  // The type checks run in npm run typecheck; Vitest itself does not check types.
  it("gives its children the payload of the trigger that opened it, with its type", async () => {
    render(
      <PreviewCard<Member>>
        {({ payload }) => (
          <>
            <PreviewCardTrigger href="#member" delay={0} payload={ada}>
              Ada
            </PreviewCardTrigger>
            <PreviewCardTrigger href="#member" delay={0} payload={grace}>
              Grace
            </PreviewCardTrigger>
            <PreviewCardContent>
              {/* @ts-expect-error a Member has no phone, so the payload has its type */}
              <p title={payload?.phone}>{payload?.name}</p>
            </PreviewCardContent>
          </>
        )}
      </PreviewCard>,
    );
    await userEvent.hover(screen.getByRole("link", { name: "Grace" }));
    expect(await screen.findByText("Grace Hopper")).toBeInTheDocument();
  });

  it("takes a Base UI handle, whose type its triggers and its children follow", async () => {
    const handle = BasePreviewCard.createHandle<Member>();
    render(
      <>
        <MemberTrigger handle={handle} href="#member" delay={0} payload={ada}>
          Ada
        </MemberTrigger>
        <PreviewCardTrigger handle={handle} href="#member" delay={0} payload={grace}>
          Grace
        </PreviewCardTrigger>
        {/* @ts-expect-error the handle is for a Member, and this payload lacks its email */}
        <PreviewCardTrigger handle={handle} payload={{ name: "Ada Lovelace" }} />
        <MemberPreviewCard handle={handle}>
          {({ payload }) => (
            <PreviewCardContent>
              <p>{payload?.email}</p>
            </PreviewCardContent>
          )}
        </MemberPreviewCard>
      </>,
    );
    await userEvent.hover(screen.getByRole("link", { name: "Ada" }));
    expect(await screen.findByText("ada@example.com")).toBeInTheDocument();
  });

  it("leaves the payload unknown when nothing names its type", () => {
    const props: PreviewCardProps = {
      // @ts-expect-error unknown until it is narrowed
      children: ({ payload }) => payload.name,
    };
    expect(props.children).toBeTypeOf("function");
  });

  it("renders nothing on the server while closed", () => {
    expect(renderToString(<Demo />)).not.toContain("Unstyled");
  });

  it("has no axe violations, closed and open", async () => {
    const { unmount } = render(<Demo />);
    await expectNoA11yViolations(document.body);
    unmount();
    render(<Demo defaultOpen />);
    await screen.findByText("Unstyled, accessible components.");
    await expectNoA11yViolations(document.body);
  });
});
