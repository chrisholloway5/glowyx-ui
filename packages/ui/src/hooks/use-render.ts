import {
  type UseRenderParameters,
  type UseRenderReturnValue,
  useRender as useBaseRender,
} from "@base-ui/react/use-render";
import { withoutScript } from "../lib/script-address.js";

/**
 * Base UI's `useRender`, for what an app can make a link with `render`. It draws a link whose address
 * runs a script without that address: see `lib/script-address`. A layer that is only decoration, a
 * picture or a field is never a link, and takes Base UI's own.
 */
export function useRender<
  State extends Record<string, unknown>,
  Drawn extends Element,
  Enabled extends boolean | undefined = undefined,
>(params: UseRenderParameters<State, Drawn, Enabled>): UseRenderReturnValue<Enabled> {
  const { render, ...props } = withoutScript({ ...params.props, render: params.render });
  return useBaseRender({ ...params, render, props });
}
