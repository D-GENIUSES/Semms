"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useProfile } from "@semms/api/react";
import { ScreenBar } from "@/components/shell/screen-bar";
import { Group, Screen } from "@/components/ui/list";
import { ErrorState, LoadingState } from "@/components/ui/states";
import { AcademicProfileForm } from "./academic-profile-form";
import { RegistrationAcademicForm } from "./registration-academic-form";
import { ChangeLimitNotice } from "./change-limit-notice";

export function AcademicProfileStep({ changeRequested }: { changeRequested: boolean }) {
  const router = useRouter();
  const profile = useProfile();
  const [completed, setCompleted] = useState(false);
  const academic = profile.data?.academic ?? null;
  const changeMode = changeRequested && academic !== null;
  const skip = !changeRequested && academic !== null && !completed;

  useEffect(() => {
    if (skip) router.replace("/onboarding/courses");
  }, [skip, router]);

  if (profile.isError) return <ErrorState error={profile.error} onRetry={() => void profile.refetch()} />;
  if (profile.isPending || skip || completed) return <LoadingState variant="form" label="Loading your profile…" />;

  const bar = <ScreenBar title={changeMode ? "Change academic details" : "Your studies"} back={changeMode ? "/profile" : null} />;

  if (changeMode && academic?.self_change_used_this_period) {
    return <Screen narrow>{bar}<Group padded><ChangeLimitNotice /></Group></Screen>;
  }

  return (
    <Screen narrow>
      {bar}
      <Group title={changeMode ? undefined : "Where do you study?"} note={changeMode ? undefined : "We use this to load the right courses. You can change it later in Profile."} padded={changeMode}>
        <div className={changeMode ? undefined : "group-body"}>
          {changeMode ? <AcademicProfileForm
            profile={profile.data}
            changeMode={changeMode}
            onCompleted={() => {
              setCompleted(true);
              router.push(changeMode ? "/profile" : "/onboarding/courses");
            }}
          /> : <RegistrationAcademicForm profile={profile.data} onCompleted={(hasCatalogueProfile = true) => {
            setCompleted(true);
            router.push(hasCatalogueProfile ? "/onboarding/courses" : "/home");
          }} />}
        </div>
      </Group>
    </Screen>
  );
}
