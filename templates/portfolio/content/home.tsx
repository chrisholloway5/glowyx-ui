import { KindLink } from "@/components/kind-link";

/** The large sentence at the top of the first page. A kind in it leads to the works of that kind. */
export const sentence = (
  <>
    I draw <KindLink to="posters" />, <KindLink to="books" />, <KindLink to="signs" /> and{" "}
    <KindLink to="maps" /> for people who are on their way.
  </>
);

/** How many works hang on the first page as large pictures. All of them stand in the list below. */
export const hung = 4;
