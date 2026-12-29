import { Shell } from "@/components/shell";

export default function PartnerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <Shell role="partner">{children}</Shell>;
}
