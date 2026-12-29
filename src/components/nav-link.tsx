"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** 헤더 메뉴(어두운 바탕). 지금 보고 있는 메뉴는 청록색으로 보인다 */
export function NavLink({ href, label }: { href: string; label: string }) {
  const pathname = usePathname();
  const active = pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`text-[15px] font-medium whitespace-nowrap hover:text-white ${
        active ? "text-teal-inv" : "text-white/80"
      }`}
    >
      {label}
    </Link>
  );
}
