import type { ReactNode } from "react";
import styles from "./Toast.module.css";
import { dismissToast, useToastStore } from "./toastStore";

export function Toast({ children }: { children: ReactNode }) {
  return <div className={styles.toast}>{children}</div>;
}

export function Toaster() {
  const toast = useToastStore((s) => s.toast);

  // the wrapper stays mounted because screen readers only announce changes
  // inside a live region that was already there
  return (
    <div role="status" className={styles.region}>
      {toast && (
        <div
          key={toast.id}
          className={styles.life}
          onAnimationEnd={dismissToast}
        >
          <Toast>{toast.message}</Toast>
        </div>
      )}
    </div>
  );
}
