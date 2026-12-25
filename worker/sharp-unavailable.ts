// sharp is a native module that Workers cannot load. raster() uses the Images binding there.
export default function sharp(): never {
  throw new Error("sharp is not available on Cloudflare Workers");
}
