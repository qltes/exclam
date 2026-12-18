import "react";

// lets style={{ "--size": "20px" }} typecheck without a cast
declare module "react" {
  interface CSSProperties {
    [name: `--${string}`]: string | number | undefined;
  }
}
