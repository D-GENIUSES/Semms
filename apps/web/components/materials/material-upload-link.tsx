"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ScreenActions } from "@/components/shell/screen-bar";
import { materialUploadsApi } from "@/lib/material-uploads";

/** Appears only for an account an administrator has assigned to this course. */
export function MaterialUploadLink({ offeringId }: { offeringId: string }) {
  const access = useQuery({
    queryKey: ["material-upload-access", offeringId],
    queryFn: () => materialUploadsApi.access(offeringId),
    retry: false,
    staleTime: 60_000,
  });
  if (!access.data?.allowed) return null;
  return <ScreenActions><Link href={`/study/courses/${access.data.offering_id}/materials/upload`}>Upload</Link></ScreenActions>;
}
