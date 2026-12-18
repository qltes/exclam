import clsx from "clsx";
import type { ComponentProps } from "react";
import styles from "./TextField.module.css";

interface TextFieldProps extends ComponentProps<"input"> {
  label: string;
}

export function TextField({ label, className, ...rest }: TextFieldProps) {
  return (
    <label className={clsx(styles.field, className)}>
      {label}
      <input className={styles.input} {...rest} />
    </label>
  );
}
