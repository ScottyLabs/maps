import { getSelectorsByUserAgent } from "react-device-detect";

const DISMISSAL_KEY = "cmumaps:app-install-dismissed:v1";

export const storeUrls = {
  ios: "https://apps.apple.com/app/id6839466073",
  android:
    "https://play.google.com/store/apps/details?id=org.scottylabs.cmumaps",
};

export function getStoreUrl(device: {
  userAgent: string;
  platform: string;
  maxTouchPoints: number;
}) {
  const { isAndroid, isIOS, isMobile } = getSelectorsByUserAgent(
    device.userAgent,
  );
  // iPadOS can present a desktop Safari user agent.
  if (isIOS || (device.platform === "MacIntel" && device.maxTouchPoints > 1)) {
    return storeUrls.ios;
  }
  return isMobile && isAndroid ? storeUrls.android : null;
}

export function createSessionDismissal(
  getStorage: () => Pick<Storage, "getItem" | "setItem">,
) {
  let dismissed = false;

  return {
    isDismissed() {
      if (dismissed) return true;
      try {
        return getStorage().getItem(DISMISSAL_KEY) === "1";
      } catch {
        return false;
      }
    },
    dismiss() {
      dismissed = true;
      try {
        getStorage().setItem(DISMISSAL_KEY, "1");
      } catch {
        // The current page still remembers the dismissal.
      }
    },
  };
}

export function shouldShowInstallPrompt(
  storeUrl: string | null,
  eligible: boolean,
  dismissed: boolean,
  loginVisible: boolean,
) {
  return Boolean(storeUrl && eligible && !dismissed && !loginVisible);
}
