/** Vite gives a stylesheet as text for an address that ends in ?inline. */
declare module "*.css?inline" {
  const css: string;
  export default css;
}
