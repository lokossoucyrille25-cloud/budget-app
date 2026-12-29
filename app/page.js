"use client";

import { useEffect, useState } from "react";
import AuthScreen from "@/components/AuthScreen";
import AppShell from "@/components/AppShell";

export default function Home() {
  // undefined = chargement, null = non connecté, objet = connecté
  const [user, setUser] = useState(undefined);

  useEffect(() => {
    let alive = true;
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (alive) setUser(d?.user ?? null);
      })
      .catch(() => {
        if (alive) setUser(null);
      });
    return () => {
      alive = false;
    };
  }, []);

  if (user === undefined) {
    return (
      <div className="splash">
        <img src="/logo.svg" alt="" className="splash-logo" />
        <span>Budget Mensuel…</span>
      </div>
    );
  }
  if (!user) {
    return <AuthScreen onAuth={(u) => setUser(u)} />;
  }
  return (
    <AppShell
      user={user}
      onUserChange={(u) => setUser(u)}
      onLogout={() => setUser(null)}
    />
  );
}
