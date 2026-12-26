import { pages } from "@/content/site";
import { PageTop } from "./page-top";

export function Start() {
  return <PageTop title={pages.start.title} />;
}
