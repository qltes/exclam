import clsx from "clsx";
import type { ComponentProps } from "react";
import styles from "./Toggle.module.css";

interface ToggleProps extends Omit<
  ComponentProps<"input">,
  "type" | "role" | "checked" | "onChange"
> {
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export function Toggle({ onChange, className, ...rest }: ToggleProps) {
  return (
    <input
      type="checkbox"
      role="switch"
      className={clsx(styles.toggle, className)}
      onChange={(e) => onChange(e.target.checked)}
      {...rest}
    />
  );
}
