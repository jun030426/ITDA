import type { Metadata } from "next";
import { Example, PageBody, PageTitle } from "@/components/ui";
import { CATEGORIES, listings, openCount } from "@/lib/sample";
import { ListingList } from "./listing-list";

export const metadata: Metadata = { title: "프로젝트 찾기" };

export default function ProjectsPage() {
  return (
    <PageBody>
      <PageTitle
        title="프로젝트 찾기"
        sub="매니저가 등록한 프로젝트입니다. 공고마다 과업 항목과 확인 방법이 정리되어 있습니다."
        right={<Example />}
      />
      <ListingList listings={listings} categories={CATEGORIES} openCount={openCount} />
    </PageBody>
  );
}
