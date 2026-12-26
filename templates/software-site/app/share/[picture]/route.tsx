import { ImageResponse } from "next/og";
import { allPages, site } from "@/content/site";
import { pictureOf } from "@/lib/metadata";

export const dynamic = "force-static";
export const dynamicParams = false;

export const generateStaticParams = () => allPages().map((page) => ({ picture: pictureOf(page) }));

/** The picture that other sites and messengers show beside a link to a page: its title on the site's colour. */
export async function GET(_: Request, { params }: { params: Promise<{ picture: string }> }) {
  const { picture } = await params;
  const page = allPages().find((each) => pictureOf(each) === picture);
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        width: "100%",
        height: "100%",
        padding: 80,
        background: site.colour,
        color: "white",
      }}
    >
      <div style={{ display: "flex", fontSize: 40 }}>{site.name}</div>
      <div style={{ display: "flex", fontSize: 84, lineHeight: 1.1, letterSpacing: -2 }}>
        {page?.title}
      </div>
    </div>,
    { width: 1200, height: 630 },
  );
}
