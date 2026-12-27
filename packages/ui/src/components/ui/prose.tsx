import { cn } from "cn";
import { type ForwardedRef, forwardRef } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";

/**
 * What each plain element looks like, a class for each line of what would be a style sheet: Tailwind only
 * finds whole classes, and a page has nothing more to import. All of them are made in the same way:
 *
 * - `[p:not(br):where(&_:not(…))]:` weighs as much as the names of two elements. So any class on an element
 *   wins, and an app's reset, which names one, loses wherever it stands.
 * - `:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*)` leaves out components and all that is
 *   in them. It asks from the Prose down, as a Prose can stand in a Card. One Prose may stand right in another.
 * - `:not(br_br_br)` hits everything and weighs three, for a rule that has to win over another one.
 */
const rules = [
  // Room is only ever above, so that a text that is still being written never moves what is there.
  "[:is(h1,h2,h3,h4,h5,h6,p,ul,ol,li,dl,dt,dd,blockquote,figure,pre,table,hr):not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:mx-0",
  "[:is(h1,h2,h3,h4,h5,h6,p,ul,ol,li,dl,dt,dd,blockquote,figure,pre,table,hr):not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:mb-0",
  "[:is(h1,h2,h3,h4,h5,h6,p,ul,ol,li,dl,dt,dd,blockquote,figure,pre,table,hr):not(br):where(&_:is(:first-child,dd):not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:mt-0",
  "[:is(p,ul,ol,dl,blockquote,figure,pre,table,details):not(br):where(&_:not(:first-child,[data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:mt-(--glowyx-prose-gap)",
  "[:where(&)>:not(br):where(:is(div,section,aside,img,video,audio,iframe,[data-slot]):not(:first-child))]:mt-(--glowyx-prose-gap)",
  // A heading that is a component of ours stands as a plain one does.
  "[:where(&)>:not(br_br):where([data-slot$=heading]:not(:first-child))]:mt-[calc(var(--glowyx-prose-gap)*1.6)]",
  "[:is(h1,h2,h3,h4,h5,h6):not(br):where(&_:not(:first-child,[data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:mt-[calc(var(--glowyx-prose-gap)*1.6)]",
  "[hr:not(br):where(&_:not(:first-child,[data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:mt-[calc(var(--glowyx-prose-gap)*2)]",
  "[:where(&)_:where(h1,h2,h3,h4,h5,h6,[data-slot$=heading])+:where(h1,h2,h3,h4,h5,h6,p,ul,ol,dl,blockquote,figure,pre,table,hr,details,section,aside,img,video,audio,iframe):not(br_br_br):where(:not([data-prose]_[data-slot]:not([data-prose])_*))]:mt-[calc(var(--glowyx-prose-gap)*0.55)]",
  "[:where(&)_:where(hr)+:where(h1,h2,h3,h4,h5,h6,p,ul,ol,dl,blockquote,figure,pre,table,hr,details,section,aside,img,video,audio,iframe):not(br_br_br):where(:not([data-prose]_[data-slot]:not([data-prose])_*))]:mt-[calc(var(--glowyx-prose-gap)*2)]",
  // The same for what a page is full of. A `+` before a div has Chrome style every div of the page again
  // whenever something is added to it, a popup too. So what is in the div is asked: is it in one that
  // follows a heading? One with nothing but words keeps the room of a paragraph, and so does one that a
  // heading is put before later on, as Chrome and Safari only ask once. That it is in a Prose at all stands
  // before the `:has()`: Safari asks from left to right, and each of a thousand new divs of a page looked
  // through all that came before it.
  "[:where(div,article,nav,form,a,button,span):where(&_*):where(:has(>:nth-child(1_of_:is(h1,h2,h3,h4,h5,h6,[data-slot$=heading])+*>*))):where(:not([data-prose]_[data-slot]:not([data-prose])_*)):not(br_br_br)]:mt-[calc(var(--glowyx-prose-gap)*0.55)]",
  "[:where(div,article,nav,form,a,button,span):where(&_*):where(:has(>:nth-child(1_of_hr+*>*))):where(:not([data-prose]_[data-slot]:not([data-prose])_*)):not(br_br_br)]:mt-[calc(var(--glowyx-prose-gap)*2)]",
  "[li:not(br):where(&_:not(:first-child,[data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:mt-[calc(var(--glowyx-prose-gap)*0.4)]",
  "[li>:is(p,ul,ol,dl,blockquote,figure,pre,table):not(br):where(&_:not(p:first-child,[data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:mt-[calc(var(--glowyx-prose-gap)*0.4)]",
  "[:is(dt,dl>div):not(br):where(&_:not(:first-child,[data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:mt-[calc(var(--glowyx-prose-gap)*0.8)]",
  // Headings.
  "[:is(h1,h2,h3,h4,h5,h6):not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:[font-family:var(--glowyx-prose-face)]",
  "[:is(h1,h2,h3,h4,h5,h6):not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:font-[number:var(--glowyx-heading-weight,600)]",
  "[:is(h1,h2,h3,h4,h5,h6):not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:leading-[1.3]",
  "[:is(h1,h2,h3,h4,h5,h6):not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:text-balance",
  "[:is(h1,h2,h3,h4,h5,h6):not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:scroll-mt-[calc(max(0px,var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))-var(--glowyx-kept-top,0px))+1rem)]",
  "[:is(h1,h2,h3,h4,h5,h6):not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:[break-after:avoid]",
  "[h1:not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:text-[1.75em]",
  "[h2:not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:text-[1.35em]",
  "[h3:not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:text-[1.15em]",
  "[:is(h4,h5,h6):not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:text-[1em]",
  // Words.
  "[a:not(br):where(&_[href]:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:text-primary",
  "[a:not(br):where(&_[href]:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:underline",
  "[a:not(br):where(&_[href]:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:underline-offset-[0.2em]",
  "[a:not(br):where(&_[href]:hover:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:decoration-2",
  "[a:not(br):where(&_[href]:focus-visible:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:[outline:var(--glowyx-ring-width,3px)_solid_var(--ring)]",
  "[a:not(br):where(&_[href]:focus-visible:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:outline-offset-2",
  "[:is(strong,b,dt,th,summary):not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:font-semibold",
  "[:is(em,i,cite,dfn):not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:[font-style:var(--glowyx-text-slant,italic)]",
  "[:is(sub,sup):not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:text-[0.75em]",
  "[:is(sub,sup):not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:leading-[0]",
  "[mark:not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:text-inherit",
  "[mark:not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:bg-[color-mix(in_oklab,var(--glow-3,oklch(0.87_0.16_95))_calc(55%_-_15%_*_var(--glow-dark,0)),transparent)]",
  // Code. Without box-decoration-break: clone, for which InlineCode says why.
  "[:is(pre,code,kbd,samp):not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:[font-family:var(--glowyx-font-mono,var(--font-mono,ui-monospace,monospace)),ui-monospace,monospace]",
  "[:is(pre,code,kbd,samp):not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:[direction:ltr]",
  "[:is(pre,code,kbd,samp):not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:hyphens-none",
  "[:is(code,kbd,samp):not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:text-[0.875em]",
  "[:is(code,kbd,samp):not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:[unicode-bidi:isolate]",
  "[:is(code,kbd,samp):not(br):where(&_:not(pre_*,[data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:leading-[1.2]",
  "[:is(code,kbd,samp):not(br):where(&_:not(pre_*,[data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:[border:1px_solid_color-mix(in_oklab,currentColor_13%,transparent)]",
  "[:is(code,kbd,samp):not(br):where(&_:not(pre_*,[data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:bg-[color-mix(in_oklab,currentColor_7%,transparent)]",
  "[:is(code,kbd,samp):not(br):where(&_:not(pre_*,[data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:rounded-[min(calc(var(--radius)/2),0.35em)]",
  "[:is(code,kbd,samp):not(br):where(&_:not(pre_*,[data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:p-[0.04em_0.35em]",
  "[:is(code,kbd,samp):not(br):where(&_:not(pre_*,[data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:wrap-anywhere",
  "[kbd:not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:[box-shadow:0_1px_color-mix(in_oklab,currentColor_25%,transparent)]",
  "[pre:not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:bg-muted/50",
  "[pre:not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:[border:1px_solid_var(--border)]",
  "[pre:not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:rounded-lg",
  "[pre:not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:p-[0.9em_1.1em]",
  "[pre:not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:overflow-x-auto",
  "[pre:not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:leading-[1.45]",
  "[pre:not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:print:whitespace-pre-wrap",
  // Lists.
  "[ul:not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:[list-style:revert]",
  "[ol:not(br):where(&_:not([type],[data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:list-[var(--glowyx-text-digits,decimal)]",
  "[ol:not(br):where(&_[type=a_s]:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:list-[lower-alpha]",
  "[ol:not(br):where(&_[type=A_s]:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:list-[upper-alpha]",
  "[ol:not(br):where(&_[type=i_s]:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:list-[lower-roman]",
  "[ol:not(br):where(&_[type=I_s]:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:list-[upper-roman]",
  "[:is(ul,ol,dd):not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:ps-[1.6em]",
  "[li:not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:ps-[0.2em]",
  "[li:not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))::marker]:text-muted-foreground",
  "[li:not(br):where(&_:has(>input:first-child,>p:first-child>input:first-child):not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:list-none",
  "[input:not(br):where(&_[type=checkbox]:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:me-[0.5em]",
  "[:is(li,li>p)>input:not(br):where(&_[type=checkbox]:first-child:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:-ms-[1.5em]",
  "[input:not(br):where(&_[type=checkbox]:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:accent-primary",
  "[input:not(br):where(&_[type=checkbox]:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:align-[-0.1em]",
  // Quotes, tables, pictures and what folds.
  "[blockquote:not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:[border-inline-start:3px_solid_color-mix(in_oklab,var(--primary)_60%,transparent)]",
  "[blockquote:not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:ps-[1.1em]",
  "[table:not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:w-full",
  "[table:not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:border-collapse",
  "[:is(th,td):not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:p-[0.55em_0.85em]",
  "[:is(th,td):not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:text-[0.9em]",
  "[:is(th,td):not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:align-top",
  "[:is(th,td):not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:[border-bottom:1px_solid_var(--border)]",
  "[:is(th,td):not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:max-sm:hyphens-auto",
  "[:is(th,td):not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:max-sm:wrap-anywhere",
  "[:is(th,td):not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:max-sm:min-w-[3.5em]",
  "[tr>:is(th,td):not(br):where(&_:first-child:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:ps-0",
  "[th:not(br):where(&_:not([align],[data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:text-start",
  "[thead>tr>th:not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:[border-bottom-color:color-mix(in_oklab,currentColor_35%,transparent)]",
  "[:is(figcaption,caption):not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:text-muted-foreground",
  "[:is(figcaption,caption):not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:text-[0.875em]",
  "[:is(figcaption,caption):not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:text-start",
  "[figcaption:not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:mt-[0.6em]",
  "[caption:not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:pb-[0.6em]",
  "[:is(img,video,iframe,svg):not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:max-w-full",
  "[:is(img,video):not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:h-auto",
  "[:is(img,svg):not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:inline-block",
  "[:is(img,svg):not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:align-middle",
  "[figure>:is(img,video,iframe):not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:block",
  "[figure>:is(img,video,iframe):not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:rounded-lg",
  "[details:not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:[border:1px_solid_var(--border)]",
  "[details:not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:rounded-lg",
  "[details:not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:p-[0.7em_1em]",
  "[summary:not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:cursor-(--glowyx-cursor-action,pointer)",
  // A change of scene.
  "[hr:not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:[border-width:var(--glowyx-prose-rule)_0_0]",
  "[hr:not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:border-solid",
  "[hr:not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:border-border",
  // Notes as Markdown engines write them.
  "[:is(section,div):not(br_br_br):where(&_.footnotes:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:mt-[calc(var(--glowyx-prose-gap)*2.5)]",
  "[:is(section,div):not(br_br_br):where(&_.footnotes:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:[border-top:1px_solid_var(--border)]",
  "[:is(section,div):not(br_br_br):where(&_.footnotes:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:pt-[1em]",
  "[:is(section,div):not(br_br_br):where(&_.footnotes:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:text-[0.875em]",
  "[hr:not(br):where(&_:is(.footnotes-sep,.footnotes>*):not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:hidden",
  "[:is(p,li,sup)>a:not(br):where(&_:is(sup>*,[class*=footnote]):not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:no-underline",
  // Paper.
  "print:[a:not(br):where(&_[href^=http]:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))::after]:content-['_('attr(href)')']",
  "print:[a:not(br):where(&_[href^=http]:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))::after]:text-[0.85em]",
  "print:[a:not(br):where(&_[href^=http]:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))::after]:wrap-anywhere",
  "[:is(pre,blockquote,figure,tr,img):not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:[break-inside:avoid]",
].join(" ");

