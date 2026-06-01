"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "세금계산서 발행" },
  { href: "/contacts", label: "거래처" },
  { href: "/history", label: "발행 내역" },
  { href: "/settings", label: "설정" },
];

export default function Nav() {
  const pathname = usePathname();
  return (
    <nav className="nav" aria-label="주요 메뉴">
      <div className="nav-inner">
        <span className="nav-brand">
          <span aria-hidden="true">🧾</span> 간편 세금계산서
        </span>
        {LINKS.map((l) => {
          const active = l.href === "/" ? pathname === "/" : pathname.startsWith(l.href);
          return (
            <Link
              key={l.href}
              href={l.href}
              className={`nav-link ${active ? "active" : ""}`}
              aria-current={active ? "page" : undefined}
            >
              {l.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
