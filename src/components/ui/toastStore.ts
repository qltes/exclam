import { create } from "zustand";

interface ToastState {
  toast: { id: number; message: string } | null;
}

export const useToastStore = create<ToastState>(() => ({ toast: null }));

export function showToast(message: string) {
  useToastStore.setState(({ toast }) => ({
    toast: { id: (toast?.id ?? 0) + 1, message },
  }));
}

export function dismissToast() {
  useToastStore.setState({ toast: null });
}
