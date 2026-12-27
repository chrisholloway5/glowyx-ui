import { SiteHeaderFullscreen } from "@/components/site-header-fullscreen/site-header-fullscreen";
import { menu, pages } from "@/content/site";
import { Picture } from "./picture";

/** The name and the word Menu. What it opens is as large as the window. */
export function SiteHeader() {
  return (
    <SiteHeaderFullscreen
      home={pages.home.href}
      links={menu().map(({ title, href, note, picture }) => ({
        label: title,
        href,
        note,
        picture: <Picture file={picture} alt="" sizes="40vw" />,
      }))}
      className="bg-background after:hidden"
    />
  );
}
