"use client";

import { usePathname } from "next/navigation";
import { BackLink } from "@/components/ui/back-link";
import { useClassListNavigation } from "./class-list-navigation";

export function resolveClassBackTarget(
  pathname: string,
  classSectionId: string,
  classListHref = "/admin/classes",
) {
  const root = `/admin/classes/${encodeURIComponent(classSectionId)}`;
  if (/\/assignments\/[^/]+\/grade(?:\/|$)/.test(pathname)) {
    return {
      href: `${root}/assignments`,
      ariaLabel: "Quay lại danh sách bài tập",
    };
  }
  if (pathname !== root && pathname.startsWith(root)) {
    return { href: root, ariaLabel: "Quay lại tổng quan lớp" };
  }
  return { href: classListHref, ariaLabel: "Quay lại danh sách lớp học" };
}

export function ClassContextNav({
  classSectionId,
}: {
  classSectionId: string;
}) {
  const pathname = usePathname();
  const classListNavigation = useClassListNavigation();
  const back = resolveClassBackTarget(
    pathname,
    classSectionId,
    classListNavigation?.href,
  );
  return (
    <div className="teacher-content-back">
      <BackLink
        fallbackHref={back.href}
        ariaLabel={back.ariaLabel}
        forceFallback
      />
    </div>
  );
}