/** Counts the headings of the text, also those that are our own components. */
const numberedRules = [
  "[counter-reset:glowyx-prose-2]",
  "[h2:not(br):where(&_:not([data-slot]:not([data-slot$=heading]),[data-numbered]_[data-slot]:not([data-slot$=heading])_*))]:[counter-increment:glowyx-prose-2]",
  "[h2:not(br):where(&_:not([data-slot]:not([data-slot$=heading]),[data-numbered]_[data-slot]:not([data-slot$=heading])_*))]:[counter-reset:glowyx-prose-3]",
  "[h2:not(br):where(&_:not([data-slot]:not([data-slot$=heading]),[data-numbered]_[data-slot]:not([data-slot$=heading])_*))::before]:content-[counter(glowyx-prose-2,var(--glowyx-text-digits,decimal))'_']",
  // Said twice: Chromium leaves a counter out of a heading's name, but not out of the words for it.
  "supports-[content:counter(a)/counter(a)]:[h2:not(br):where(&_:not([data-slot]:not([data-slot$=heading]),[data-numbered]_[data-slot]:not([data-slot$=heading])_*))::before]:content-[counter(glowyx-prose-2,var(--glowyx-text-digits,decimal))'_'/counter(glowyx-prose-2,var(--glowyx-text-digits,decimal))'_']",
  "[h3:not(br):where(&_:not([data-slot]:not([data-slot$=heading]),[data-numbered]_[data-slot]:not([data-slot$=heading])_*))]:[counter-increment:glowyx-prose-3]",
  "[h3:not(br):where(&_:not([data-slot]:not([data-slot$=heading]),[data-numbered]_[data-slot]:not([data-slot$=heading])_*))::before]:content-[counter(glowyx-prose-2,var(--glowyx-text-digits,decimal))'.'counter(glowyx-prose-3,var(--glowyx-text-digits,decimal))'_']",
  "supports-[content:counter(a)/counter(a)]:[h3:not(br):where(&_:not([data-slot]:not([data-slot$=heading]),[data-numbered]_[data-slot]:not([data-slot$=heading])_*))::before]:content-[counter(glowyx-prose-2,var(--glowyx-text-digits,decimal))'.'counter(glowyx-prose-3,var(--glowyx-text-digits,decimal))'_'/counter(glowyx-prose-2,var(--glowyx-text-digits,decimal))'.'counter(glowyx-prose-3,var(--glowyx-text-digits,decimal))'_']",
  "[:is(h2,h3):not(br):where(&_:not([data-slot]:not([data-slot$=heading]),[data-numbered]_[data-slot]:not([data-slot$=heading])_*))::before]:text-muted-foreground",
  "[:is(h2,h3):not(br):where(&_:not([data-slot]:not([data-slot$=heading]),[data-numbered]_[data-slot]:not([data-slot$=heading])_*))::before]:me-[0.35em]",
].join(" ");

