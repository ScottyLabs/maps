import { expect, test } from "bun:test";
import { Window } from "happy-dom";
import { act, useState } from "react";
import { createRoot } from "react-dom/client";
import { InstallDialog } from "../src/components/app-install/InstallDialog.tsx";
import { storeUrls } from "../src/components/app-install/installPrompt.ts";

test.each(["continue", "escape", "store"])(
  "the labelled dialog yields to login and dismisses through %s",
  (action) => {
    const window = new Window({
      url: "https://cmumaps.com/CUC-222B?floor=CUC-2",
    });
    const previous = Object.getOwnPropertyDescriptors(globalThis);
    Object.assign(globalThis, {
      window,
      document: window.document,
      IS_REACT_ACT_ENVIRONMENT: true,
    });
    const root = createRoot(window.document.body as unknown as HTMLElement);

    function Prompt({ loginVisible }: { loginVisible: boolean }) {
      const [dismissed, setDismissed] = useState(false);
      return (
        <InstallDialog
          open={!loginVisible && !dismissed}
          storeUrl={storeUrls.ios}
          onDismiss={() => setDismissed(true)}
        />
      );
    }

    try {
      act(() => root.render(<Prompt loginVisible={true} />));
      const dialog = window.document.querySelector("dialog")!;
      expect(dialog.open).toBe(false);
      act(() => root.render(<Prompt loginVisible={false} />));
      expect(dialog.open).toBe(true);
      const title = dialog.getAttribute("aria-labelledby")!;
      expect(window.document.getElementById(title)?.textContent).toBe(
        "Use CMU Maps in the app",
      );
      const continueButton = dialog.querySelector("button")!;
      const storeLink = dialog.querySelector("a")!;
      expect(window.document.activeElement).toBe(continueButton);
      expect(storeLink.getAttribute("href")).toBe(storeUrls.ios);
      act(() => root.render(<Prompt loginVisible={true} />));
      expect(dialog.open).toBe(false);
      act(() => root.render(<Prompt loginVisible={false} />));
      expect(dialog.open).toBe(true);
      act(() => {
        if (action === "continue") continueButton.click();
        if (action === "escape")
          dialog.dispatchEvent(
            new window.Event("cancel", { cancelable: true }),
          );
        if (action === "store") {
          storeLink.addEventListener("click", (event) =>
            event.preventDefault(),
          );
          storeLink.click();
        }
      });
      expect(dialog.open).toBe(false);
      expect(window.location.href).toBe(
        "https://cmumaps.com/CUC-222B?floor=CUC-2",
      );
    } finally {
      act(() => root.unmount());
      for (const key of ["window", "document", "IS_REACT_ACT_ENVIRONMENT"]) {
        const descriptor = previous[key];
        if (descriptor) Object.defineProperty(globalThis, key, descriptor);
        else Reflect.deleteProperty(globalThis, key);
      }
      void window.happyDOM.close();
    }
  },
);
