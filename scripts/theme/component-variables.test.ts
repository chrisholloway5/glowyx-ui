import { cn } from "cn";
import { describe, expect, it } from "vitest";
import { loadLibrary } from "../items/library.ts";
import { plainCss, readsIn } from "./reads.ts";
import { componentGroups, loadGroups } from "./tokens.ts";

const library = await loadLibrary();
/**
 * Code without comments, where an example may stand. A field has a shadow for the colour of a
 * caller's `shadow-red-500`, unseen without one, which the list doesn't say.
 */
const code = library.sources
  .filter((path) => /\.tsx?$/.test(path))
  .map((path) => library.read(path).replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, ""))
  .map((text) => text.replaceAll("0_1px_2px_0_var(--tw-shadow-color,#0000),", ""));

/** What each variable has behind its comma, wherever it is read. */
const fallbacks = new Map<string, Set<string>>();
for (const { name, fallback } of code.flatMap(readsIn)) {
  if (fallback === undefined) continue;
  fallbacks.set(name, (fallbacks.get(name) ?? new Set()).add(fallback));
}

const shapes = loadGroups().filter(({ id }) => id === "layout" || id === "chart-shapes");
const listed = [...shapes, ...componentGroups(library.items)].flatMap(({ tokens }) => tokens);

const shadow = (role: string) =>
  `var(--glowyx-shadow-${role}, var(--popup-shadow, 0 12px 32px oklch(0.18 0.02 265 / 0.2)))`;
/**
 * Where a variable has another default in some places than the one in the list: at a small and a large
 * size, on a phone, under the pointer, or because the app's --popup-shadow comes first.
 */
