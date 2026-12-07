"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

const ClassListNavigation = createContext<{
  href: string;
  remember: (href: string) => void;
} | null>(null);

export function ClassListNavigationProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [href, remember] = useState("/admin/classes");

  return (
    <ClassListNavigation.Provider value={{ href, remember }}>
      {children}
    </ClassListNavigation.Provider>
  );
}

export function useClassListNavigation() {
  return useContext(ClassListNavigation);
}
