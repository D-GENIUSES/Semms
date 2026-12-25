import type { Metadata } from "next";
import { AssignedMaterialUpload } from "@/components/materials/assigned-material-upload";

export const metadata: Metadata = { title: "Upload course material" };

export default async function UploadCourseMaterialPage({ params }: { params: Promise<{ offeringId: string }> }) {
  const { offeringId } = await params;
  return <AssignedMaterialUpload offeringId={offeringId} />;
}
