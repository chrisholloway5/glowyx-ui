import {
  LinkPreview,
  type LinkPreviewProps,
  LinkPreviewSkeleton,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "glowyx-ui";
import { useState } from "react";

const picture =
  'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="120" height="63"%3E%3Cpath fill="%238ea3e0" d="M0 0h120v63H0z"/%3E%3C/svg%3E';
/** An address that every browser asks for in vain, without a word in the console. */
const broken = "data:image/png;base64,AAAA";

const page = {
  href: "https://harbour.example/tides",
  title: "Tide tables for March",
  description:
    "High and low water at the north quay for every day of the month, with the times of the moon and what the wind usually does to them in spring.",
  site: "Harbour Office",
} satisfies LinkPreviewProps;
const long =
  "Tide tables for March, April and May with everything that somebody who sails alone in a small boat along this coast has to know beforehand about the harbours on the way";

/** Every kind of page that can come back, one below the other. */
const pages: Record<string, LinkPreviewProps> = {
  whole: { ...page, image: picture },
  "without a picture": page,
  "with a broken picture": { ...page, image: broken },
  "with a long title": { ...page, title: long, image: picture },
  "with a title alone": { href: page.href, title: page.title },
  "with nothing": { href: page.href },
};

export function Arriving() {
  const [status, setStatus] = useState<LinkPreviewProps["status"]>("loading");
  return (
    <div style={{ width: 300, fontFamily: "Arial, sans-serif" }}>
      <button type="button" onClick={() => setStatus("ready")}>
        Arrive
      </button>
      {(["sm", "md", "lg"] as const).map((size) =>
        Object.entries(pages).map(([name, one]) => (
          <LinkPreview key={name} data-testid={size} {...one} {...{ size, status }} />
        )),
      )}
      <LinkPreviewSkeleton data-testid="md" />
    </div>
  );
}

/** A card with a picture beside one whose picture is broken. */
export const Cards = () => (
  <div style={{ width: 300, fontFamily: "Arial, sans-serif" }}>
    <LinkPreview data-testid="whole" layout="card" {...page} image={picture} />
    <LinkPreviewSkeleton data-testid="waiting" layout="card" />
    <LinkPreview data-testid="broken" layout="card" {...page} image={broken} />
    <LinkPreview data-testid="without" layout="card" {...page} />
  </div>
);

export function Narrow() {
  return (
    <div style={{ width: 220, fontFamily: "Arial, sans-serif" }}>
      <LinkPreview data-testid="short" {...page} image={picture} />
      <LinkPreview
        data-testid="long"
        {...page}
        href="https://bank.example.account.check.with-many-words-in-front-of-it.evil.example/login"
        site="Bank"
        image={picture}
      />
      <LinkPreview
        data-testid="arabic"
        {...page}
        title="جداول المد والجزر لشهر مارس"
        description="ارتفاع المياه وانخفاضها عند الرصيف الشمالي"
      />
      <p>
        See <LinkPreview data-testid="inline" layout="inline" href={page.href} title={page.title} />{" "}
        before you go out.
      </p>
    </div>
  );
}

export function Removable() {
  const [shown, setShown] = useState(true);
  return (
    <div style={{ width: 400 }}>
      {(["row", "card"] as const).map((layout) =>
        shown ? (
          <LinkPreview
            key={layout}
            {...page}
            href={`#${layout}`}
            layout={layout}
            image={layout === "row" ? picture : undefined}
            onRemove={() => setShown(false)}
          />
        ) : null,
      )}
    </div>
  );
}

export const InATab = () => (
  <Tabs defaultValue="one">
    <TabsList>
      <TabsTrigger value="one">One</TabsTrigger>
      <TabsTrigger value="two">Two</TabsTrigger>
    </TabsList>
    <TabsContent value="one">Nothing here</TabsContent>
    <TabsContent value="two" keepMounted>
      <LinkPreview data-testid="whole" layout="card" {...page} image={picture} />
    </TabsContent>
  </Tabs>
);
