import { Shell } from "@/components/shell";

/** 대표자 화면. 대표자 계정만 들어온다 */
export default function OwnerLayout({ children }: { children: React.ReactNode }) {
  return <Shell role="owner">{children}</Shell>;
}
