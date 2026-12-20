"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "next-intl";
import AppWrapper from "@/components/AppWrapper";
import SubscriptionSettings from "@/components/SubscriptionSettings";
import { apiClient } from "@/lib/api-client";
import type { Settings, BackupConfigInput, BackupSchedule } from "@/lib/api-client";
import toast from "react-hot-toast";
import { getApiErrorMessage } from "@/lib/error-messages";
import { AiOutlineSetting, AiOutlineCloudServer, AiOutlineDatabase, AiOutlineUpload } from "react-icons/ai";
import Link from "next/link";

const DEFAULT_S3_PREFIX = "backups";

export default function SettingsPage() {
  const t = useTranslations("settings");
  const tc = useTranslations("common");
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingBackup, setSavingBackup] = useState(false);
  const [testingConnection, setTestingConnection] = useState(false);

  // General settings form
  const [formData, setFormData] = useState({
    contact_email: ""
  });

  // Backup settings form
  const [backupForm, setBackupForm] = useState<{
    enabled: boolean;
    frequency: "daily" | "weekly" | "monthly";
    time: string;
    day_of_week: number;
    day_of_month: number;
    retention_days: number;
    storage_type: "s3" | "sftp" | "local";
    // S3
    s3_endpoint_url: string;
    s3_bucket_name: string;
    s3_prefix: string;
    s3_access_key_id: string;
    s3_secret_access_key: string;
    s3_region: string;
    // SFTP
    sftp_host: string;
    sftp_port: number;
    sftp_username: string;
    sftp_password: string;
    sftp_remote_path: string;
    // Local
    local_path: string;
  }>({
    enabled: false,
    frequency: "daily",
    time: "00:00",
    day_of_week: 0,
    day_of_month: 1,
    retention_days: 730,
    storage_type: "local",
    s3_endpoint_url: "",
    s3_bucket_name: "",
    s3_prefix: DEFAULT_S3_PREFIX,
    s3_access_key_id: "",
    s3_secret_access_key: "",
    s3_region: "us-west-004",
    sftp_host: "",
    sftp_port: 22,
    sftp_username: "",
    sftp_password: "",
    sftp_remote_path: "/backups/openjornada/",
    local_path: "/app/backups"
  });

  // Load settings on mount
  useEffect(() => {
    // TODO: migrar a hook de datos (fetch-on-mount)
    // eslint-disable-next-line react-hooks/immutability
    fetchSettings();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const data = await apiClient.getSettings();
      setSettings(data);
      setFormData({
        contact_email: data.contact_email
      });

      // Load backup config if exists
      if (data.backup_config) {
        const bc = data.backup_config;
        setBackupForm(prev => ({
          ...prev,
          enabled: bc.enabled,
          frequency: bc.schedule?.frequency || "daily",
          time: bc.schedule?.time || "00:00",
          day_of_week: bc.schedule?.day_of_week ?? 0,
          day_of_month: bc.schedule?.day_of_month ?? 1,
          retention_days: bc.retention_days,
          storage_type: bc.storage_type,
          s3_endpoint_url: bc.s3_endpoint || "",
          s3_bucket_name: bc.s3_bucket || "",
          s3_prefix: bc.s3_prefix ?? DEFAULT_S3_PREFIX,
          sftp_host: bc.sftp_host || "",
          sftp_remote_path: bc.sftp_path || "/backups/openjornada/",
          local_path: bc.local_path || "/app/backups"
        }));
      }
    } catch (error) {
      console.error("Error fetching settings:", error);
      toast.error(getApiErrorMessage(error, t("loadError")));
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleBackupChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setBackupForm(prev => ({
      ...prev,
      [name]: type === "checkbox" ? (e.target as HTMLInputElement).checked :
              type === "number" ? parseInt(value) || 0 : value
    }));
  };

  const isValidEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const trimmedData = {
      contact_email: formData.contact_email.trim()
    };

    if (!trimmedData.contact_email || !isValidEmail(trimmedData.contact_email)) {
      toast.error(t("invalidContactEmail"));
      return;
    }

    setSaving(true);

    try {
      const updatedSettings = await apiClient.updateSettings(trimmedData);
      setSettings(updatedSettings);
      setFormData({
        contact_email: updatedSettings.contact_email
      });
      toast.success(t("saved"));
    } catch (error) {
      console.error("Error updating settings:", error);
      toast.error(getApiErrorMessage(error, t("saveError")));
    } finally {
      setSaving(false);
    }
  };

  const handleBackupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingBackup(true);

    try {
      const schedule: BackupSchedule = {
        frequency: backupForm.frequency,
        time: backupForm.time,
        day_of_week: backupForm.day_of_week,
        day_of_month: backupForm.day_of_month
      };

      const backupConfig: BackupConfigInput = {
        enabled: backupForm.enabled,
        schedule: schedule,
        retention_days: backupForm.retention_days,
        storage_type: backupForm.storage_type
      };

      // Add storage-specific config
      if (backupForm.storage_type === "s3" && backupForm.s3_access_key_id) {
        backupConfig.s3_config = {
          endpoint_url: backupForm.s3_endpoint_url,
          bucket_name: backupForm.s3_bucket_name,
          prefix: backupForm.s3_prefix,
          access_key_id: backupForm.s3_access_key_id,
          secret_access_key: backupForm.s3_secret_access_key,
          region: backupForm.s3_region
        };
      } else if (
        backupForm.storage_type === "s3" &&
        settings?.backup_config?.s3_configured &&
        backupForm.s3_prefix !== (settings.backup_config.s3_prefix ?? DEFAULT_S3_PREFIX)
      ) {
        backupConfig.s3_config = { prefix: backupForm.s3_prefix };
      }

      if (backupForm.storage_type === "sftp" && backupForm.sftp_password) {
        backupConfig.sftp_config = {
          host: backupForm.sftp_host,
          port: backupForm.sftp_port,
          username: backupForm.sftp_username,
          password: backupForm.sftp_password,
          remote_path: backupForm.sftp_remote_path
        };
      }

      if (backupForm.storage_type === "local") {
        backupConfig.local_config = {
          path: backupForm.local_path
        };
      }

      const updatedSettings = await apiClient.updateSettings({ backup_config: backupConfig });
      setSettings(updatedSettings);
      const prefix = updatedSettings.backup_config?.s3_prefix;
      if (backupConfig.s3_config && prefix != null) {
        setBackupForm(prev => ({ ...prev, s3_prefix: prefix }));
      }
      toast.success(t("backupSaved"));
    } catch (error) {
      console.error("Error updating backup settings:", error);
      toast.error(getApiErrorMessage(error, t("backupSaveError")));
    } finally {
      setSavingBackup(false);
    }
  };

  const handleTestConnection = async () => {
    setTestingConnection(true);
    try {
      const result = await apiClient.testBackupConnection({
        storage_type: backupForm.storage_type,
        s3_endpoint_url: backupForm.s3_endpoint_url,
        s3_bucket_name: backupForm.s3_bucket_name,
        s3_prefix: backupForm.s3_prefix,
        s3_access_key_id: backupForm.s3_access_key_id,
        s3_secret_access_key: backupForm.s3_secret_access_key,
        s3_region: backupForm.s3_region,
        sftp_host: backupForm.sftp_host,
        sftp_port: backupForm.sftp_port,
        sftp_username: backupForm.sftp_username,
        sftp_password: backupForm.sftp_password,
        sftp_remote_path: backupForm.sftp_remote_path,
        local_path: backupForm.local_path
      });

      if (result.success) {
        toast.success(result.message);
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      toast.error(getApiErrorMessage(error, t("testConnectionError")));
    } finally {
      setTestingConnection(false);
    }
  };

  if (loading) {
    return (
      <AppWrapper>
        <div className="min-h-[400px] flex items-center justify-center">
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
          <div className="flex items-center gap-3 mb-2">
            <AiOutlineSetting className="text-3xl text-accent" />
            <h1 className="text-3xl font-bold text-foreground">{t("title")}</h1>
          </div>
          <p className="text-muted-foreground">{t("subtitle")}</p>
        </div>

        <div className="space-y-8 max-w-3xl">
          {/* General Settings */}
          <div className="bg-card border border-border rounded-lg p-6">
            <h2 className="text-xl font-semibold text-foreground mb-4 flex items-center gap-2">
              <AiOutlineSetting className="text-accent" />
              {t("general")}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label htmlFor="contact_email" className="block text-sm font-medium text-foreground mb-2">
                  {t("contactEmail")} <span className="text-destructive">*</span>
                </label>
                <input
                  type="email"
                  id="contact_email"
                  name="contact_email"
                  value={formData.contact_email}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-input bg-background rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                  placeholder="support@example.com"
                  required
                  disabled={saving}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  {t("contactEmailHelp")}
                </p>
              </div>

              <div>
                <button
                  type="submit"
                  disabled={saving}
                  className="bg-accent text-accent-foreground py-2 px-6 rounded-lg font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {saving ? tc("saving") : tc("save")}
                </button>
              </div>
            </form>
          </div>

          {/* Subscription */}
          <SubscriptionSettings />

          {/* Import Workers */}
          <div className="bg-card border border-border rounded-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-semibold text-foreground flex items-center gap-2">
                  <AiOutlineUpload className="text-accent" />
                  {t("importWorkersTitle")}
                </h2>
                <p className="text-sm text-muted-foreground mt-1">
                  {t("importWorkersDesc")}
                </p>
              </div>
              <Link
                href="/settings/import-workers"
                className="text-sm text-accent hover:underline whitespace-nowrap"
              >
                {t("importLink")}
              </Link>
            </div>
          </div>

          {/* Backup Settings */}
          <div className="bg-card border border-border rounded-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-foreground flex items-center gap-2">
                <AiOutlineDatabase className="text-accent" />
                {t("backupsTitle")}
              </h2>
              <Link
                href="/backups"
                className="text-sm text-accent hover:underline"
              >
                {t("viewBackups")}
              </Link>
            </div>

            <form onSubmit={handleBackupSubmit} className="space-y-6">
              {/* Enable/Disable */}
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="backup_enabled"
                  name="enabled"
                  checked={backupForm.enabled}
                  onChange={handleBackupChange}
                  className="w-5 h-5 rounded border-input text-accent focus:ring-accent"
                />
                <label htmlFor="backup_enabled" className="text-sm font-medium text-foreground">
                  {t("enableBackups")}
                </label>
              </div>

              {backupForm.enabled && (
                <>
                  {/* Schedule */}
                  <div className="border-t border-border pt-4">
                    <h3 className="text-sm font-semibold text-foreground mb-3">{t("schedule")}</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-foreground mb-2">{t("frequency")}</label>
                        <select
                          name="frequency"
                          value={backupForm.frequency}
                          onChange={handleBackupChange}
                          className="w-full px-4 py-2 border border-input bg-background rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                        >
                          <option value="daily">{t("freqDaily")}</option>
                          <option value="weekly">{t("freqWeekly")}</option>
                          <option value="monthly">{t("freqMonthly")}</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-foreground mb-2">{t("timeUtc")}</label>
                        <input
                          type="time"
                          name="time"
                          value={backupForm.time}
                          onChange={handleBackupChange}
                          className="w-full px-4 py-2 border border-input bg-background rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                        />
                      </div>

                      {backupForm.frequency === "weekly" && (
                        <div>
                          <label className="block text-sm font-medium text-foreground mb-2">{t("dayOfWeek")}</label>
                          <select
                            name="day_of_week"
                            value={backupForm.day_of_week}
                            onChange={handleBackupChange}
                            className="w-full px-4 py-2 border border-input bg-background rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                          >
                            {t.raw("weekdays").map((day: string, i: number) => (
                            <option key={i} value={i}>{day}</option>
                          ))}
                          </select>
                        </div>
                      )}

                      {backupForm.frequency === "monthly" && (
                        <div>
                          <label className="block text-sm font-medium text-foreground mb-2">{t("dayOfMonth")}</label>
                          <input
                            type="number"
                            name="day_of_month"
                            value={backupForm.day_of_month}
                            onChange={handleBackupChange}
                            min={1}
                            max={28}
                            className="w-full px-4 py-2 border border-input bg-background rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Retention */}
                  <div className="border-t border-border pt-4">
                    <h3 className="text-sm font-semibold text-foreground mb-3">{t("retention")}</h3>
                    <div className="max-w-xs">
                      <label className="block text-sm font-medium text-foreground mb-2">{t("retentionDays")}</label>
                      <input
                        type="number"
                        name="retention_days"
                        value={backupForm.retention_days}
                        onChange={handleBackupChange}
                        min={1}
                        max={3650}
                        className="w-full px-4 py-2 border border-input bg-background rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                      />
                      <p className="text-xs text-muted-foreground mt-1">
                        {t("retentionHelp")}
                      </p>
                    </div>
                  </div>

                  {/* Storage Type */}
                  <div className="border-t border-border pt-4">
                    <h3 className="text-sm font-semibold text-foreground mb-3">{t("storage")}</h3>
                    <div className="mb-4">
                      <label className="block text-sm font-medium text-foreground mb-2">{t("storageType")}</label>
                      <select
                        name="storage_type"
                        value={backupForm.storage_type}
                        onChange={handleBackupChange}
                        className="w-full max-w-xs px-4 py-2 border border-input bg-background rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                      >
                        <option value="local">{t("storageLocal")}</option>
                        <option value="s3">{t("storageS3")}</option>
                        <option value="sftp">{t("storageSftp")}</option>
                      </select>
                    </div>

                    {/* S3 Config */}
                    {backupForm.storage_type === "s3" && (
                      <div className="bg-muted/30 rounded-lg p-4 space-y-4">
                        <h4 className="text-sm font-medium text-foreground flex items-center gap-2">
                          <AiOutlineCloudServer />
                          {t("s3Config")}
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-foreground mb-2">{t("s3Endpoint")}</label>
                            <input
                              type="url"
                              name="s3_endpoint_url"
                              value={backupForm.s3_endpoint_url}
                              onChange={handleBackupChange}
                              placeholder="https://s3.us-west-004.backblazeb2.com"
                              className="w-full px-4 py-2 border border-input bg-background rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-foreground mb-2">{t("s3Bucket")}</label>
                            <input
                              type="text"
                              name="s3_bucket_name"
                              value={backupForm.s3_bucket_name}
                              onChange={handleBackupChange}
                              placeholder="openjornada-backups"
                              className="w-full px-4 py-2 border border-input bg-background rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                            />
                          </div>
                          <div className="md:col-span-2">
                            <label htmlFor="s3_prefix" className="block text-sm font-medium text-foreground mb-2">
                              {t("s3Prefix")}
                            </label>
                            <input
                              id="s3_prefix"
                              name="s3_prefix"
                              type="text"
                              value={backupForm.s3_prefix}
                              onChange={handleBackupChange}
                              placeholder={DEFAULT_S3_PREFIX}
                              aria-describedby="s3_prefix_help"
                              className="w-full px-4 py-2 border border-input bg-background rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                            />
                            <p id="s3_prefix_help" className="text-xs text-muted-foreground mt-1">
                              {t("s3PrefixHelp")}
                            </p>
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-foreground mb-2">{t("s3AccessKey")}</label>
                            <input
                              type="text"
                              name="s3_access_key_id"
                              value={backupForm.s3_access_key_id}
                              onChange={handleBackupChange}
                              placeholder={settings?.backup_config?.s3_configured ? "••••••••" : ""}
                              className="w-full px-4 py-2 border border-input bg-background rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-foreground mb-2">{t("s3SecretKey")}</label>
                            <input
                              type="password"
                              name="s3_secret_access_key"
                              value={backupForm.s3_secret_access_key}
                              onChange={handleBackupChange}
                              placeholder={settings?.backup_config?.s3_configured ? "••••••••" : ""}
                              className="w-full px-4 py-2 border border-input bg-background rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-foreground mb-2">{t("s3Region")}</label>
                            <input
                              type="text"
                              name="s3_region"
                              value={backupForm.s3_region}
                              onChange={handleBackupChange}
                              placeholder="us-west-004"
                              className="w-full px-4 py-2 border border-input bg-background rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                            />
                          </div>
                        </div>
                        {settings?.backup_config?.s3_configured && (
                          <p className="text-xs text-muted-foreground">
                            {t("credentialsKeepHelp")}
                          </p>
                        )}
                      </div>
                    )}

                    {/* SFTP Config */}
                    {backupForm.storage_type === "sftp" && (
                      <div className="bg-muted/30 rounded-lg p-4 space-y-4">
                        <h4 className="text-sm font-medium text-foreground">{t("sftpConfig")}</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-foreground mb-2">{t("sftpHost")}</label>
                            <input
                              type="text"
                              name="sftp_host"
                              value={backupForm.sftp_host}
                              onChange={handleBackupChange}
                              placeholder="backup.example.com"
                              className="w-full px-4 py-2 border border-input bg-background rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-foreground mb-2">{t("sftpPort")}</label>
                            <input
                              type="number"
                              name="sftp_port"
                              value={backupForm.sftp_port}
                              onChange={handleBackupChange}
                              className="w-full px-4 py-2 border border-input bg-background rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-foreground mb-2">{t("sftpUser")}</label>
                            <input
                              type="text"
                              name="sftp_username"
                              value={backupForm.sftp_username}
                              onChange={handleBackupChange}
                              className="w-full px-4 py-2 border border-input bg-background rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-foreground mb-2">{t("sftpPassword")}</label>
                            <input
                              type="password"
                              name="sftp_password"
                              value={backupForm.sftp_password}
                              onChange={handleBackupChange}
                              placeholder={settings?.backup_config?.sftp_configured ? "••••••••" : ""}
                              className="w-full px-4 py-2 border border-input bg-background rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                            />
                          </div>
                          <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-foreground mb-2">{t("sftpRemotePath")}</label>
                            <input
                              type="text"
                              name="sftp_remote_path"
                              value={backupForm.sftp_remote_path}
                              onChange={handleBackupChange}
                              placeholder="/backups/openjornada/"
                              className="w-full px-4 py-2 border border-input bg-background rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Local Config */}
                    {backupForm.storage_type === "local" && (
                      <div className="bg-muted/30 rounded-lg p-4 space-y-4">
                        <h4 className="text-sm font-medium text-foreground">{t("localConfig")}</h4>
                        <div>
                          <label className="block text-sm font-medium text-foreground mb-2">{t("localPath")}</label>
                          <input
                            type="text"
                            name="local_path"
                            value={backupForm.local_path}
                            onChange={handleBackupChange}
                            placeholder="/app/backups"
                            className="w-full max-w-md px-4 py-2 border border-input bg-background rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                          />
                          <p className="text-xs text-muted-foreground mt-1">
                            {t("localPathHelp")}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* Actions */}
              <div className="flex items-center gap-4 pt-4 border-t border-border">
                <button
                  type="submit"
                  disabled={savingBackup}
                  className="bg-accent text-accent-foreground py-2 px-6 rounded-lg font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {savingBackup ? tc("saving") : t("saveBackup")}
                </button>

                {backupForm.enabled && (
                  <button
                    type="button"
                    onClick={handleTestConnection}
                    disabled={testingConnection}
                    className="bg-secondary text-secondary-foreground py-2 px-6 rounded-lg font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {testingConnection ? t("testing") : t("testConnection")}
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      </div>
    </AppWrapper>
  );
}