/** Three signs in place of a line. */
const ornamentRules = [
  "[--glowyx-prose-rule:0px]",
  "[--glowyx-prose-sign:'•••']",
  "[hr:not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:h-auto",
  "[hr:not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:overflow-visible",
  "[hr:not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:text-center",
  "[hr:not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:leading-none",
  "[hr:not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))]:text-muted-foreground",
  "[hr:not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))::before]:content-(--glowyx-prose-sign)",
  "[hr:not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))::before]:tracking-[1em]",
  "[hr:not(br):where(&_:not([data-slot],[data-prose]_[data-slot]:not([data-prose])_*))::before]:ps-[1em]",
].join(" ");

export interface ProseOwnProps {
  /** Text of 14, 16 or 18 pixels. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** The room between paragraphs, headings and lists. Default `"normal"`. */
  spacing?: "tight" | "normal" | "roomy" | undefined;
  /** How long a line may get: 45, 65 or 85 times the width of a zero, or as long as there is room. Default `"normal"`. */
  measure?: "narrow" | "normal" | "wide" | "none" | undefined;
  /** The face of the headings: the theme's for headings, or that of the text. Default `"heading"`. */
  headings?: "heading" | "inherit" | undefined;
  /** What an `hr` looks like, which marks a change of scene: a line, three dots, or room alone. Default `"line"`. */
  divider?: "line" | "ornament" | "space" | undefined;
  /** Counts the `h2` and `h3`: 1, 1.1, 1.2, 2. Default `false`. */
  numbered?: boolean | undefined;
  /** Breaks long words with a hyphen, where the browser knows the language. Default: as the page's language asks. */
  hyphens?: boolean | undefined;
  /** A text that is HTML already, in place of children. It needs `trusted`. */
  html?: string | undefined;
  /** Says that nobody else can put anything into `html`, or that it has been cleaned. Default `false`. */
  trusted?: boolean | undefined;
}

