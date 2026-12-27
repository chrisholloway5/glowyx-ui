/**
 * What the guide to forms prints, as data, so that a script can put it into an app and fill the forms in:
 * scripts/docs/check-forms.ts. The code is in src/snippets. Nothing here installs its packages, so the
 * docs' own typecheck leaves these files out.
 */

/** Each file, and where it stands in the reader's app. */
export const formFiles = {
  "forms-booking.ts": "lib/booking.ts",
  "forms-zod.tsx": "components/booking-form.tsx",
  "forms-action.ts": "app/actions.ts",
  "forms-route.ts": "app/api/book/route.ts",
  "forms-fetch.ts": "lib/send-booking.ts",
  "forms-hook-form.tsx": "components/booking-hook-form.tsx",
  "forms-tanstack.tsx": "components/newsletter-form.tsx",
} as const;

export type FormFile = keyof typeof formFiles;

/** What each part of the guide installs. */
export const formPackages = {
  zod: "npm install zod",
  hookForm: "npm install react-hook-form @hookform/resolvers",
  tanstack: "npm install @tanstack/react-form",
} as const;

/** The two lines that send the first form to a server action, and what they become for fetch. */
export const sendsToAction = {
  import: 'import { book } from "@/app/actions";',
  use: "useFormSubmit((values) => book(values));",
} as const;
export const sendsWithFetch = {
  import: 'import { sendBooking } from "@/lib/send-booking";',
  use: "useFormSubmit(sendBooking);",
} as const;
