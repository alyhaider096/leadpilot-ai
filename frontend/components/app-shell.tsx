"use client";

import { usePathname } from "next/navigation";
import { Sidebar } from "./sidebar";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const authPage = pathname === "/" || pathname === "/login" || pathname === "/register";
  return (
    <>
      {!authPage && <Sidebar />}
      <main className={pathname === "/" ? "public-main" : authPage ? "auth-main" : "main-content"}>
        {children}
      </main>
    </>
  );
}
