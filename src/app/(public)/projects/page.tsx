import type { Metadata } from "next";
import { Card, PageBody, PageTitle } from "@/components/ui";
import { CATEGORIES, getListings } from "@/lib/projects";
import { ListingList } from "./listing-list";

export const metadata: Metadata = { title: "프로젝트 찾기" };

export default async function ProjectsPage() {
  const listings = await getListings();
  return (
    <PageBody>
      <PageTitle
        title="프로젝트 찾기"
        sub="매니저가 등록한 프로젝트입니다. 공고마다 과업 항목과 확인 방법이 정리되어 있습니다."
      />
      {listings === null ? (
        <Card className="text-sm text-danger">공고를 불러오지 못했습니다. 잠시 뒤에 다시 열어 주세요.</Card>
      ) : listings.length === 0 ? (
        <Card className="text-sm text-muted">아직 등록된 공고가 없습니다.</Card>
      ) : (
        <ListingList
          listings={listings}
          categories={CATEGORIES}
          openCount={listings.filter((l) => l.open).length}
        />
      )}
    </PageBody>
  );
}
