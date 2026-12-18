"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { apiClient } from "@/lib/api-client";
import { getApiErrorMessage } from "@/lib/error-messages";
import toast from "react-hot-toast";

export default function WorkerKioskPin({
  workerId,
  hasPin: initialHasPin,
  pinUpdatedAt: initialPinUpdatedAt,
}: {
  workerId: string;
  hasPin?: boolean;
  pinUpdatedAt?: string | null;
}) {
  const t = useTranslations("workers");
  const tc = useTranslations("common");
  const [hasPin, setHasPin] = useState(initialHasPin ?? false);
  const [pinUpdatedAt, setPinUpdatedAt] = useState(initialPinUpdatedAt);
  const [sendEmail, setSendEmail] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [pin, setPin] = useState<string | null>(null);

  const generatePin = async () => {
    setGenerating(true);
    try {
      const result = await apiClient.generateWorkerPin(workerId, sendEmail);
      setPin(result.pin);
      setHasPin(true);
      setPinUpdatedAt(new Date().toISOString());
    } catch (error) {
      toast.error(getApiErrorMessage(error, t("pinGenerateError")));
    } finally {
      setGenerating(false);
    }
  };

  return (
    <>
      <section className="mt-6 max-w-2xl rounded-lg border border-border bg-card p-6">
        <h2 className="mb-4 text-xl font-semibold text-foreground">{t("pinTitle")}</h2>
        <p className="mb-2 text-sm text-muted-foreground">
          {hasPin ? t("pinConfigured") : t("pinNotConfigured")}
        </p>
        {pinUpdatedAt && (
          <p className="mb-4 text-sm text-muted-foreground">
            {t("pinUpdatedAt", { date: new Date(pinUpdatedAt).toLocaleString() })}
          </p>
        )}
        <label className="mb-4 flex items-center gap-2 text-sm text-foreground">
          <input
            type="checkbox"
            checked={sendEmail}
            onChange={(event) => setSendEmail(event.target.checked)}
            disabled={generating}
            className="h-4 w-4 rounded border-input"
          />
          {t("pinSendEmail")}
        </label>
        <button
          type="button"
          onClick={() => void generatePin()}
          disabled={generating}
          className="rounded-lg bg-accent px-4 py-2 font-medium text-accent-foreground disabled:opacity-50"
        >
          {generating ? t("pinGenerating") : hasPin ? t("pinRegenerate") : t("pinGenerate")}
        </button>
      </section>

      {pin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setPin(null)}>
          <div
            className="w-full max-w-md rounded-lg border border-border bg-card p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="worker-pin-title"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="worker-pin-title" className="mb-3 text-lg font-semibold text-foreground">{t("pinModalTitle")}</h2>
            <p className="mb-4 text-sm text-muted-foreground">{t("pinOneTimeWarning")}</p>
            <code className="block rounded bg-muted p-3 text-center text-2xl font-bold tracking-widest">{pin}</code>
            <button type="button" onClick={() => setPin(null)} className="mt-6 w-full rounded-lg bg-accent px-4 py-2 font-medium text-accent-foreground">
              {tc("close")}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
