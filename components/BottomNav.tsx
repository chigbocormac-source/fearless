"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  { href: "/guard", label: "Guard", icon: "🛡" },
  { href: "/journal", label: "Journal", icon: "📓" },
  { href: "/dashboard", label: "Stats", icon: "📊" },
];

export default function BottomNav() {
  const path = usePathname();
  if (path === "/onboarding" || path === "/") return null;
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-zinc-950 border-t border-zinc-800 flex z-40">
      {tabs.map(t => (
        <Link key={t.href} href={t.href}
          className={`flex-1 py-3 text-center text-sm ${path === t.href ? "text-emerald-400" : "text-zinc-500"}`}>
          <div className="text-lg">{t.icon}</div>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}