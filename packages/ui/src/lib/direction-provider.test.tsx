import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { expect, it } from "vitest";
import {
  DirectionProvider,
  type DirectionProviderProps,
  Tabs,
  TabsList,
  TabsTrigger,
} from "../index.js";

// `dir` alone doesn't reach the arrow keys: Base UI asks the provider for the direction.
it("tells the components which way the page reads", async () => {
  const rightToLeft: DirectionProviderProps = { direction: "rtl" };
  render(
    <DirectionProvider {...rightToLeft}>
      <Tabs defaultValue="profile">
        <TabsList aria-label="Settings">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="billing">Billing</TabsTrigger>
          <TabsTrigger value="team">Team</TabsTrigger>
        </TabsList>
      </Tabs>
    </DirectionProvider>,
  );
  await userEvent.tab();
  await userEvent.keyboard("{ArrowLeft}");
  expect(screen.getByRole("tab", { name: "Billing" })).toHaveFocus();
});
