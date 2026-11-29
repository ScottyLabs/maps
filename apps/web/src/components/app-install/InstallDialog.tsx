import { useId, useLayoutEffect, useRef } from "react";

export function InstallDialog({
  open,
  storeUrl,
  onDismiss,
}: {
  open: boolean;
  storeUrl: string;
  onDismiss: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const continueRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
      continueRef.current?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      className="m-auto w-[calc(100%-2rem)] max-w-md space-y-4 rounded-lg bg-white p-4 text-black backdrop:bg-black/50"
      onCancel={(event) => {
        event.preventDefault();
        onDismiss();
      }}
    >
      <h2 id={titleId} className="font-bold text-2xl">
        Use CMU Maps in the app
      </h2>
      <p id={descriptionId} className="text-gray-600 text-sm">
        After installing, tap your original link again to open this map in the
        app.
      </p>
      <div className="flex flex-wrap justify-end gap-2">
        <button
          ref={continueRef}
          type="button"
          className="cursor-pointer rounded-md bg-gray-100 p-2 text-sm"
          onClick={onDismiss}
        >
          Continue on web
        </button>
        <a
          href={storeUrl}
          className="rounded-md bg-blue-800 p-2 text-sm text-white"
          onClick={onDismiss}
        >
          Get the app
        </a>
      </div>
    </dialog>
  );
}
