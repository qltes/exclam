import { useId } from "react";
import styles from "./SegmentedControl.module.css";

interface SegmentedControlProps<T extends string> {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  const name = useId();

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={styles.track}
      style={{
        "--count": options.length,
        "--index": options.findIndex((option) => option.value === value),
      }}
    >
      <span className={styles.thumb} />
      {options.map((option) => (
        <label key={option.value} className={styles.option}>
          <input
            type="radio"
            name={name}
            checked={option.value === value}
            onChange={() => onChange(option.value)}
            // after a mouse click it shouldnt keep the focus, the arrow keys would change
            // the selection instead of stepping through the game. detail is 0 for the keyboard
            onClick={(e) => {
              if (e.detail) e.currentTarget.blur();
            }}
          />
          {option.label}
        </label>
      ))}
    </div>
  );
}
