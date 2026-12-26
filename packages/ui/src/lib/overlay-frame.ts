/**
 * The frame that every window with a scrolling body shares: Dialog, Drawer, Bottom Sheet, Popover and
 * Floating Window. The head and the foot stay in view, and only the body between them scrolls.
 *
 * ```
 * room      a box as large as the window may get, less the window's margins
 *   window  the surface, without padding or gap of its own
 *     head
 *     body  with `data-more-above` and `data-more-below` while there is more that way
 *     foot
 * ```
 *
 * The lines belong to the body, so they show wherever a form or a wrapper stands around the parts.
 * Kept free of "use client" so any module can import it.
 */
export const overlayFrameClasses = {
  /**
   * What the window's height is measured against. It needs a width and a height of its own, such as a
   * fixed box: a container of this kind takes neither from its content. Its padding is the window's margin, so
   * padding by the on-screen keyboard's height keeps the window above the keyboard.
   */
  room: "[container:overlay-room/size]",
  /**
   * As high as its content, up to the room's height. It scrolls as a whole when the room is too low
   * for a body between head and foot, or when these two alone don't fit, as with large text.
   */
  window: "flex max-h-[100cqh] min-h-0 flex-col overflow-y-auto overscroll-contain",
  head: "shrink-0 px-(--glowyx-overlay-pad,var(--glowyx-pad-dialog,--spacing(6))) pt-(--glowyx-overlay-pad,var(--glowyx-pad-dialog,--spacing(6))) pb-4 max-sm:px-4 max-sm:pt-4 max-sm:pb-3",
  body: [
    "min-h-0 flex-auto overflow-y-auto overscroll-contain px-(--glowyx-overlay-pad,var(--glowyx-pad-dialog,--spacing(6))) py-1 max-sm:px-4",
    // Without a head or a foot it keeps the window's padding. A close button at the end is neither.
    "first:pt-(--glowyx-overlay-pad,var(--glowyx-pad-dialog,--spacing(6))) max-sm:first:pt-4 [&:not(:has(~:not([data-slot$=-close])))]:pb-(--glowyx-overlay-pad,var(--glowyx-pad-dialog,--spacing(6))) max-sm:[&:not(:has(~:not([data-slot$=-close])))]:pb-4",
    // A field that takes focus stops clear of the edges, with room above it for its label.
    "scroll-pt-10 scroll-pb-6",
    // Always there, so that nothing moves when they show. Forced colours draw a transparent border
    // in the text's colour, which is what tells the parts apart there.
    "border-y border-transparent transition-[border-color] duration-150 ease-out motion-reduce:transition-none",
    "data-more-above:border-t-border data-more-below:border-b-border",
    // It is a Tab stop while it scrolls with nothing focusable in it. Drawn inside, or it would be cut off.
    "focus-visible:outline-hidden focus-visible:inset-ring-(length:--glowyx-ring-width,3px) focus-visible:inset-ring-ring",
    // 18rem hold a head, a field with its label and two stacked buttons. With less, as on a phone on
    // its side with the keyboard open, the whole window scrolls, or there would be buttons and no field.
    "[@container_overlay-room_(max-height:18rem)]:flex-none [@container_overlay-room_(max-height:18rem)]:overflow-visible",
  ].join(" "),
  /**
   * Beside `body`, in a `window`: as high as its content, but never lower than 8rem for a longer one. With
   * large text a head of several lines and a foot take all of a phone's height, and nothing of the body could
   * be reached. Then the window scrolls as a whole. `useDialogBody` says how high the content is.
   */
  leastBody: "min-h-[min(8rem,var(--glowyx-overlay-content,0px))]",
  foot: "shrink-0 px-(--glowyx-overlay-pad,var(--glowyx-pad-dialog,--spacing(6))) pt-4 pb-(--glowyx-overlay-pad,var(--glowyx-pad-dialog,--spacing(6))) max-sm:px-4 max-sm:pt-3 max-sm:pb-4",
  /** Beside `head`, for a line that is always there. It lies on the body's own, so there are never two. */
  headDivided: "-mb-px border-b border-border",
  /** Beside `foot`, for a line that is always there. */
  footDivided: "-mt-px border-t border-border",
};
