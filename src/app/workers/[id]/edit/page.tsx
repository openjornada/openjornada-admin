"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter, useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import AppWrapper from "@/components/AppWrapper";
import Link from "next/link";
import { apiClient, type Worker, type Company, type SmsMessage, type SmsCredits } from "@/lib/api-client";
import toast from "react-hot-toast";
import { getApiErrorMessage } from "@/lib/error-messages";
import { AiOutlineArrowLeft, AiOutlineMessage } from "react-icons/ai";
import SmsHistoryTable from "@/components/sms/SmsHistoryTable";
import WorkerKioskPin from "@/components/workers/WorkerKioskPin";

export default function EditWorkerPage() {
  const t = useTranslations("workers");
  const tc = useTranslations("common");
  const router = useRouter();
  const params = useParams();
  const workerId = params.id as string;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadingCompanies, setLoadingCompanies] = useState(true);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [selectedCompanies, setSelectedCompanies] = useState<string[]>([]);
  const [workerPin, setWorkerPin] = useState<{ has_pin?: boolean; pin_updated_at?: string | null }>({});
  const [formData, setFormData] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone_number: "",
    id_number: "",
    password: "", // Optional, only if changing password
  });

  // SMS state
  const [smsEnabled, setSmsEnabled] = useState(true);
  const [recentSmsMessages, setRecentSmsMessages] = useState<SmsMessage[]>([]);
  const [loadingSms, setLoadingSms] = useState(true);
  const [smsCredits, setSmsCredits] = useState<SmsCredits | null>(null);
  const [showSmsModal, setShowSmsModal] = useState(false);
  const [smsText, setSmsText] = useState("");
  const [sendingSms, setSendingSms] = useState(false);

  const smsModalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (showSmsModal) smsModalRef.current?.focus();
  }, [showSmsModal]);

  const loadCompanies = async () => {
    try {
      const data = await apiClient.getCompanies();
      setCompanies(data);
    } catch (error) {
      console.error("Error loading companies:", error);
      toast.error(getApiErrorMessage(error, t("companiesLoadError")));
    } finally {
      setLoadingCompanies(false);
    }
  };

  const loadWorker = async () => {
    try {
      const worker: Worker = await apiClient.getWorker(workerId);
      setFormData({
        first_name: worker.first_name,
        last_name: worker.last_name,
        email: worker.email,
        phone_number: worker.phone_number,
        id_number: worker.id_number,
        password: "",
      });
      setSelectedCompanies(worker.company_ids || []);
      setSmsEnabled(worker.sms_config?.sms_enabled ?? true);
      setWorkerPin({ has_pin: worker.has_pin, pin_updated_at: worker.pin_updated_at });
    } catch (error) {
      console.error("Error loading worker:", error);
      toast.error(getApiErrorMessage(error, t("loadError")));
      router.push("/workers");
    } finally {
      setLoading(false);
    }
  };

  const loadSmsHistory = async () => {
    setLoadingSms(true);
    try {
      const data = await apiClient.getSmsHistory({ worker_id: workerId, limit: 5 });
      setRecentSmsMessages(data.messages);
    } catch (error) {
      console.error("Error loading SMS history:", error);
      // Non-critical, don't show toast
    } finally {
      setLoadingSms(false);
    }
  };

  const loadSmsCredits = async () => {
    try {
      const data = await apiClient.getSmsCredits();
      setSmsCredits(data);
    } catch (error) {
      console.error("Error loading SMS credits:", error);
    }
  };

  const handleSendSms = async () => {
    if (!smsText.trim()) return;
    setSendingSms(true);
    try {
      const result = await apiClient.sendWorkerSms(workerId, { message: smsText.trim() });
      if (result.success) {
        toast.success(t("smsSent"));
        setShowSmsModal(false);
        setSmsText("");
        loadSmsHistory();
      } else {
        toast.error(result.error_message || t("smsSendError"));
      }
    } catch (error) {
      console.error("Error sending SMS:", error);
      toast.error(getApiErrorMessage(error, t("smsSendError")));
    } finally {
      setSendingSms(false);
    }
  };

  useEffect(() => {
    // TODO: migrar a hook de datos (fetch-on-mount)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadCompanies();
    loadWorker();
    loadSmsHistory();
    loadSmsCredits();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workerId]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const toggleCompany = (companyId: string) => {
    setSelectedCompanies((prev) =>
      prev.includes(companyId)
        ? prev.filter((id) => id !== companyId)
        : [...prev, companyId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (!formData.first_name || !formData.last_name || !formData.email || !formData.id_number) {
      toast.error(t("requiredFields"));
      return;
    }

    if (selectedCompanies.length === 0) {
      toast.error(t("needCompany"));
      return;
    }

    setSaving(true);

    try {
      // Only send password if it was changed
      const updateData = {
        first_name: formData.first_name,
        last_name: formData.last_name,
        email: formData.email,
        phone_number: formData.phone_number,
        id_number: formData.id_number,
        company_ids: selectedCompanies,
        sms_enabled: smsEnabled,
        ...(formData.password && { password: formData.password }),
      };

      await apiClient.updateWorker(workerId, updateData);
      toast.success(t("updated"));
      router.push("/workers");
    } catch (error) {
      console.error("Error updating worker:", error);
      toast.error(getApiErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <AppWrapper>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-accent mx-auto mb-4"></div>
            <p className="text-muted-foreground">{t("loading")}</p>
          </div>
        </div>
      </AppWrapper>
    );
  }

  return (
    <AppWrapper>
      <div>
        {/* Header */}
        <div className="mb-6">
          <Link href="/workers" className="inline-flex items-center gap-2 text-accent hover:underline mb-4">
            <AiOutlineArrowLeft />
            <span>{t("backToList")}</span>
          </Link>
          <h1 className="text-3xl font-bold text-foreground">{t("editTitle")}</h1>
          <p className="text-muted-foreground">{t("editSubtitle")}</p>
        </div>

        {/* Form */}
        <div className="bg-card border border-border rounded-lg p-6 max-w-2xl">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label htmlFor="first_name" className="block text-sm font-medium text-foreground mb-2">
                  {t("firstName")} <span className="text-destructive">*</span>
                </label>
                <input
                  type="text"
                  id="first_name"
                  name="first_name"
                  value={formData.first_name}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-input bg-background rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                  required
                />
              </div>

              <div>
                <label htmlFor="last_name" className="block text-sm font-medium text-foreground mb-2">
                  {t("lastName")} <span className="text-destructive">*</span>
                </label>
                <input
                  type="text"
                  id="last_name"
                  name="last_name"
                  value={formData.last_name}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-input bg-background rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="id_number" className="block text-sm font-medium text-foreground mb-2">
                {tc("dniNie")} <span className="text-destructive">*</span>
              </label>
              <input
                type="text"
                id="id_number"
                name="id_number"
                value={formData.id_number}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-input bg-background rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                required
              />
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-foreground mb-2">
                {tc("email")} <span className="text-destructive">*</span>
              </label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-input bg-background rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                required
              />
            </div>

            <div>
              <label htmlFor="phone_number" className="block text-sm font-medium text-foreground mb-2">
                {tc("phone")}
              </label>
              <input
                type="tel"
                id="phone_number"
                name="phone_number"
                value={formData.phone_number}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-input bg-background rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                {t("companies")} <span className="text-destructive">*</span>
              </label>
              {loadingCompanies ? (
                <div className="text-sm text-muted-foreground">{t("companiesLoading")}</div>
              ) : companies.length === 0 ? (
                <div className="text-sm text-muted-foreground">
                  {t("companiesEmpty")}{" "}
                  <Link href="/companies/new" className="text-accent hover:underline">
                    {t("companiesEmptyCreate")}
                  </Link>
                </div>
              ) : (
                <>
                  <div className="border border-input bg-background rounded-lg p-3 max-h-48 overflow-y-auto space-y-2">
                    {companies.map((company) => (
                      <label
                        key={company.id}
                        className="flex items-center gap-2 cursor-pointer hover:bg-muted/50 p-2 rounded transition-colors"
                      >
                        <input
                          type="checkbox"
                          checked={selectedCompanies.includes(company.id)}
                          onChange={() => toggleCompany(company.id)}
                          className="w-4 h-4 text-accent border-input rounded focus:ring-2 focus:ring-accent"
                        />
                        <span className="text-sm text-foreground">{company.name}</span>
                      </label>
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {t("companiesHelp", { count: selectedCompanies.length })}
                  </p>
                </>
              )}
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-foreground mb-2">
                {t("newPasswordOptional")}
              </label>
              <input
                type="password"
                id="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-input bg-background rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                placeholder={t("keepPasswordPlaceholder")}
                minLength={8}
              />
              <p className="text-xs text-muted-foreground mt-1">
                {t("passwordOnlyIfChange")}
              </p>
            </div>

            {/* SMS toggle — last field inside the form */}
            <div className="border-t border-border pt-4">
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="sms_enabled"
                  checked={smsEnabled}
                  onChange={(e) => setSmsEnabled(e.target.checked)}
                  className="w-5 h-5 rounded border-input text-accent focus:ring-accent"
                  disabled={saving}
                />
                <label htmlFor="sms_enabled" className="text-sm font-medium text-foreground">
                  {t("smsEnabledLabel")}
                </label>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {t("smsEnabledHelp")}
              </p>
            </div>

            <div className="flex gap-4 pt-4">
              <button
                type="submit"
                disabled={saving}
                className="flex-1 bg-accent text-accent-foreground py-2 px-4 rounded-lg font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving ? tc("saving") : tc("save")}
              </button>
              <Link
                href="/workers"
                className="flex-1 bg-secondary text-secondary-foreground py-2 px-4 rounded-lg font-medium hover:opacity-90 transition-opacity text-center"
              >
                {tc("cancel")}
              </Link>
            </div>
          </form>
        </div>

        <WorkerKioskPin
          key={workerId}
          workerId={workerId}
          hasPin={workerPin.has_pin}
          pinUpdatedAt={workerPin.pin_updated_at}
        />

        {/* SMS Card */}
        <div className="bg-card border border-border rounded-lg p-6 max-w-2xl mt-6">
          <h2 className="text-xl font-semibold text-foreground mb-4 flex items-center gap-2">
            <AiOutlineMessage className="text-accent" />
            {t("smsCardTitle")}
          </h2>

          <div className="space-y-4">
            {/* Send SMS button */}
            {smsCredits?.provider_enabled && (smsCredits.unlimited || (smsCredits.balance != null && smsCredits.balance > 0)) && formData.phone_number && (
              <button
                type="button"
                onClick={() => setShowSmsModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-secondary text-secondary-foreground rounded-lg font-medium hover:opacity-90 transition-opacity text-sm"
              >
                <AiOutlineMessage />
                {t("sendSms")}
              </button>
            )}

            {/* Recent SMS mini-table */}
            <div className="border-t border-border pt-4">
              <h3 className="text-sm font-semibold text-foreground mb-3">{t("lastSms")}</h3>
              <div className="border border-border rounded-lg overflow-hidden">
                {loadingSms ? (
                  <div className="p-6 text-center">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-accent mx-auto mb-2"></div>
                    <p className="text-sm text-muted-foreground">{tc("loading")}</p>
                  </div>
                ) : (
                  <SmsHistoryTable
                    messages={recentSmsMessages}
                    compact={true}
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* SMS Send Modal */}
      {showSmsModal && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          onClick={() => { if (!sendingSms) { setShowSmsModal(false); setSmsText(""); } }}
        >
          <div
            className="bg-card border border-border rounded-lg p-6 w-full max-w-md"
            role="dialog"
            aria-modal="true"
            aria-labelledby="sms-modal-title"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => { if (e.key === "Escape" && !sendingSms) { setShowSmsModal(false); setSmsText(""); } }}
            tabIndex={-1}
            ref={smsModalRef}
          >
            <h3 id="sms-modal-title" className="text-lg font-semibold text-foreground mb-4">
              {t("smsModalTitle", { name: `${formData.first_name} ${formData.last_name}` })}
            </h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-1">
                  {t("smsDestPhone")}
                </label>
                <p className="text-sm text-foreground">{formData.phone_number}</p>
              </div>

              <div>
                <label htmlFor="sms_text" className="block text-sm font-medium text-foreground mb-1">
                  {t("smsMessageLabel")}
                </label>
                <textarea
                  id="sms_text"
                  value={smsText}
                  onChange={(e) => setSmsText(e.target.value)}
                  maxLength={480}
                  rows={4}
                  className="w-full px-4 py-2 border border-input bg-background rounded-lg focus:outline-none focus:ring-2 focus:ring-accent resize-none"
                  placeholder={t("smsMessagePlaceholder")}
                  disabled={sendingSms}
                />
                <p className="text-xs text-muted-foreground mt-1 text-right">
                  {smsText.length}/480
                </p>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                type="button"
                onClick={() => { setShowSmsModal(false); setSmsText(""); }}
                disabled={sendingSms}
                className="flex-1 px-4 py-2 bg-secondary text-secondary-foreground rounded-lg font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                {tc("cancel")}
              </button>
              <button
                type="button"
                onClick={handleSendSms}
                disabled={!smsText.trim() || sendingSms}
                className="flex-1 px-4 py-2 bg-accent text-accent-foreground rounded-lg font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {sendingSms ? t("smsSending") : t("smsSend")}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppWrapper>
  );
}
