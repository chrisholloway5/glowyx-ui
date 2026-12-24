import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import { plainCss } from "../../../../scripts/theme/effects/sheet.ts";
import { sheets } from "../../../../scripts/theme/effects/sheets.ts";

const styles = readFileSync(join(import.meta.dirname, "../../dist/styles.css"), "utf8");
const plain = Object.values(sheets).map((make) => plainCss(make()));

export interface StyledOptions {
  /** Classes of the html element. */
  root?: string;
  dir?: "ltr" | "rtl";
  /** The page's own CSS. */
  host?: string;
}

/**
 * This HTML on the page of an app without Tailwind that has styles.css and every file of ready styles.
 * Nothing moves there, so that a style can be read at once.
 */
export async function openStyled(
  page: Page,
  body: string,
  { root = "", dir = "ltr", host = "" }: StyledOptions = {},
): Promise<void> {
  const css = [styles, ...plain, "*,*::before,*::after{transition:none!important}", host];
  await page.setContent(
    `<!doctype html><html class="${root}" dir="${dir}"><head>${css
      .map((each) => `<style>${each}</style>`)
      .join("")}</head><body>${body}</body></html>`,
  );
}
