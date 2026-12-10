"use client";

import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useRef, type ComponentProps, type ReactNode } from "react";

type Guard = {
  setDirty: (dirty: boolean) => void;
  confirmLeave: () => boolean;
};

const UnsavedContext = createContext<Guard>({
  setDirty: () => {},
  confirmLeave: () => true,
});

function beforeUnload(event: BeforeUnloadEvent) {
  event.preventDefault();
  event.returnValue = true;
}

export function UnsavedNavigation({ children }: { children: ReactNode }) {
  const dirty = useRef(false);

  const setDirty = useCallback((next: boolean) => {
    if (dirty.current === next) return;
    dirty.current = next;
    if (next) window.addEventListener("beforeunload", beforeUnload);
    else window.removeEventListener("beforeunload", beforeUnload);
  }, []);

  useEffect(() => () => setDirty(false), [setDirty]);

  function confirmLeave() {
    return !dirty.current || window.confirm("Tienes cambios sin guardar. ¿Quieres salir y descartarlos?");
  }

  return <UnsavedContext.Provider value={{ setDirty, confirmLeave }}>{children}</UnsavedContext.Provider>;
}

export function useUnsavedNavigation() {
  return useContext(UnsavedContext);
}

export function DashboardLink({ documentNavigation, ...props }: Omit<ComponentProps<typeof Link>, "href" | "onNavigate"> & {
  href: string;
  documentNavigation?: boolean;
}) {
  const { confirmLeave, setDirty } = useUnsavedNavigation();

  return (
    <Link {...props} prefetch={documentNavigation ? false : props.prefetch} onNavigate={(event) => {
      if (!confirmLeave()) {
        event.preventDefault();
        return;
      }
      setDirty(false);
      if (documentNavigation) {
        event.preventDefault();
        window.location.assign(props.href);
      }
    }} />
  );
}
