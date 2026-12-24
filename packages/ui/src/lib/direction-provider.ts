/**
 * Base UI's provider for the reading direction, so that a right-to-left app needs no import from a
 * package it didn't install itself. `dir="rtl"` on the page turns the layout; this turns what the
 * arrow keys do, and which value a press on Slider's track sets.
 */
export {
  DirectionProvider,
  type DirectionProviderProps,
} from "@base-ui/react/direction-provider";
