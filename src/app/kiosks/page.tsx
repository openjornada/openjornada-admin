"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import AppWrapper from "@/components/AppWrapper";
import { apiClient, type Company, type KioskDevice } from "@/lib/api-client";
import { getApiErrorMessage } from "@/lib/error-messages";
import toast from "react-hot-toast";

export default function KiosksPage() {
  const t = useTranslations("kiosks");
  const tc = useTranslations("common");
  const [devices, setDevices] = useState<KioskDevice[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [companyId, setCompanyId] = useState("");
  const [saving, setSaving] = useState(false);
  const [workingId, setWorkingId] = useState<string | null>(null);
  const [activationCode, setActivationCode] = useState<string | null>(null);

  const loadPage = async () => {
    try {
      const [deviceList, companyList] = await Promise.all([
        apiClient.getKioskDevices(),
        apiClient.getCompanies(),
      ]);
      setDevices(deviceList);
      setCompanies(companyList);
    } catch (error) {
      toast.error(getApiErrorMessage(error, t("loadError")));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Load server data once on mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadPage();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim() || !companyId) return;
    setSaving(true);
    try {
      const created = await apiClient.createKioskDevice({
        name: name.trim(),
        company_id: companyId,
      });
      const { activation_code, ...device } = created;
      setDevices((current) => [device, ...current]);
      setActivationCode(activation_code);
      setShowCreate(false);
      setName("");
      setCompanyId("");
    } catch (error) {
      toast.error(getApiErrorMessage(error, t("createError")));
    } finally {
      setSaving(false);
    }
  };

  const handleRegenerate = async (device: KioskDevice) => {
    if (!window.confirm(t("confirmRegenerate", { name: device.name }))) return;
    setWorkingId(device.id);
    try {
      const result = await apiClient.regenerateKioskActivationCode(device.id);
      setActivationCode(result.activation_code);
      await loadPage();
    } catch (error) {
      toast.error(getApiErrorMessage(error, t("actionError")));
    } finally {
      setWorkingId(null);
    }
  };

  const handleRevoke = async (device: KioskDevice) => {
    if (!window.confirm(t("confirmRevoke", { name: device.name }))) return;
    setWorkingId(device.id);
    try {
      await apiClient.revokeKioskDevice(device.id);
      setDevices((current) =>
        current.map((item) => item.id === device.id ? { ...item, status: "revoked" } : item)
      );
      toast.success(t("revoked"));
    } catch (error) {
      toast.error(getApiErrorMessage(error, t("actionError")));
    } finally {
      setWorkingId(null);
    }
  };

  const handleDelete = async (device: KioskDevice) => {
    if (!window.confirm(t("confirmDelete", { name: device.name }))) return;
    setWorkingId(device.id);
    try {
      await apiClient.deleteKioskDevice(device.id);
      setDevices((current) => current.filter((item) => item.id !== device.id));
      toast.success(t("deleted"));
    } catch (error) {
      toast.error(getApiErrorMessage(error, t("actionError")));
    } finally {
      setWorkingId(null);
    }
  };

  const companyName = (device: KioskDevice) =>
    device.company_name ?? companies.find((company) => company.id === device.company_id)?.name ?? tc("notAvailable");
  const formatDate = (date?: string | null) =>
    date ? new Date(date).toLocaleString() : tc("notAvailable");
  const kioskUrl = typeof window === "undefined"
    ? "/trabajadores/kiosk"
    : `${window.location.origin}/trabajadores/kiosk`;

  return (
    <AppWrapper>
      <div>
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">{t("title")}</h1>
            <p className="text-muted-foreground">{t("subtitle")}</p>
          </div>
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="rounded-lg bg-accent px-4 py-2 font-medium text-accent-foreground hover:opacity-90"
          >
            {t("new")}
          </button>
        </div>

        <div className="overflow-hidden rounded-lg border border-border bg-card">
          {loading ? (
            <p className="p-8 text-center text-muted-foreground">{tc("loading")}</p>
          ) : devices.length === 0 ? (
            <p className="p-8 text-center text-muted-foreground">{t("empty")}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-muted">
                  <tr>
                    {["name", "company", "status", "lastActivity", "creator", "actions"].map((key) => (
                      <th key={key} className="px-4 py-3 text-left text-xs font-medium uppercase text-muted-foreground">
                        {t(key)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {devices.map((device) => (
                    <tr key={device.id}>
                      <td className="px-4 py-3 text-sm font-medium text-foreground">{device.name}</td>
                      <td className="px-4 py-3 text-sm text-muted-foreground">{companyName(device)}</td>
                      <td className="px-4 py-3 text-sm text-foreground">{t(`states.${device.status}`)}</td>
                      <td className="px-4 py-3 text-sm text-muted-foreground">{formatDate(device.last_seen_at)}</td>
                      <td className="px-4 py-3 text-sm text-muted-foreground">{device.created_by || tc("notAvailable")}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => void handleRegenerate(device)}
                            disabled={workingId === device.id || device.status === "revoked"}
                            className="text-sm text-accent hover:underline disabled:opacity-50"
                          >
                            {t("regenerateCode")}
                          </button>
                          {device.status !== "revoked" && (
                            <button
                              type="button"
                              onClick={() => void handleRevoke(device)}
                              disabled={workingId === device.id}
                              className="text-sm text-destructive hover:underline disabled:opacity-50"
                            >
                              {t("revoke")}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void handleDelete(device)}
                            disabled={workingId === device.id}
                            className="text-sm text-destructive hover:underline disabled:opacity-50"
                          >
                            {tc("delete")}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => !saving && setShowCreate(false)}>
          <form
            className="w-full max-w-md rounded-lg border border-border bg-card p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-kiosk-title"
            onClick={(event) => event.stopPropagation()}
            onSubmit={handleCreate}
          >
            <h2 id="create-kiosk-title" className="mb-5 text-lg font-semibold text-foreground">{t("createTitle")}</h2>
            <div className="space-y-4">
              <div>
                <label htmlFor="kiosk-name" className="mb-1 block text-sm font-medium text-foreground">{t("name")}</label>
                <input
                  id="kiosk-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  required
                  className="w-full rounded-lg border border-input bg-background px-3 py-2"
                />
              </div>
              <div>
                <label htmlFor="kiosk-company" className="mb-1 block text-sm font-medium text-foreground">{t("company")}</label>
                <select
                  id="kiosk-company"
                  value={companyId}
                  onChange={(event) => setCompanyId(event.target.value)}
                  required
                  className="w-full rounded-lg border border-input bg-background px-3 py-2"
                >
                  <option value="">{t("selectCompany")}</option>
                  {companies.map((company) => <option key={company.id} value={company.id}>{company.name}</option>)}
                </select>
              </div>
            </div>
            <div className="mt-6 flex gap-3">
              <button type="button" onClick={() => setShowCreate(false)} disabled={saving} className="flex-1 rounded-lg bg-secondary px-4 py-2 text-secondary-foreground">
                {tc("cancel")}
              </button>
              <button type="submit" disabled={saving || !companies.length} className="flex-1 rounded-lg bg-accent px-4 py-2 font-medium text-accent-foreground disabled:opacity-50">
                {saving ? tc("saving") : tc("create")}
              </button>
            </div>
          </form>
        </div>
      )}

      {activationCode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setActivationCode(null)}>
          <div
            className="w-full max-w-md rounded-lg border border-border bg-card p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="activation-code-title"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="activation-code-title" className="mb-3 text-lg font-semibold text-foreground">{t("activationTitle")}</h2>
            <p className="mb-4 text-sm text-muted-foreground">{t("activationWarning")}</p>
            <p className="mb-2 text-sm font-medium text-foreground">{t("activationCode")}</p>
            <code className="block rounded bg-muted p-3 text-center text-2xl font-bold tracking-widest">{activationCode}</code>
            <p className="mb-1 mt-4 text-sm font-medium text-foreground">{t("kioskUrl")}</p>
            <a href={kioskUrl} target="_blank" rel="noreferrer" className="break-all text-sm text-accent underline">{kioskUrl}</a>
            <button type="button" onClick={() => setActivationCode(null)} className="mt-6 w-full rounded-lg bg-accent px-4 py-2 font-medium text-accent-foreground">
              {tc("close")}
            </button>
          </div>
        </div>
      )}
    </AppWrapper>
  );
}
