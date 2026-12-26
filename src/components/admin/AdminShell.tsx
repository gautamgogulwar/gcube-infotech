"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { firebaseConfigured, getAuthClient } from "@/lib/firebase";
import { adminSignOut, isAdmin, markAdminDevice } from "@/lib/admin";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { IconActivity, IconBox, IconExternal, IconGrid, IconLogout, IconMenu, IconPlus, IconSettings, IconX } from "@/components/Icons";

const AdminCtx = createContext<User | null>(null);
export const useAdminUser = () => useContext(AdminCtx);

const nav = [
  { href: "/admin/dashboard", label: "Dashboard", icon: IconGrid },
  { href: "/admin/products", label: "Inventory", icon: IconBox },
  { href: "/admin/products/edit", label: "Add product", icon: IconPlus },
  { href: "/admin/activity", label: "Activity & analytics", icon: IconActivity },
  { href: "/admin/settings", label: "Settings", icon: IconSettings },
];

type State = { status: "loading" } | { status: "signed-out" } | { status: "denied" } | { status: "ok"; user: User };

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "";
  const router = useRouter();
  const [state, setState] = useState<State>({ status: "loading" });
  const [menuOpen, setMenuOpen] = useState(false);
  const isLogin = pathname === "/admin" || pathname === "/admin/";

  useEffect(() => {
    if (!firebaseConfigured) return setState({ status: "signed-out" });
    return onAuthStateChanged(getAuthClient(), async (user) => {
      if (!user) return setState({ status: "signed-out" });
      if (await isAdmin(user.uid)) {
        markAdminDevice();
        setState({ status: "ok", user });
      } else setState({ status: "denied" });
    });
  }, []);

  useEffect(() => {
    if (state.status === "signed-out" && !isLogin) router.replace("/admin");
    if (state.status === "ok" && isLogin) router.replace("/admin/dashboard");
  }, [state.status, isLogin, router]);

  if (isLogin) return <>{children}</>;

  if (state.status !== "ok") {
    return (
      <div className="login-wrap">
        {state.status === "denied" ? (
          <div className="login-card glass" style={{ textAlign: "center" }}>
            <h1>Access denied</h1>
            <p className="muted">This account is not authorised for the admin panel.</p>
            <button className="btn btn--secondary" onClick={() => adminSignOut()}>Sign out</button>
          </div>
        ) : (
          <div className="spinner" aria-label="Loading" />
        )}
      </div>
    );
  }

  const active = (href: string) =>
    href === "/admin/products"
      ? pathname === "/admin/products" || pathname.startsWith("/admin/products/view")
      : pathname.startsWith(href);

  return (
    <AdminCtx.Provider value={state.user}>
      <div className="admin-shell">
        <div className="admin-topbar">
          <Logo variant="reversed" height={30} href="/admin/dashboard" />
          <div className="actions">
            <ThemeToggle onDark />
            <button className="menu-btn" onClick={() => setMenuOpen((o) => !o)} aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen}>
              {menuOpen ? <IconX /> : <IconMenu />}
            </button>
          </div>
        </div>
        <aside className={`admin-side${menuOpen ? " open" : ""}`}>
          <Logo variant="reversed" height={36} href="/admin/dashboard" />
          <nav className="admin-nav" aria-label="Admin" onClick={(e) => (e.target as HTMLElement).closest("a") && setMenuOpen(false)}>
            {nav.map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href} aria-current={active(href) ? "page" : undefined}>
                <Icon /> {label}
              </Link>
            ))}
          </nav>
          <div className="foot">
            <a href="/" target="_blank" rel="noopener" style={{ display: "flex", gap: 6, alignItems: "center" }}>
              View website <IconExternal style={{ width: 14, height: 14 }} />
            </a>
            <span style={{ overflowWrap: "anywhere" }}>{state.user.email}</span>
            <div className="row-inline">
              <button className="link-btn" style={{ display: "flex", gap: 6, alignItems: "center", textAlign: "left" }} onClick={() => adminSignOut()}>
                <IconLogout style={{ width: 14, height: 14 }} /> Sign out
              </button>
              <ThemeToggle onDark />
            </div>
          </div>
        </aside>
        {menuOpen && <div className="backdrop" style={{ zIndex: 65 }} onClick={() => setMenuOpen(false)} />}
        <main className="admin-main">{children}</main>
      </div>
    </AdminCtx.Provider>
  );
}
