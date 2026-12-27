import { useEffect, useRef, useState, type UIEvent } from "react";
import Alert from "../../components/ui/Alert";
import Button from "../../components/ui/Button";

// Placeholder text: launch se pehle asli Terms lawyer se likhwana
const SECTIONS = [
  [
    "1. Age limit",
    "FocusNest is only available for adults aged 18 and above. Please confirm that you have entered the correct date of birth.",
  ],
  [
    "2. Your account",
    "Keep your password and security answers secure. It's your responsibility to protect your account information.",
  ],
  [
    "3. Room rules",
    "FocusNest is a tool to help you focus. Don't use it for cheating, plagiarism, or any other unethical activities.",
  ],
  [
    "4. AI helper",
    "FocusNest's AI helper is a tool to assist you in your studies. It may not always provide accurate information, so use it responsibly and verify any information it provides.",
  ],
  [
    "5. Your data",
    "[PRIVACY POLICY ] We only collect necessary data and you can delete your account at any time.",
  ],
  [
    "6. Changes to Terms",
    "We may update these Terms from time to time. Significant changes will be communicated to you.",
  ],
  [
    "7. Contact",
    "[SUPPORT EMAIL] If you have any questions or concerns about these Terms, please contact us at",
  ],
] as const;

interface TermsModalProps {
  open: boolean;
  loading: boolean;
  error: string | null;
  onClose: () => void;
  onAccept: () => void;
}

export default function TermsModal({
  open,
  loading,
  error,
  onClose,
  onAccept,
}: TermsModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [scrolledToEnd, setScrolledToEnd] = useState(false);
  const [agreed, setAgreed] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      setScrolledToEnd(false);
      setAgreed(false);
      dialog.showModal();
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const checkScroll = (element: HTMLElement) => {
    if (element.scrollTop + element.clientHeight >= element.scrollHeight - 8) {
      setScrolledToEnd(true);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="terms-title"
      onClose={onClose}
      className="m-auto w-[min(34rem,calc(100%-2rem))] rounded-card border border-line bg-card p-0 text-ink backdrop:bg-black/50"
    >
      <div className="flex flex-col gap-4 p-6">
        <h2 id="terms-title" className="text-xl font-semibold">
          Terms and Conditions
        </h2>

        <div
          role="region"
          aria-label="Terms and Conditions text"
          tabIndex={0}
          ref={(element) => {
            if (element && open) checkScroll(element);
          }}
          onScroll={(event: UIEvent<HTMLDivElement>) =>
            checkScroll(event.currentTarget)
          }
          className="h-64 overflow-y-scroll rounded-button border border-line p-3 text-sm text-muted"
        >
          {SECTIONS.map(([title, body]) => (
            <section key={title} className="mb-4">
              <h3 className="font-medium text-ink">{title}</h3>
              <p>{body}</p>
            </section>
          ))}
        </div>

        {!scrolledToEnd && (
          <p className="text-xs text-muted">
            Scroll to the end to agree to the terms.
          </p>
        )}

        <label className="flex items-center gap-3 text-sm">
          <input
            type="checkbox"
            checked={agreed}
            disabled={!scrolledToEnd}
            onChange={(event) => setAgreed(event.target.checked)}
            className="h-6 w-6"
          />
          I have read and agree to the terms
        </label>

        {error && <Alert variant="error">{error}</Alert>}

        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            onClick={onAccept}
            disabled={!agreed}
            loading={loading}
            loadingText="Submitting..."
          >
            Submit
          </Button>
        </div>
      </div>
    </dialog>
  );
}