const elsewhere: Record<string, readonly string[]> = {
  "glowyx-activity-feed-pad": ["0.625rem"],
  "glowyx-address-display-card-pad": ["0.75rem"],
  "glowyx-adjacency-matrix-height": ["18rem", "40rem"],
  "glowyx-agent-question-pad": ["0.75rem"],
  "glowyx-agent-screen-radius": ["var(--radius)"],
  "glowyx-agent-screen-thumb-width": ["12rem", "20rem"],
  "glowyx-alert-dialog-width": ["22rem"],
  "glowyx-alert-gap": ["0.625rem"],
  "glowyx-alert-pad": ["0.75rem"],
  "glowyx-angle-slider-size": ["4rem", "10rem"],
  "glowyx-animated-underline-line": ["max(1px, .035em)", "max(2px, .065em)", "max(4px, .12em)"],
  "glowyx-app-store-button-height": ["2.25rem", "3.25rem"],
  "glowyx-attachment-radius": ["calc(var(--radius) * 0.875)"],
  "glowyx-attachment-tile-size": ["3rem", "5rem"],
  "glowyx-audio-player-picture-radius": ["var(--radius)"],
  "glowyx-audio-recorder-height": ["6rem", "9rem"],
  "glowyx-audio-recorder-pad": ["1rem", "1.5rem"],
  "glowyx-audio-recorder-radius": ["calc(var(--radius) * 1.25)"],
  "glowyx-avatar-overlap": ["0.25rem", "0.375rem", "0.75rem", "1.25rem"],
  "glowyx-bar-chart-bar-height": ["1.5rem"],
  "glowyx-bar-list-height": ["1.75rem", "2.75rem"],
  "glowyx-blockquote-fill": ["var(--glow-1, var(--primary))"],
  "glowyx-breadcrumbs-gap": ["0.25rem"],
  "glowyx-breadcrumbs-text": ["0.75rem"],
  "glowyx-browser-frame-bar-height": ["2rem", "3rem"],
  "glowyx-button-danger-fill": ["var(--destructive-hover, var(--destructive))"],
  "glowyx-button-gap": [
    "var(--glowyx-control-gap-xs, 0.25rem)",
    "var(--glowyx-control-gap-sm, 0.375rem)",
    "var(--glowyx-control-gap-lg, 0.5rem)",
  ],
  "glowyx-button-icon": ["var(--glowyx-icon-sm, 0.875rem)"],
  "glowyx-calendar-day-size": ["2rem", "2.75rem"],
  "glowyx-callout-pad": ["0.75rem", "1.25rem"],
  "glowyx-cart-line-pad": ["0.75rem"],
  "glowyx-cart-line-picture-size": ["56px", "88px"],
  "glowyx-chart-frame-height": ["10rem", "24rem"],
  "glowyx-chart-grid-line": ["revert-layer"],
  "glowyx-chart-line-width": ["revert-layer"],
  "glowyx-chart-panel-gap": ["0.75rem", "1.25rem"],
  "glowyx-chart-panel-pad": ["1rem", "1.5rem"],
  "glowyx-chart-tooltip-width": ["16rem"],
  "glowyx-checkbox-list-pad": ["0.25rem", "0.5rem"],
  "glowyx-checkbox-tree-indent": ["1rem"],
  "glowyx-choice-card-pad": ["0.75rem", "1.25rem"],
  "glowyx-choice-chips-gap": ["0.375rem"],
  "glowyx-choice-chips-radius": [
    "0.875rem",
    "1.25rem",
    "min(calc(var(--radius) / 2), 0.375rem)",
    "min(calc(var(--radius) / 2), 0.5rem)",
    "min(calc(var(--radius) / 2), 0.625rem)",
  ],
  "glowyx-circular-progress-size": ["1.5rem", "4rem", "6rem"],
  "glowyx-cohort-chart-height": ["1.75rem", "3rem"],
  "glowyx-color-swatch-picker-gap": ["0.5rem", "0.75rem"],
  "glowyx-color-swatch-picker-radius": ["calc(var(--radius) * 0.875)"],
  "glowyx-combobox-list-height": ["22.25rem"],
  "glowyx-command-palette-width": ["32rem", "48rem"],
  "glowyx-comment-radius": ["1rem"],
  "glowyx-contact-details-gap": ["1rem"],
  "glowyx-control-md": ["2.25rem"],
  "glowyx-countdown-width": ["3.25rem", "7.5rem", "4rem", "5.5rem", "8rem"],
  "glowyx-date-presets-height": ["1.75rem"],
  "glowyx-date-strip-height": ["3.25rem", "4.5rem"],
  "glowyx-date-tile-width": ["2.75rem", "5rem"],
  "glowyx-delivery-tracker-mark-size": ["1.5rem"],
  "glowyx-description-list-gap": ["0.5rem", "1rem"],
  "glowyx-dialog-shadow": [shadow("dialog")],
  "glowyx-donut-chart-width": ["8rem", "16rem"],
  "glowyx-drop-cap-lines": ["2", "4", "5"],
  "glowyx-empty-state-pad": ["1rem", "2rem"],
  "glowyx-error-summary-pad": ["0.75rem"],
  "glowyx-exam-navigator-size": ["2rem"],
  "glowyx-expanding-card-width": ["48rem"],
  "glowyx-feed-gap": ["2.5rem"],
  "glowyx-feedback-prompt-pad": ["1rem"],
  "glowyx-fields-line-area": ["var(--glowyx-fields-line-hover, var(--input))"],
  "glowyx-fields-pad": ["var(--glowyx-pad-field-sm, 0.625rem)", "var(--glowyx-pad-field-lg, 1rem)"],
  "glowyx-file-item-height": ["2.5rem", "3.5rem"],
  "glowyx-file-item-radius": ["calc(var(--radius) * 0.875)"],
  "glowyx-file-item-tile-width": ["8rem", "12rem"],
  "glowyx-file-type-icon-size": ["1.25rem", "3rem"],
  "glowyx-file-upload-gap": ["0.75rem"],
  "glowyx-file-upload-pad": ["1rem", "2.5rem", "0.5rem", "0.75rem"],
  "glowyx-filter-bar-gap": ["0.375rem"],
  "glowyx-filter-bar-radius": [
    "var(--glowyx-button-radius, var(--glowyx-radius-control, calc(var(--radius) * 4)))",
  ],
  "glowyx-floating-card-width": ["18rem"],
  "glowyx-floating-reactions-size": ["1.25rem", "2.5rem"],
  "glowyx-font-pairing-picker-pad": ["1rem"],
  "glowyx-font-specimen-cell-size": ["3.5rem"],
  "glowyx-font-specimen-gap": ["3.5rem"],
  "glowyx-free-shipping-meter-height": ["0.25rem"],
  "glowyx-funnel-chart-bar-height": ["6rem", "18rem"],
  "glowyx-funnel-chart-gap": ["1.5rem", "0.25rem"],
  "glowyx-funnel-chart-step-height": ["2rem", "4rem"],
  "glowyx-generated-image-width": ["10rem", "32rem"],
  "glowyx-gift-options-pad": ["0.75rem"],
  "glowyx-goods-shelf-board": [
    "color-mix(in oklab, var(--foreground) 18%, var(--glowyx-section-ground, var(--background)))",
  ],
  "glowyx-goods-shelf-height": ["8rem", "16rem"],
  "glowyx-heading-group-eyebrow-gap": ["0.25rem", "0.75rem"],
  "glowyx-heading-group-gap": ["0.5rem", "1rem"],
  "glowyx-help-panel-width": ["20rem"],
  "glowyx-hover-highlight-fill": ["var(--primary, oklch(0.5 0.2 265))"],
  "glowyx-icon-button-radius": [
    "calc(var(--radius) * 0.375)",
    "calc(var(--radius) * 0.5)",
    "calc(var(--radius) * 0.75)",
  ],
  "glowyx-icon-text-gap": ["0.2em", "0.35em", "0.25em"],
  "glowyx-icon-text-icon-size": ["1.5em"],
  "glowyx-icon-tile-radius": [
    "calc(var(--radius) * 0.5)",
    "calc(var(--radius) * 0.75)",
    "var(--radius)",
  ],
  "glowyx-icon-tile-size": ["2rem", "3rem", "4rem"],
  "glowyx-illustration-width": ["6rem", "15rem"],
  "glowyx-input-text": [
    "var(--glowyx-control-text-sm, 0.8125rem)",
    "var(--glowyx-control-text-lg, 1rem)",
  ],
  "glowyx-interval-timer-pad": ["1.5rem"],
  "glowyx-invoice-gap": ["1.75rem"],
  "glowyx-invoice-pad": ["1rem", "1.25rem"],
  "glowyx-item-list-height": ["2.75rem", "4.5rem"],
  "glowyx-item-list-picture-size": ["1.75rem", "3rem"],
  "glowyx-item-list-radius": ["var(--radius)", "calc(var(--radius) * 0.875)"],
  "glowyx-journey-map-mood-height": ["4rem", "8rem"],
  "glowyx-json-viewer-indent": ["0.875rem"],
  "glowyx-kanban-card-pad": ["0.5rem", "1rem"],
  "glowyx-key-value-editor-gap": ["0.75rem"],
  "glowyx-like-button-fill": [
    "color-mix(in oklab, var(--glow-3, oklch(0.87 0.16 95)) calc(64% + var(--glow-dark, 0) * 36%), var(--foreground))",
    "var(--glow-3, oklch(0.87 0.16 95))",
    "var(--primary)",
  ],
  "glowyx-line-strong": ["0.125rem"],
  "glowyx-linear-gauge-track-size": ["0.25rem", "0.75rem"],
  "glowyx-liquid-gauge-size": ["6rem", "14rem"],
  "glowyx-list-gap": ["0.125em", "1em"],
  "glowyx-list-mark-gap": ["0.25em"],
  "glowyx-loading-overlay-radius": ["calc(var(--radius) * 1.25)"],
  "glowyx-locked-content-radius": ["var(--glowyx-radius-popup, var(--radius))"],
  "glowyx-locked-content-width": ["18rem"],
  "glowyx-media-picker-picture-size": ["2rem", "3rem"],
  "glowyx-media-player-radius": ["var(--glowyx-radius-card, calc(var(--radius) * 1.25))"],
  "glowyx-menu-item-radius": ["var(--glowyx-radius-item, @item)"],
  "glowyx-menubar-height": ["2.25rem"],
  "glowyx-meter-height": ["0.25rem", "0.75rem"],
  "glowyx-model-settings-gap": ["1rem"],
  "glowyx-month-picker-month-height": ["2rem", "2.75rem"],
  "glowyx-month-picker-width": ["14rem", "19rem"],
  "glowyx-nav-list-height": ["2rem", "2.5rem", "0px"],
  "glowyx-nav-list-pad": ["0.625rem", "0.875rem"],
  "glowyx-number-pad-gap": ["0.5rem"],
  "glowyx-number-pad-height": ["3rem", "4.5rem"],
  "glowyx-number-pad-width": ["14rem", "22rem"],
  "glowyx-nutrition-table-tile-gap": ["0.375rem"],
  "glowyx-nutrition-table-tile-radius": ["calc(var(--radius) * 0.875)"],
  "glowyx-order-card-pad": ["0.75rem"],
  "glowyx-order-summary-gap": ["0.5rem"],
  "glowyx-org-chart-card": ["11rem", "16rem"],
  "glowyx-otp-field-radius": ["calc(var(--radius) * 0.875)"],
  "glowyx-otp-field-size": ["2.25rem", "3rem"],
  "glowyx-outline-text-line": ["max(1px, 0.012em)", "max(1px, 0.04em)"],
  "glowyx-pad-page": ["1rem", "2rem"],
  "glowyx-pagination-size": ["var(--glowyx-control-md, 2.25rem)"],
  "glowyx-parameter-list-gap": ["0.5rem"],
  "glowyx-payment-card-width": [
    "12.5rem",
    "23.75rem",
    "7.885rem * 1.5858",
    "11.83rem * 1.5858",
    "14.98rem * 1.5858",
  ],
  "glowyx-payment-mark-radius": ["calc(var(--radius) * 0.1875)", "calc(var(--radius) * 0.375)"],
  "glowyx-permission-prompt-pad": ["1rem"],
  "glowyx-photo-collage-gap": ["0.5rem"],
  "glowyx-poll-height": ["2rem"],
  "glowyx-popover-shadow": [shadow("popup")],
  "glowyx-preview-list-pad": ["1.5rem"],
  "glowyx-previous-next-pad": ["0.75rem", "0.625rem"],
  "glowyx-price-tiers-gap": ["0.75rem"],
  "glowyx-process-steps-mark-size": ["1.25rem"],
  "glowyx-product-card-pad": ["0.75rem", "1.25rem"],
  "glowyx-product-card-picture-size": ["5rem", "9rem"],
  "glowyx-product-card-radius": ["var(--radius) * 1.25"],
  "glowyx-product-grid-gap-x": ["0.75rem"],
  "glowyx-product-grid-gap-y": ["1rem", "0.75rem", "1.5rem"],
  "glowyx-progress-ring-width": ["3rem", "12rem"],
  "glowyx-progress-sections-height": ["0.25rem", "0.375rem", "1rem"],
  "glowyx-prompt-input-radius": ["var(--radius)", "calc(var(--radius) * 1.5)"],
  "glowyx-prompt-queue-radius": ["var(--radius)"],
  "glowyx-prompt-suggestions-gap": ["0.75rem"],
  "glowyx-prompt-suggestions-radius": [
    "min(calc(var(--radius) * 4), 1rem)",
    "min(calc(var(--radius) * 4), 1.375rem)",
    "var(--radius)",
    "calc(var(--radius) * 1.25)",
  ],
  "glowyx-pull-quote-line": ["4px"],
  "glowyx-question-flow-gap": ["2rem"],
  "glowyx-question-list-gap": ["1.75rem"],
  "glowyx-question-matrix-height": ["2.5rem"],
  "glowyx-radar-chart-width": ["--theme(--container-xs)", "32rem"],
  "glowyx-radius-field": ["var(--radius)"],
  "glowyx-radius-item": ["@item"],
  "glowyx-radius-popup": [
    "calc(var(--radius) * 0.75) + var(--glowyx-pad-popup, 0.25rem)",
    "calc(var(--radius) * 1.25)",
  ],
  "glowyx-ranking-list-height": ["2.5rem", "3.5rem"],
  "glowyx-rating-summary-height": ["0.375rem", "0.625rem"],
  "glowyx-reactions-height": ["1.5rem"],
  "glowyx-record-panel-width": ["20rem", "34rem"],
  "glowyx-repeater-gap": ["0.75rem", "1.25rem"],
  "glowyx-repeater-pad": ["0.75rem", "1.25rem"],
  "glowyx-result-mark-size": ["3rem", "7rem"],
  "glowyx-review-card-gap": ["1.5rem"],
  "glowyx-review-card-pad": ["1rem"],
  "glowyx-review-card-photo-size": ["3.5rem"],
  "glowyx-save-bar-radius": ["calc(var(--radius) * 2)"],
  "glowyx-scroll-area-bar-size": ["0.5rem"],
  "glowyx-scroll-progress-height": ["0.25rem"],
  "glowyx-scroll-row-button-size": ["2rem"],
  "glowyx-search-highlight-fill": ["var(--warning)"],
  "glowyx-segmented-control-radius": [
    "calc(var(--radius) * 1.25)",
    "calc(var(--radius) * 0.875)",
    "var(--radius)",
  ],
  "glowyx-setup-checklist-list-width": ["20rem"],
  "glowyx-setup-checklist-pad": ["1rem"],
  "glowyx-share-bar-height": ["0.375rem", "2rem"],
  "glowyx-share-bar-radius": ["calc(var(--radius) * 0.875)"],
  "glowyx-signature-pad-height": ["8.75rem", "15rem"],
  "glowyx-slider-thumb": ["1rem", "1.5rem"],
  "glowyx-slider-track": ["0.25rem", "0.5rem"],
  "glowyx-small-multiples-height": ["4rem", "9rem"],
  "glowyx-sortable-list-gap": ["0.375rem", "0.75rem"],
  "glowyx-sortable-list-height": ["2rem", "3.25rem"],
  "glowyx-sparkline-height": ["1.25rem", "3rem"],
  "glowyx-sparkline-width": ["4rem", "10rem"],
  "glowyx-speed-dial-size": ["3.5rem"],
  "glowyx-stat-pad": ["1rem", "1.5rem"],
  "glowyx-stat-value-text": ["1.25rem", "2.25rem"],
  "glowyx-status-button-height": ["2rem", "2.75rem"],
  "glowyx-stepper-mark-size": ["1.5rem", "2.5rem"],
  "glowyx-stock-status-dot-size": ["0.375rem"],
  "glowyx-support-table-column": ["4.5rem"],
  "glowyx-support-table-name": ["7rem"],
  "glowyx-table-cell-x": [
    "min(var(--glowyx-pad-cell, 0.75rem), 0.5rem)",
    "max(var(--glowyx-pad-cell, 0.75rem), 1rem)",
  ],
  "glowyx-table-cell-y": [
    "min(var(--glowyx-pad-cell-y, 0.625rem), 0.375rem)",
    "max(var(--glowyx-pad-cell-y, 0.625rem), 1rem)",
  ],
  "glowyx-tabs-height": [
    "var(--glowyx-control-xs, 1.5rem)",
    "calc(var(--glowyx-control-lg, 2.75rem) - 0.5rem)",
    "var(--glowyx-control-md, 2.5rem)",
    "var(--glowyx-control-lg, 2.75rem)",
  ],
  "glowyx-tabs-line": ["var(--glowyx-line-strong, 0.125rem)"],
  "glowyx-tabs-radius": ["calc(var(--radius) * 1.25)", "calc(var(--radius) * 0.875)"],
  "glowyx-text-highlight-radius": ["0.2em", "0.3em"],
  "glowyx-textarea-pad": ["0.5rem"],
  "glowyx-time-picker-list-height": ["14rem"],
  "glowyx-time-picker-row-height": ["1.75rem", "2.5rem"],
  "glowyx-time-slots-height": ["2rem", "2.75rem"],
  "glowyx-timeline-chart-now-fill": ["var(--glow-1, var(--primary))"],
  "glowyx-timeline-mark-size": ["0.625rem", "0.875rem", "1.5rem", "1.75rem", "2.25rem"],
  "glowyx-timer-ring-width": ["8rem", "15rem"],
  "glowyx-timer-time-text": ["2rem", "4.5rem", "1.75rem", "2.5rem", "3.5rem"],
  "glowyx-toast-edge": ["1rem"],
  "glowyx-toast-shadow": [shadow("popup")],
  "glowyx-tool-approval-pad": ["0.75rem"],
  "glowyx-toolbar-height": ["1.75rem", "2.75rem"],
  "glowyx-tooltip-pad": ["0.75rem"],
  "glowyx-tooltip-text": ["0.875rem"],
  "glowyx-trace-chart-bar-height": ["0.625rem"],
  "glowyx-transfer-details-pad": ["0.875rem"],
  "glowyx-variant-picker-gap": ["0.375rem"],
  "glowyx-variant-picker-picture-size": ["3rem", "5rem"],
  "glowyx-variant-picker-radius": ["min(calc(var(--radius) * 0.5+2px), calc(0.625rem+2px))"],
  "glowyx-venn-diagram-width": ["18rem", "36rem"],
  "glowyx-voice-orb-size": ["2rem", "9rem", "15rem"],
  "glowyx-voucher-pad": ["0.875rem"],
  "glowyx-waffle-chart-width": ["8rem", "16rem"],
  "glowyx-waveform-height": ["1.5rem", "4rem"],
  "glowyx-weekday-picker-height": ["2rem", "2.75rem"],
  "glowyx-wheel-picker-row-height": ["2rem", "2.75rem"],
  "glowyx-workflow-node-pad": ["0.5rem"],
  "glowyx-workflow-node-width": ["12rem"],
  "glowyx-year-calendar-day-height": ["2rem", "1.5rem", "2.25rem"],
};
/** A row's corner goes by the popup's: that corner without the space between them. */
const item =
  "max(0px, var(--glowyx-radius-popup, calc(var(--radius) * 0.75) + var(--glowyx-pad-popup, 0.25rem)) - var(--glowyx-pad-popup, 0.25rem))";

