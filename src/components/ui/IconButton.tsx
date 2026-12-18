import clsx from "clsx";
import type { LucideIcon } from "lucide-react";
import type { ComponentProps } from "react";
import { Link } from "react-router-dom";
import styles from "./IconButton.module.css";

interface IconProps {
  icon: LucideIcon;
  label: string;
}

export function IconButton({
  icon: Icon,
  label,
  className,
  ...rest
}: IconProps & Omit<ComponentProps<"button">, "children">) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={clsx(styles.button, className)}
      {...rest}
    >
      <Icon size={20} aria-hidden />
    </button>
  );
}

export function IconLink({
  icon: Icon,
  label,
  to,
}: IconProps & { to: string }) {
  return (
    <Link to={to} aria-label={label} title={label} className={styles.button}>
      <Icon size={20} aria-hidden />
    </Link>
  );
}
