"use client";

import { SampleLogo } from "glowyx-ui";
import {
  ApiReferencePage,
  type ApiReferencePageProps,
} from "../blocks/api-reference-page/api-reference-page";
import { SiteFooterDocs } from "../blocks/site-footer-docs/site-footer-docs";
import { SiteHeaderDocs } from "../blocks/site-header-docs/site-header-docs";

const versions = [
  { id: "2026-10", note: "Current", folder: "/api", pages: [""] },
  { id: "2026-04", note: "Until June 2027", isOld: true, folder: "/api/2026-04", pages: [""] },
];

/** The page as a site has it: between the header and the footer of the documentation. */
export default function Page(props: ApiReferencePageProps) {
  return (
    <>
      <SiteHeaderDocs
        brand={<SampleLogo name="Oskerry" mark={5} size="sm" />}
        path="/api"
        versions={versions}
        parts={[
          { label: "Reference", page: "" },
          { label: "Guides", href: "/guides" },
          { label: "Changes", href: "/changes" },
        ]}
        links={[{ label: "Status", href: "/status" }]}
        source={null}
      />
      <ApiReferencePage
        // The docs have a `main` round it already.
        inMain
        foot={
          <SiteFooterDocs
            path="/api"
            previous={null}
            next={null}
            question={false}
            edit={null}
            changed={null}
            version="Version 2026-10"
            links={[
              { label: "Terms", href: "/terms" },
              { label: "Privacy", href: "/privacy" },
            ]}
          />
        }
        {...props}
      />
    </>
  );
}
