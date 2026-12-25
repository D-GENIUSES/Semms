import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getServerApi, getServerSupabase } from "@/lib/supabase/server";
import { isApiError } from "@semms/api";
import { ProfilePhotoEditor } from "@/components/profile/profile-photo-editor";
import { StandaloneScreen } from "@/components/shell/screen-bar";
import { Group, Screen } from "@/components/ui/list";
import { ServiceUnavailable } from "@/components/service-unavailable";

export const metadata: Metadata = { title: "Profile photo", robots: { index: false, follow: false } };
export default async function ProfilePhotoPage() {
  const { data, error } = await (await getServerSupabase()).auth.getUser();
  if (error || !data.user) redirect("/sign-in?next=%2Faccount%2Fphoto");
  let profile;
  try { profile = await (await getServerApi()).getMyProfile(); }
  catch (error) {
    if (isApiError(error, "FORBIDDEN")) redirect("/auth/deactivated");
    return <ServiceUnavailable reference="SA-PROFILE-PHOTO" message="Your account could not be loaded. Please try again." />;
  }
  return <StandaloneScreen title="Profile photo" back="/auth/continue"><Screen narrow><Group padded><ProfilePhotoEditor profile={profile} /></Group></Screen></StandaloneScreen>;
}
