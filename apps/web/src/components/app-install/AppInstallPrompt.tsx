import { useQueryState } from "nuqs";
import { useState } from "react";
import { useLocation } from "react-router";
import { $api } from "@/api/client";
import { isInstallLink } from "@/utils/mapLink";
import { InstallDialog } from "./InstallDialog";
import {
  createSessionDismissal,
  getStoreUrl,
  shouldShowInstallPrompt,
} from "./installPrompt";

const sessionDismissal = createSessionDismissal(() => window.sessionStorage);

export function AppInstallPrompt({ loginVisible }: { loginVisible: boolean }) {
  const { pathname, search } = useLocation();
  const [src] = useQueryState("src");
  const [dst] = useQueryState("dst");
  // Floor selection mirrors into the URL. Only offer the app for a floor link
  // received by the router, not for a floor selected while viewing the homepage.
  const floor = new URLSearchParams(search).get("floor");
  const { data: buildings } = $api.useQuery("get", "/buildings");
  const [dismissed, setDismissed] = useState(() =>
    sessionDismissal.isDismissed(),
  );
  const storeUrl = getStoreUrl(navigator);

  if (!storeUrl) return null;

  return (
    <InstallDialog
      open={shouldShowInstallPrompt(
        storeUrl,
        isInstallLink(pathname, { src, dst, floor }, buildings),
        dismissed,
        loginVisible,
      )}
      storeUrl={storeUrl}
      onDismiss={() => {
        sessionDismissal.dismiss();
        setDismissed(true);
      }}
    />
  );
}
