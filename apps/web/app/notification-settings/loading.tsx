import { StandaloneScreen } from "@/components/shell/screen-bar";
import { Screen } from "@/components/ui/list";
import { LoadingState } from "@/components/ui/states";

export default function Loading() {
  return <StandaloneScreen title="Notifications" back="/home">
    <Screen narrow><LoadingState variant="notifications" label="Loading notifications…" /></Screen>
  </StandaloneScreen>;
}
