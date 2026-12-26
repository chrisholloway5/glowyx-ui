import { FEED } from "../../../apps/docs/src/content/changelog.ts";
import { atomFeed } from "../../../apps/docs/src/content/changelog-text.ts";
import type { AssetWriter } from "../pages/types.ts";

/** The feed of new versions. Each page of the changelog names it in its head, and so does the front page. */
export const changelogFeed: AssetWriter = async (_, only) =>
  new Map(only ? [] : [[FEED.slice(1), atomFeed()]]);
