import "@/components/landing/landing.css";
import { Shell } from "@/components/shell";

/** 첫 화면만 쓰는 틀. 위쪽 메뉴가 3D 장면 위에 떠 있다 */
export default function LandingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Shell role="guest" landing>
      {children}
    </Shell>
  );
}