describe("a variable of space, size, corner or line", () => {
  it("is read, with the default that its list states", () => {
    const wrong = listed.flatMap(({ name, derives = "" }) => {
      const stated = plainCss(derives);
      const others = (elsewhere[name] ?? []).map((each) => plainCss(each.replace("@item", item)));
      const read = [...(fallbacks.get(name) ?? [])];
      if (read.length === 0) return [`--${name} is read nowhere`];
      return [
        ...read
          .filter((each) => each !== stated && !others.includes(each))
          .map((each) => `--${name} is ${each} in the sources and ${stated} in the list`),
        ...others
          .filter((each) => !read.includes(each))
          .map((each) => `--${name} is ${each} nowhere any more`),
        // These only: their default in the list is what the others come to.
        ...(read.includes(stated) || others.length > 0
          ? []
          : [`--${name}: ${stated} is read nowhere`]),
      ];
    });
    expect(wrong).toEqual([]);
  });

  it("gives way to a class of the caller", () => {
    const plain: Record<string, string> = {
      cursor: "cursor-wait",
      rounded: "rounded-none",
      font: "font-black",
      text: "text-9xl",
    };
    const ours = new Set(listed.map(({ name }) => name));
    const kept = code
      .flatMap((source) => source.split(/[\s"'`]+/))
      .flatMap((name) => {
        // A class in the short form, with what stands before its name: "sm:hover:h-(--glowyx-…)".
        const [, before = "", utility = "", type, variable = ""] =
          /^((?:.*\])?(?:[\w-]+:)*)([a-z]+(?:-[a-z]+)*)-\((?:([a-z]+):)?--(glowyx-[\w-]+)/.exec(
            name,
          ) ?? [];
        if (!utility || utility === "bg" || type === "color" || !ours.has(variable)) return [];
        const same = utility.startsWith("rounded-") ? `${utility}-none` : `${utility}-4`;
        const own = `${before}${plain[utility] ?? same}`;
        return cn(name, own) === own ? [] : [`${name} stays beside ${own}`];
      });
    expect(kept).toEqual([]);
  });
});