export type ProseProps = ProseOwnProps & PartProps<"div">;

const sizes = {
  sm: "text-[length:max(0.75rem,var(--glowyx-prose-size,var(--glowyx-text-body-size,var(--glowyx-size-lg,1rem)))*0.875*var(--glowyx-type-scale,1)*var(--glowyx-type-base,1))]",
  md: "text-[length:max(0.75rem,var(--glowyx-prose-size,var(--glowyx-text-body-size,var(--glowyx-size-lg,1rem)))*var(--glowyx-type-scale,1)*var(--glowyx-type-base,1))]",
  lg: "text-[length:max(0.75rem,var(--glowyx-prose-size,var(--glowyx-text-body-size,var(--glowyx-size-lg,1rem)))*1.125*var(--glowyx-type-scale,1)*var(--glowyx-type-base,1))]",
} as const;

const spacings = {
  tight: "[--glowyx-prose-gap:calc(var(--glowyx-prose-flow,1.15em)*0.65)]",
  normal: "[--glowyx-prose-gap:var(--glowyx-prose-flow,1.15em)]",
  roomy: "[--glowyx-prose-gap:calc(var(--glowyx-prose-flow,1.15em)*1.35)]",
} as const;

const measures = {
  narrow: "max-w-[45ch]",
  normal: "max-w-[var(--glowyx-width-prose,65ch)]",
  wide: "max-w-[85ch]",
  none: "",
} as const;

