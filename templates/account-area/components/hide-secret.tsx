const script =
  'if(location.hash.length>20){window.mailSecret=location.hash.slice(1);history.replaceState(null,"",location.pathname+location.search)}';

/**
 * For the pages that a mail leads to. It takes the secret out of the address before anything else of the page runs:
 * no other script, no error report and no shared address gets to see it. lib/mail-link.ts then shows it to the server.
 */
export const HideSecret = () => (
  // biome-ignore lint/security/noDangerouslySetInnerHtml: it is the constant above
  <script dangerouslySetInnerHTML={{ __html: script }} />
);