const faces = {
  heading: "[--glowyx-prose-face:var(--glowyx-font-heading,var(--font-heading,inherit))]",
  // Nothing, or it would be the face of a Prose around this one.
  inherit: "[--glowyx-prose-face:initial]",
} as const;

const dividers = {
  line: "[--glowyx-prose-rule:1px] [--glowyx-prose-sign:none]",
  ornament: ornamentRules,
  space: "[--glowyx-prose-rule:0px] [--glowyx-prose-sign:none]",
} as const;

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

let warned = false;

/** Says once why nothing is there. */
function warnOfUntrusted() {
  if (warned) return;
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    return;
  }
  warned = true;
  console.warn(
    "Glowyx UI: a Prose got `html` without `trusted`, so it draws nothing. HTML can run scripts: clean what other people wrote, then add `trusted`.",
  );
}

/**
 * A text of plain elements, as Markdown and a CMS make them, set like a page of a book. Components in it
 * keep their own looks. Styles only: the headings and their order are the author's.
 */
export const Prose = forwardRef<HTMLElement, ProseProps>(function Prose(
  {
    size = "md",
    spacing = "normal",
    measure = "normal",
    headings = "heading",
    divider = "line",
    numbered = false,
    hyphens,
    html,
    trusted = false,
    ...props
  },
  ref,
) {
  const text = usePart(
    "div",
    "prose",
    cn(
      "wrap-break-word min-w-0 text-foreground print:text-black",
      hyphens === undefined
        ? "[hyphens:var(--glowyx-text-hyphens,manual)]"
        : hyphens
          ? "hyphens-auto"
          : "hyphens-manual",
      sizes[size],
      // After the size: tailwind-merge takes a line height away that stands before one.
      "leading-[calc(var(--glowyx-prose-line,1.7)+var(--glowyx-text-leading-extra,0))]",
      spacings[spacing],
      measures[measure],
      faces[headings],
      dividers[divider],
      rules,
      numbered && numberedRules,
    ),
    html === undefined
      ? props
      : { ...props, children: undefined, dangerouslySetInnerHTML: { __html: html } },
    ref as ForwardedRef<HTMLElement>,
    { "data-prose": "", "data-size": size, "data-numbered": numbered ? "" : undefined },
  );
  if (html !== undefined && !trusted) {
    warnOfUntrusted();
    return null;
  }
  return text;
});

export type ProseSkipProps = PartProps<"div">;

/** Keeps all that is in it as it is in the rest of the app: for plain elements that Prose should leave alone. */
export const ProseSkip = forwardRef<HTMLElement, ProseSkipProps>(function ProseSkip(props, ref) {
  return usePart("div", "prose-skip", "", props, ref as ForwardedRef<HTMLElement>);
});
