import axios, { AxiosInstance, AxiosError } from "axios";
import { appConfig } from "./config";

const API_URL = appConfig.apiUrl;

/** Locales supported by the API contract (shared with the i18n catalogs). */
export type SupportedLocale = "es" | "en" | "ca";

interface LoginResponse {
  access_token: string;
  token_type: string;
}

interface APIUser {
  id?: string;
  username: string;
  email: string;
  role: "admin" | "tracker" | "inspector";
  is_active: boolean;
  created_at?: string;
  /** Admin UI language preference; null/undefined = no preference (browser detection). */
  language?: SupportedLocale | null;
}

interface CreateWorkerData {
  first_name: string;
  last_name: string;
  email: string;
  phone_number?: string;
  id_number: string;
  password: string;
  default_timezone?: string;
  company_ids: string[];
  send_welcome_email?: boolean;
}

interface WorkerImportRow {
  first_name: string;
  last_name: string;
  email: string;
  phone_number: string;
  id_number: string;
  company_names: string[];
  default_timezone?: string;
}

interface WorkerBulkImportRequest {
  rows: WorkerImportRow[];
  dry_run: boolean;
  send_welcome_email: boolean;
}

interface WorkerImportRowResult {
  row_index: number;
  status: "created" | "skipped_duplicate" | "error";
  detail: string | null;
  email: string | null;
}

interface WorkerBulkImportResponse {
  total: number;
  created: number;
  skipped: number;
  errors: number;
  results: WorkerImportRowResult[];
}

interface UpdateWorkerData {
  first_name: string;
  last_name: string;
  email: string;
  phone_number?: string;
  id_number: string;
  password?: string;
  company_ids?: string[];
  sms_enabled?: boolean;
}

interface Worker {
  id: string;
  first_name: string;
  last_name: string;
  name: string; // Computed: first_name + last_name
  email: string;
  phone_number: string;
  id_number: string;
  created_at: string;
  company_ids: string[];
  company_names: string[];
  work_center_assignments: Record<string, string>; // company_id -> work_center_id
  work_center_names: Record<string, string>; // company_id -> center name
  sms_config?: { sms_enabled: boolean };
  has_pin?: boolean;
  pin_updated_at?: string | null;
}

interface KioskDevice {
  id: string;
  name: string;
  company_id: string;
  company_name?: string;
  status: "pending_activation" | "active" | "revoked";
  created_by: string;
  created_at: string;
  activated_at?: string | null;
  revoked_at?: string | null;
  last_seen_at?: string | null;
}

interface KioskDeviceCreate {
  name: string;
  company_id: string;
}

interface KioskDeviceCreated extends KioskDevice {
  activation_code: string;
}

interface WorkerPinResponse {
  pin: string;
}

// SMS types
interface SmsConfig {
  enabled: boolean;
  first_reminder_minutes: number;
  reminder_frequency_minutes: number;
  max_reminders_per_day: number;
  active_hours_start: string;
  active_hours_end: string;
}

interface SmsCredits {
  balance: number;
  currency: string;
  unlimited: boolean;
  provider_enabled: boolean;
  last_updated: string;
}

interface SmsMessage {
  id: string;
  worker_id: string;
  worker_name: string;
  worker_id_number: string;
  phone_number: string;
  message: string;
  status: "pending" | "sent" | "delivered" | "failed";
  sent_at?: string;
  delivered_at?: string;
  error_message?: string;
  cost?: number;
  created_at: string;
}

interface SmsSendRequest {
  message: string;
}

interface SmsSendResponse {
  success: boolean;
  error_message?: string;
}

interface SmsHistoryParams {
  start_date?: string;
  end_date?: string;
  worker_id?: string;
  status?: string;
  skip?: number;
  limit?: number;
}

interface SmsHistoryResponse {
  messages: SmsMessage[];
  total: number;
  skip: number;
  limit: number;
}

interface WorkerSmsConfig {
  worker_id: string;
  sms_enabled: boolean;
}

interface SmsStats {
  sent_today: number;
  failed_today: number;
  pending: number;
  sent_this_month: number;
}

interface SmsTemplateResponse {
  /** Customized templates by locale (locales absent here use the defaults). */
  templates: Record<string, string>;
  /** Default template per locale, served by the API. */
  default_templates: Record<string, string>;
  supported_locales: string[];
  available_tags: { tag: string; description: string; example: string }[];
}

interface SmsTemplateUpdate {
  locale: string;
  template: string;
}

interface TimeRecord {
  id: string;
  worker_id: string;
  worker_name: string;
  worker_id_number: string;
  record_type: "entry" | "exit" | "pause_start" | "pause_end";
  timestamp: string;  // UTC ISO 8601
  duration_minutes?: number;
  company_id?: string;
  company_name?: string;
  work_center_id: string | null;
  work_center_name: string | null;
  pause_type_id?: string;
  pause_type_name?: string;
  pause_counts_as_work?: boolean;
  /** Per-worker worked minutes for the record's day (same value on every row); absent when unavailable. */
  daily_total_minutes?: number;
  /** Per-worker worked minutes for the ISO week (Monday-Sunday); absent when unavailable. */
  weekly_total_minutes?: number;
  /** Per-worker worked minutes for the calendar month; absent when unavailable. */
  monthly_total_minutes?: number;
  kiosk_device_id?: string | null;
  kiosk_device_name?: string | null;
}

interface Company {
  id: string;
  name: string;
  created_at: string;
  updated_at?: string;
  deleted_at?: string;
  deleted_by?: string;
  absence_management_enabled: boolean;
  shift_planning_enabled: boolean;
  /** Language used for this company's notifications to workers (default "es"). */
  notification_language?: SupportedLocale;
}

interface CreateCompanyData {
  name: string;
  notification_language?: SupportedLocale;
}

interface UpdateCompanyData {
  name?: string;
  absence_management_enabled?: boolean;
  shift_planning_enabled?: boolean;
  notification_language?: SupportedLocale;
}

interface WorkCenter {
  id: string;
  name: string;
  code: string | null;
  address: string | null;
  company_id: string;
  company_name: string;
  created_at: string;
  updated_at?: string;
  deleted_at?: string;
  deleted_by?: string;
}

interface CreateWorkCenterData {
  name: string;
  code?: string;
  address?: string;
  company_id: string;
}

interface UpdateWorkCenterData {
  name?: string;
  code?: string | null;
  address?: string | null;
}

interface WorkerWorkCenterAssignment {
  company_id: string;
  work_center_id: string | null;
}

interface WorkerBulkWorkCenterRequest {
  worker_ids: string[];
  action: "assign" | "clear";
  company_id?: string | null;
  work_center_id?: string | null;
}

interface WorkerBulkWorkCenterResult {
  total: number;
  updated: number;
  skipped: number;
  detail?: string | null;
}

interface Incident {
  id: string;
  worker_id: string;
  worker_email: string;
  worker_name: string;
  worker_id_number: string;
  description: string;
  status: 'pending' | 'in_review' | 'resolved';
  created_at: string;
  updated_at: string;
  resolved_at?: string;
  admin_notes?: string;
}

interface UpdateIncidentData {
  status?: string;
  admin_notes?: string;
}

// Backup configuration types
interface BackupSchedule {
  frequency: "daily" | "weekly" | "monthly";
  time: string;
  day_of_week?: number;
  day_of_month?: number;
}

interface S3ConfigInput {
  endpoint_url: string;
  bucket_name: string;
  prefix?: string;
  access_key_id: string;
  secret_access_key: string;
  region?: string;
}

interface SFTPConfigInput {
  host: string;
  port?: number;
  username: string;
  password: string;
  remote_path?: string;
}

interface LocalConfig {
  path: string;
}

interface BackupConfigInput {
  enabled: boolean;
  schedule?: BackupSchedule;
  retention_days: number;
  storage_type: "s3" | "sftp" | "local";
  s3_config?: S3ConfigInput | { prefix: string };
  sftp_config?: SFTPConfigInput;
  local_config?: LocalConfig;
}

interface BackupConfigResponse {
  enabled: boolean;
  schedule?: BackupSchedule;
  retention_days: number;
  storage_type: "s3" | "sftp" | "local";
  s3_configured: boolean;
  s3_endpoint?: string;
  s3_bucket?: string;
  s3_prefix?: string;
  sftp_configured: boolean;
  sftp_host?: string;
  sftp_path?: string;
  local_configured: boolean;
  local_path?: string;
}

interface Backup {
  id: string;
  filename: string;
  storage_path: string;
  storage_type: "s3" | "sftp" | "local";
  size_bytes: number;
  size_human: string;
  created_at: string;
  completed_at?: string;
  duration_seconds?: number;
  status: "in_progress" | "completed" | "failed";
  trigger: "scheduled" | "manual" | "pre_restore";
  error_message?: string;
  collections_count?: number;
  documents_count?: number;
  checksum_sha256?: string;
}

interface BackupListResponse {
  backups: Backup[];
  total_count: number;
  total_size_bytes: number;
  total_size_human: string;
}

interface RestoreResponse {
  status: "success" | "failed";
  message: string;
  pre_restore_backup_id?: string;
}

interface TestConnectionRequest {
  storage_type: "s3" | "sftp" | "local";
  s3_endpoint_url?: string;
  s3_bucket_name?: string;
  s3_prefix?: string;
  s3_access_key_id?: string;
  s3_secret_access_key?: string;
  s3_region?: string;
  sftp_host?: string;
  sftp_port?: number;
  sftp_username?: string;
  sftp_password?: string;
  sftp_remote_path?: string;
  local_path?: string;
}

interface TestConnectionResponse {
  success: boolean;
  message: string;
}

interface Settings {
  id: string;
  contact_email: string;
  backup_config?: BackupConfigResponse;
}

interface UpdateSettingsData {
  contact_email?: string;
  backup_config?: BackupConfigInput;
}

interface PauseType {
  id: string;
  name: string;
  type: "inside_shift" | "outside_shift";
  company_ids: string[];
  company_names: string[];
  description?: string;
  can_edit_type: boolean;
  usage_count: number;
  created_at: string;
  updated_at?: string;
}

interface CreatePauseTypeData {
  name: string;
  type: "inside_shift" | "outside_shift";
  company_ids: string[];
  description?: string;
}

interface UpdatePauseTypeData {
  name?: string;
  type?: "inside_shift" | "outside_shift";
  company_ids?: string[];
  description?: string;
}

interface ChangeRequest {
  id: string;
  worker_id: string;
  worker_email: string;
  worker_name: string;
  worker_id_number: string;
  date: string;
  time_record_id: string;
  original_timestamp: string;  // UTC ISO 8601
  original_created_at: string;
  original_type: "entry" | "exit";
  company_id: string;
  company_name: string;
  new_timestamp: string;  // UTC ISO 8601
  reason: string;
  status: "pending" | "accepted" | "rejected";
  created_at: string;
  updated_at: string;
  reviewed_by_admin_id?: string;
  reviewed_by_admin_email?: string;
  reviewed_at?: string;
  admin_internal_notes?: string;
  admin_public_comment?: string;
  validation_errors?: string[];
}

interface UpdateChangeRequestData {
  status: "accepted" | "rejected";
  admin_internal_notes?: string;
  admin_public_comment?: string;
}

// Absences & vacation management types
interface AbsenceBlackoutPeriod {
  name: string;
  start_date: string; // YYYY-MM-DD
  end_date: string;
}

interface AbsenceType {
  code: string;
  name: string;
  deducts_balance: boolean;
  is_paid: boolean;
  requires_attachment: boolean;
  max_days?: number | null;
  color: string;
}

interface AbsencePolicy {
  id: string;
  company_id: string;
  annual_vacation_days: number;
  computation: "business_days" | "calendar_days";
  reference_year: "calendar" | "hire_date";
  min_advance_days: number;
  allow_half_day: boolean;
  allow_hourly: boolean;
  max_overlap_per_company: number | null;
  blackout_periods: AbsenceBlackoutPeriod[];
  absence_types: AbsenceType[];
  created_at: string;
  updated_at: string;
}

interface UpdateAbsencePolicyData {
  annual_vacation_days?: number;
  computation?: "business_days" | "calendar_days";
  reference_year?: "calendar" | "hire_date";
  min_advance_days?: number;
  allow_half_day?: boolean;
  allow_hourly?: boolean;
  max_overlap_per_company?: number | null;
  blackout_periods?: AbsenceBlackoutPeriod[];
  absence_types?: AbsenceType[];
}

interface AbsenceValidationIssue {
  code:
    | "OVERLAP_ABSENCE"
    | "BLACKOUT_PERIOD"
    | "MIN_ADVANCE_NOT_MET"
    | "INSUFFICIENT_BALANCE"
    | "ATTACHMENT_REQUIRED"
    | "MAX_OVERLAP_EXCEEDED"
    | "TIME_RECORDS_EXIST";
  message: string;
  blocking: boolean;
}

interface Absence {
  id: string;
  company_id: string;
  company_name: string;
  worker_id: string;
  worker_email: string;
  worker_first_name: string;
  worker_last_name: string;
  absence_type_code: string;
  absence_type_name: string;
  deducts_balance: boolean;
  start_date: string; // YYYY-MM-DD
  end_date: string;
  is_partial: boolean;
  day_portion: "full" | "morning" | "afternoon";
  start_time?: string | null;
  end_time?: string | null;
  worker_comment?: string | null;
  attachment_id?: string | null;
  days_computed: number;
  status: "pending" | "accepted" | "rejected" | "cancelled";
  created_at: string;
  updated_at: string;
  reviewed_by_admin_id?: string | null;
  reviewed_by_admin_email?: string | null;
  reviewed_at?: string | null;
  admin_internal_notes?: string | null;
  admin_public_comment?: string | null;
  validation_errors?: AbsenceValidationIssue[] | null;
}

interface UpdateAbsenceData {
  status: "accepted" | "rejected";
  admin_internal_notes?: string;
  admin_public_comment?: string;
}

interface AbsenceCalendarEntry {
  absence_id: string;
  worker_id: string;
  worker_name: string;
  absence_type_code: string;
  absence_type_name: string;
  start_date: string;
  end_date: string;
  status: string;
}

interface ShiftType {
  id: string;
  company_id: string;
  name: string;
  short_code: string;
  color: string; // "#RRGGBB"
  start_time: string; // "HH:MM"; end <= start means overnight
  end_time: string;
  break_minutes: number;
  created_at: string;
  updated_at: string | null;
}

interface CreateShiftTypeData {
  company_id: string;
  name: string;
  short_code: string;
  color: string;
  start_time: string;
  end_time: string;
  break_minutes?: number;
}

type UpdateShiftTypeData = Partial<Omit<CreateShiftTypeData, "company_id">>;

/** A shift in a roster cell; custom shifts have null type/name/code/color. */
interface PlannedShift {
  shift_type_id: string | null;
  name: string | null;
  short_code: string | null;
  color: string | null;
  start_time: string;
  end_time: string;
  break_minutes: number;
}

interface CellShiftInput {
  shift_type_id?: string;
  start_time?: string;
  end_time?: string;
  break_minutes?: number;
}

interface ShiftPlanWarning {
  worker_id: string;
  date: string;
  code: "rest_under_12h" | "absence_overlap";
  message: string;
}

interface RosterWorker {
  id: string;
  first_name: string;
  last_name: string;
  cells: Record<string, PlannedShift[]>;
  planned_minutes: number;
  /** Sorted dates in the range whose draft differs from the published version. */
  pending_dates: string[];
}

interface Roster {
  company_id: string;
  start_date: string;
  end_date: string;
  /** Company-wide, even when filtered by work center. */
  pending_changes: number;
  workers: RosterWorker[];
  warnings: ShiftPlanWarning[];
}

interface PublishShiftPlanData {
  company_id: string;
  start_date: string;
  end_date: string;
  acknowledge_warnings?: boolean;
  notify?: boolean;
}

interface GDPRExportData {
  export_date: string;
  worker: {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
    phone_number?: string;
    id_number: string;
    created_at: string;
    companies: string[];
  };
  time_records: TimeRecord[];
  incidents: Incident[];
  change_requests: ChangeRequest[];
}

// Reports types
interface DailyWorkSummary {
  date: string;
  worker_id: string;
  worker_name: string;
  worker_id_number: string;
  company_id: string;
  company_name: string;
  first_entry: string | null;
  last_exit: string | null;
  total_worked_minutes: number;
  total_pause_minutes: number;
  total_break_minutes: number;
  records_count: number;
  has_open_session: boolean;
  is_modified: boolean;
}

interface WorkerMonthlySummary {
  worker_id: string;
  worker_name: string;
  worker_id_number: string;
  company_id: string;
  company_name: string;
  year: number;
  month: number;
  total_days_worked: number;
  total_worked_minutes: number;
  total_pause_minutes: number;
  total_overtime_minutes: number;
  daily_details: DailyWorkSummary[];
  signature_status: "pending" | "signed" | "not_required";
  signed_at: string | null;
  generated_at: string;
}

interface CompanyMonthlySummary {
  company_id: string;
  company_name: string;
  year: number;
  month: number;
  total_workers: number;
  workers: WorkerMonthlySummary[];
  generated_at: string;
}

interface WorkerOvertimeSummary {
  worker_id: string;
  worker_name: string;
  worker_id_number: string;
  total_worked_minutes: number;
  expected_minutes: number;
  overtime_minutes: number;
  days_with_overtime: number;
}

interface OvertimeReport {
  company_id: string;
  company_name: string;
  year: number;
  month: number;
  workers_with_overtime: WorkerOvertimeSummary[];
  generated_at: string;
}

interface RecordIntegrity {
  record_id: string;
  integrity_hash: string;
  computed_hash: string;
  verified: boolean;
}

interface ReportExportParams {
  company_id: string;
  year: number;
  month: number;
  worker_id?: string;
  format?: "csv" | "xlsx" | "pdf";
  timezone?: string;
}

interface OvertimeExportParams {
  company_id: string;
  year: number;
  month: number;
  daily_expected_minutes?: number;
  timezone?: string;
}

// Subscription types
interface SubscriptionStatus {
  enabled: boolean;
  status?: "active" | "trialing" | "past_due" | "canceled" | "unpaid" | "incomplete_expired";
  current_period_end?: string;
  days_remaining?: number;
  message?: string;
  mode?: "live" | "demo";
}

interface SubscriptionPortal {
  url: string;
}

// Realtime notifications types
interface NotificationItem {
  id: string;
  type: string;
  company_id: string;
  payload: Record<string, unknown>;
  target_role: string | null;
  read: boolean;
  created_at: string;
}

interface NotificationListResponse {
  items: NotificationItem[];
  unread_count: number;
}

interface RealtimeEvent {
  type: string;
  payload: Record<string, unknown>;
  // Top-level notification metadata, present only on notification events.
  // Optional so non-notification frames (and older ones) still type-check.
  notification_id?: string;
  company_id?: string;
  created_at?: string; // ISO8601 UTC
}

class ApiClient {
  private client: AxiosInstance;
  private token: string | null = null;

  constructor() {
    this.client = axios.create({
      baseURL: API_URL,
      headers: {
        "Content-Type": "application/json",
      },
    });

    // Request interceptor to add token
    this.client.interceptors.request.use(
      (config) => {
        if (this.token) {
          config.headers.Authorization = `Bearer ${this.token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor for error handling
    this.client.interceptors.response.use(
      (response) => response,
      async (error: AxiosError) => {
        // If 401 and not on login endpoint, redirect to login
        if (error.response?.status === 401 && !error.config?.url?.includes("/api/token")) {
          this.clearToken();
          if (typeof window !== "undefined") {
            window.location.href = `${appConfig.basePath}/login`;
          }
        }
        return Promise.reject(error);
      }
    );

    // Load token from localStorage on init
    if (typeof window !== "undefined") {
      const savedToken = localStorage.getItem("token");
      if (savedToken) {
        this.token = savedToken;
      }
    }
  }

  setToken(token: string) {
    this.token = token;
    if (typeof window !== "undefined") {
      localStorage.setItem("token", token);
    }
  }

  clearToken() {
    this.token = null;
    if (typeof window !== "undefined") {
      localStorage.removeItem("token");
    }
  }

  getToken() {
    return this.token;
  }

  // Auth endpoints
  async login(email: string, password: string): Promise<LoginResponse> {
    const formData = new FormData();
    // Note: OAuth2 standard uses "username" field, but we send email as the value
    formData.append("username", email);
    formData.append("password", password);

    const response = await this.client.post<LoginResponse>("/api/token", formData, {
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
    });

    this.setToken(response.data.access_token);
    return response.data;
  }

  async getCurrentUser(): Promise<APIUser> {
    const response = await this.client.get<APIUser>("/api/users/me");
    return response.data;
  }

  /**
   * Update the authenticated admin's own UI language preference.
   * `null` clears the preference (frontend falls back to browser detection).
   */
  async updateMyLanguage(language: SupportedLocale | null): Promise<APIUser> {
    const response = await this.client.patch<APIUser>("/api/users/me", { language });
    return response.data;
  }

  logout() {
    this.clearToken();
    if (typeof window !== "undefined") {
      window.location.href = `${appConfig.basePath}/login`;
    }
  }

  // Password recovery endpoints
  async forgotPassword(email: string): Promise<{ message: string }> {
    const response = await this.client.post<{ message: string }>("/api/forgot-password", { email });
    return response.data;
  }

  async resetPassword(token: string, newPassword: string): Promise<{ message: string }> {
    const response = await this.client.post<{ message: string }>("/api/reset-password", {
      token,
      new_password: newPassword,
    });
    return response.data;
  }

  // Workers endpoints
  async getWorkers(params?: { work_center_id?: string }): Promise<Worker[]> {
    const response = await this.client.get<Worker[]>("/api/workers/", { params });
    return response.data;
  }

  async getWorker(id: string): Promise<Worker> {
    const response = await this.client.get<Worker>(`/api/workers/${id}`);
    return response.data;
  }

  async createWorker(data: CreateWorkerData) {
    const response = await this.client.post("/api/workers/", data);
    return response.data;
  }

  async updateWorker(id: string, data: UpdateWorkerData) {
    const response = await this.client.put(`/api/workers/${id}`, data);
    return response.data;
  }

  async deleteWorker(id: string) {
    await this.client.delete(`/api/workers/${id}`);
  }

  async generateWorkerPin(id: string, sendEmail: boolean): Promise<WorkerPinResponse> {
    const response = await this.client.post<WorkerPinResponse>(`/api/workers/${id}/pin`, {
      send_email: sendEmail,
    });
    return response.data;
  }

  async bulkImportWorkers(payload: WorkerBulkImportRequest): Promise<WorkerBulkImportResponse> {
    const response = await this.client.post<WorkerBulkImportResponse>("/api/workers/bulk-import", payload);
    return response.data;
  }

  // Time records endpoints
  async getTimeRecords(params?: { start_date?: string; end_date?: string; company_id?: string; worker_name?: string; work_center_id?: string; timezone?: string }): Promise<TimeRecord[]> {
    const response = await this.client.get("/api/time-records/", { params });
    return response.data;
  }

  async getWorkerTimeRecords(workerId: string, params?: { start_date?: string; end_date?: string }): Promise<TimeRecord[]> {
    const response = await this.client.get(`/api/time-records/worker/${workerId}`, { params });
    return response.data;
  }

  // Kiosk device endpoints
  async getKioskDevices(): Promise<KioskDevice[]> {
    const response = await this.client.get<KioskDevice[]>("/api/kiosk-devices");
    return response.data;
  }

  async createKioskDevice(data: KioskDeviceCreate): Promise<KioskDeviceCreated> {
    const response = await this.client.post<KioskDeviceCreated>("/api/kiosk-devices", data);
    return response.data;
  }

  async regenerateKioskActivationCode(id: string): Promise<{ activation_code: string }> {
    const response = await this.client.post<{ activation_code: string }>(
      `/api/kiosk-devices/${id}/activation-code`
    );
    return response.data;
  }

  async revokeKioskDevice(id: string): Promise<void> {
    await this.client.post(`/api/kiosk-devices/${id}/revoke`);
  }

  async deleteKioskDevice(id: string): Promise<void> {
    await this.client.delete(`/api/kiosk-devices/${id}`);
  }

  // Incidents endpoints
  async getIncidents(params?: {
    status?: string;
    worker_id?: string;
    start_date?: string;
    end_date?: string;
  }): Promise<Incident[]> {
    const response = await this.client.get("/api/incidents/", { params });
    return response.data;
  }

  async getIncident(id: string): Promise<Incident> {
    const response = await this.client.get(`/api/incidents/${id}`);
    return response.data;
  }

  async updateIncident(id: string, data: UpdateIncidentData): Promise<Incident> {
    const response = await this.client.patch(`/api/incidents/${id}`, data);
    return response.data;
  }

  // Settings endpoints
  async getSettings(): Promise<Settings> {
    const response = await this.client.get<Settings>("/api/settings/");
    return response.data;
  }

  async updateSettings(data: UpdateSettingsData): Promise<Settings> {
    const response = await this.client.patch<Settings>("/api/settings/", data);
    return response.data;
  }

  // Companies endpoints
  async getCompanies(): Promise<Company[]> {
    const response = await this.client.get<Company[]>("/api/companies/");
    return response.data;
  }

  async getCompany(id: string): Promise<Company> {
    const response = await this.client.get<Company>(`/api/companies/${id}`);
    return response.data;
  }

  async createCompany(data: CreateCompanyData): Promise<Company> {
    const response = await this.client.post<Company>("/api/companies/", data);
    return response.data;
  }

  async updateCompany(id: string, data: UpdateCompanyData): Promise<Company> {
    const response = await this.client.patch<Company>(`/api/companies/${id}`, data);
    return response.data;
  }

  async deleteCompany(id: string): Promise<void> {
    await this.client.delete(`/api/companies/${id}`);
  }

  // Work centers endpoints
  async getWorkCenters(params?: { company_id?: string }): Promise<WorkCenter[]> {
    const response = await this.client.get<WorkCenter[]>("/api/work-centers/", { params });
    return response.data;
  }

  async getWorkCenter(id: string): Promise<WorkCenter> {
    const response = await this.client.get<WorkCenter>(`/api/work-centers/${id}`);
    return response.data;
  }

  async createWorkCenter(data: CreateWorkCenterData): Promise<WorkCenter> {
    const response = await this.client.post<WorkCenter>("/api/work-centers/", data);
    return response.data;
  }

  async updateWorkCenter(id: string, data: UpdateWorkCenterData): Promise<WorkCenter> {
    const response = await this.client.put<WorkCenter>(`/api/work-centers/${id}`, data);
    return response.data;
  }

  async deleteWorkCenter(id: string): Promise<void> {
    await this.client.delete(`/api/work-centers/${id}`);
  }

  async assignWorkerWorkCenter(workerId: string, data: WorkerWorkCenterAssignment): Promise<Worker> {
    const response = await this.client.put<Worker>(`/api/workers/${workerId}/work-center`, data);
    return response.data;
  }

  async bulkWorkCenter(data: WorkerBulkWorkCenterRequest): Promise<WorkerBulkWorkCenterResult> {
    const response = await this.client.post<WorkerBulkWorkCenterResult>("/api/workers/bulk-work-center", data);
    return response.data;
  }

  // Pause Types endpoints
  async getPauseTypes(): Promise<PauseType[]> {
    const response = await this.client.get<PauseType[]>("/api/pause-types/");
    return response.data;
  }

  async getPauseType(id: string): Promise<PauseType> {
    const response = await this.client.get<PauseType>(`/api/pause-types/${id}`);
    return response.data;
  }

  async createPauseType(data: CreatePauseTypeData): Promise<PauseType> {
    const response = await this.client.post<PauseType>("/api/pause-types/", data);
    return response.data;
  }

  async updatePauseType(id: string, data: UpdatePauseTypeData): Promise<PauseType> {
    const response = await this.client.patch<PauseType>(`/api/pause-types/${id}`, data);
    return response.data;
  }

  async deletePauseType(id: string): Promise<void> {
    await this.client.delete(`/api/pause-types/${id}`);
  }

  // Change Requests endpoints
  async getChangeRequests(params?: {
    status?: "pending" | "accepted" | "rejected";
    worker_id?: string;
    start_date?: string;
    end_date?: string;
  }): Promise<ChangeRequest[]> {
    const response = await this.client.get<ChangeRequest[]>("/api/change-requests/", { params });
    return response.data;
  }

  async getChangeRequest(id: string): Promise<ChangeRequest> {
    const response = await this.client.get<ChangeRequest>(`/api/change-requests/${id}`);
    return response.data;
  }

  async updateChangeRequest(id: string, data: UpdateChangeRequestData): Promise<ChangeRequest> {
    const response = await this.client.patch<ChangeRequest>(`/api/change-requests/${id}`, data);
    return response.data;
  }

  // Shift planning endpoints
  async getShiftTypes(companyId: string): Promise<ShiftType[]> {
    const response = await this.client.get<ShiftType[]>("/api/shift-types", { params: { company_id: companyId } });
    return response.data;
  }

  async createShiftType(data: CreateShiftTypeData): Promise<ShiftType> {
    const response = await this.client.post<ShiftType>("/api/shift-types", data);
    return response.data;
  }

  async updateShiftType(id: string, companyId: string, data: UpdateShiftTypeData): Promise<ShiftType> {
    const response = await this.client.put<ShiftType>(`/api/shift-types/${id}`, data, { params: { company_id: companyId } });
    return response.data;
  }

  async deleteShiftType(id: string, companyId: string): Promise<void> {
    await this.client.delete(`/api/shift-types/${id}`, { params: { company_id: companyId } });
  }

  async getRoster(params: { company_id: string; start_date: string; end_date: string; work_center_id?: string }): Promise<Roster> {
    const response = await this.client.get<Roster>("/api/shift-plans", { params });
    return response.data;
  }

  async putShiftCell(data: { company_id: string; worker_id: string; date: string; shifts: CellShiftInput[] }): Promise<PlannedShift[]> {
    const response = await this.client.put<PlannedShift[]>("/api/shift-plans/cell", data);
    return response.data;
  }

  async copyShiftWeek(data: {
    company_id: string;
    source_week_start: string;
    target_week_start: string;
    conflict: "skip" | "overwrite";
  }): Promise<{ copied: number; skipped: number }> {
    const response = await this.client.post<{ copied: number; skipped: number }>("/api/shift-plans/copy-week", data);
    return response.data;
  }

  async publishShiftPlan(data: PublishShiftPlanData): Promise<{ publication_id: string | null; changed_cells: number }> {
    const response = await this.client.post<{ publication_id: string | null; changed_cells: number }>("/api/shift-plans/publish", data);
    return response.data;
  }

  // Absences endpoints
  async getAbsences(params: {
    company_id: string;
    status?: "pending" | "accepted" | "rejected" | "cancelled";
    worker_id?: string;
    start_date?: string;
    end_date?: string;
  }): Promise<Absence[]> {
    const response = await this.client.get<Absence[]>("/api/absences/", { params });
    return response.data;
  }

  async getAbsence(id: string): Promise<Absence> {
    const response = await this.client.get<Absence>(`/api/absences/${id}`);
    return response.data;
  }

  async updateAbsence(id: string, data: UpdateAbsenceData): Promise<Absence> {
    const response = await this.client.patch<Absence>(`/api/absences/${id}`, data);
    return response.data;
  }

  async getAbsenceCalendar(params: { company_id: string; start_date: string; end_date: string }): Promise<AbsenceCalendarEntry[]> {
    const response = await this.client.get<AbsenceCalendarEntry[]>("/api/absences/calendar", { params });
    return response.data;
  }

  async downloadAbsenceAttachment(attachmentId: string): Promise<void> {
    const response = await this.client.get(`/api/absences/attachments/${attachmentId}`, {
      responseType: "blob",
    });

    const contentDisposition = response.headers["content-disposition"] || "";
    const filenameMatch = contentDisposition.match(/filename="?([^"]+)"?/);
    const filename = filenameMatch ? filenameMatch[1] : "justificante";

    const blob = response.data;
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  }

  // Absence policy endpoints
  async getAbsencePolicy(companyId: string): Promise<AbsencePolicy> {
    const response = await this.client.get<AbsencePolicy>(`/api/absence-policies/${companyId}`);
    return response.data;
  }

  async updateAbsencePolicy(companyId: string, data: UpdateAbsencePolicyData): Promise<AbsencePolicy> {
    const response = await this.client.put<AbsencePolicy>(`/api/absence-policies/${companyId}`, data);
    return response.data;
  }

  // GDPR endpoints
  async exportWorkerGDPRData(workerId: string): Promise<GDPRExportData> {
    const response = await this.client.get<GDPRExportData>(`/api/gdpr/worker/${workerId}/export`);
    return response.data;
  }

  async deleteWorkerGDPRData(workerId: string, reason: string): Promise<{ message: string }> {
    const response = await this.client.post<{ message: string }>(`/api/gdpr/worker/${workerId}/anonymize`, {
      reason
    });
    return response.data;
  }

  // Backup endpoints
  async getBackups(): Promise<BackupListResponse> {
    const response = await this.client.get<BackupListResponse>("/api/backups/");
    return response.data;
  }

  async getBackup(id: string): Promise<Backup> {
    const response = await this.client.get<Backup>(`/api/backups/${id}`);
    return response.data;
  }

  async triggerBackup(): Promise<Backup> {
    const response = await this.client.post<Backup>("/api/backups/trigger");
    return response.data;
  }

  async deleteBackup(id: string): Promise<{ message: string }> {
    const response = await this.client.delete<{ message: string }>(`/api/backups/${id}`);
    return response.data;
  }

  async restoreBackup(id: string): Promise<RestoreResponse> {
    const response = await this.client.post<RestoreResponse>(`/api/backups/${id}/restore`, { confirm: true });
    return response.data;
  }

  async getBackupDownloadUrl(id: string): Promise<{ download_url: string; expires_in: number | null; storage_type: string }> {
    const response = await this.client.get(`/api/backups/${id}/download-url`);
    return response.data;
  }

  async downloadBackup(id: string, filename: string): Promise<void> {
    const response = await this.client.get(`/api/backups/${id}/download`, {
      responseType: 'blob'
    });

    // Create blob URL and trigger download
    const blob = new Blob([response.data], { type: 'application/gzip' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  }

  async testBackupConnection(data: TestConnectionRequest): Promise<TestConnectionResponse> {
    const response = await this.client.post<TestConnectionResponse>("/api/backups/test-connection", data);
    return response.data;
  }

  // Reports endpoints
  async getCompanyMonthlyReport(params: {
    company_id: string;
    year: number;
    month: number;
    timezone?: string;
  }): Promise<CompanyMonthlySummary> {
    const response = await this.client.get<CompanyMonthlySummary>("/api/reports/monthly", { params });
    return response.data;
  }

  async getWorkerMonthlyReport(
    workerId: string,
    params: { company_id: string; year: number; month: number; timezone?: string }
  ): Promise<WorkerMonthlySummary> {
    const response = await this.client.get<WorkerMonthlySummary>(
      `/api/reports/monthly/worker/${workerId}`,
      { params }
    );
    return response.data;
  }

  async getOvertimeReport(params: {
    company_id: string;
    year: number;
    month: number;
    daily_expected_minutes?: number;
    timezone?: string;
  }): Promise<OvertimeReport> {
    const response = await this.client.get<OvertimeReport>("/api/reports/overtime", { params });
    return response.data;
  }

  async exportMonthlyReport(params: ReportExportParams): Promise<void> {
    const response = await this.client.get("/api/reports/export/monthly", {
      params,
      responseType: "blob",
    });

    const contentDisposition = response.headers["content-disposition"] || "";
    const filenameMatch = contentDisposition.match(/filename="?([^"]+)"?/);
    const filename = filenameMatch ? filenameMatch[1] : `informe_${params.year}-${String(params.month).padStart(2, "0")}.${params.format || "pdf"}`;

    const blob = response.data;
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  }

  async exportOvertimeReport(params: OvertimeExportParams): Promise<void> {
    const response = await this.client.get("/api/reports/export/overtime", {
      params,
      responseType: "blob",
    });

    const contentDisposition = response.headers["content-disposition"] || "";
    const filenameMatch = contentDisposition.match(/filename="?([^"]+)"?/);
    const filename = filenameMatch ? filenameMatch[1] : `horas_extra_${params.year}-${String(params.month).padStart(2, "0")}.csv`;

    const blob = response.data;
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  }

  async verifyRecordIntegrity(recordId: string): Promise<RecordIntegrity> {
    const response = await this.client.get<RecordIntegrity>(`/api/reports/integrity/${recordId}`);
    return response.data;
  }

  async getBackupScheduleStatus(): Promise<{ scheduled: boolean; next_run: string | null }> {
    const response = await this.client.get("/api/backups/schedule/status");
    return response.data;
  }

  // SMS endpoints
  async getSmsConfig(): Promise<SmsConfig> {
    const response = await this.client.get<SmsConfig>("/api/sms/config");
    return response.data;
  }

  async updateSmsConfig(data: Partial<SmsConfig>): Promise<SmsConfig> {
    const response = await this.client.patch<SmsConfig>("/api/sms/config", data);
    return response.data;
  }

  async getSmsCredits(): Promise<SmsCredits> {
    const response = await this.client.get<SmsCredits>("/api/sms/credits");
    return response.data;
  }

  async getSmsHistory(params?: SmsHistoryParams): Promise<SmsHistoryResponse> {
    const response = await this.client.get<SmsHistoryResponse>("/api/sms/history", { params });
    return response.data;
  }

  async clearSmsHistory(): Promise<{ deleted: number }> {
    const response = await this.client.delete<{ deleted: number }>("/api/sms/history", {
      params: { confirm: true },
    });
    return response.data;
  }

  async getSmsMessage(id: string): Promise<SmsMessage> {
    const response = await this.client.get<SmsMessage>(`/api/sms/messages/${id}`);
    return response.data;
  }

  async sendWorkerSms(workerId: string, data: SmsSendRequest): Promise<SmsSendResponse> {
    const response = await this.client.post<SmsSendResponse>(`/api/workers/${workerId}/sms/send`, data);
    return response.data;
  }

  async getWorkerSmsConfig(workerId: string): Promise<WorkerSmsConfig> {
    const response = await this.client.get<WorkerSmsConfig>(`/api/workers/${workerId}/sms-config`);
    return response.data;
  }

  async updateWorkerSmsConfig(workerId: string, data: Omit<WorkerSmsConfig, "worker_id">): Promise<WorkerSmsConfig> {
    const response = await this.client.patch<WorkerSmsConfig>(`/api/workers/${workerId}/sms-config`, data);
    return response.data;
  }

  async getSmsStats(): Promise<SmsStats> {
    const response = await this.client.get<SmsStats>("/api/sms/stats");
    return response.data;
  }

  async getSmsTemplate(): Promise<SmsTemplateResponse> {
    const response = await this.client.get<SmsTemplateResponse>("/api/sms/template");
    return response.data;
  }

  async updateSmsTemplate(data: SmsTemplateUpdate): Promise<SmsTemplateResponse> {
    const response = await this.client.put<SmsTemplateResponse>("/api/sms/template", data);
    return response.data;
  }

  async resetSmsTemplate(locale: string): Promise<SmsTemplateResponse> {
    const response = await this.client.delete<SmsTemplateResponse>("/api/sms/template", {
      params: { locale },
    });
    return response.data;
  }

  // Subscription endpoints
  async getSubscriptionStatus(refresh?: boolean): Promise<SubscriptionStatus> {
    const response = await this.client.get<SubscriptionStatus>("/api/subscription/status", {
      params: refresh ? { refresh: true } : undefined,
    });
    return response.data;
  }

  async getSubscriptionPortalUrl(): Promise<SubscriptionPortal> {
    const response = await this.client.get<SubscriptionPortal>("/api/subscription/portal");
    return response.data;
  }

  // Notifications endpoints
  async getNotifications(params?: { unread?: boolean }): Promise<NotificationListResponse> {
    const response = await this.client.get<NotificationListResponse>("/api/notifications", { params });
    return response.data;
  }

  async markNotificationsRead(ids: string[]): Promise<{ updated: number }> {
    const response = await this.client.post<{ updated: number }>("/api/notifications/mark-read", { ids });
    return response.data;
  }

  async markAllNotificationsRead(): Promise<{ updated: number }> {
    const response = await this.client.post<{ updated: number }>("/api/notifications/mark-all-read");
    return response.data;
  }
}

// Export singleton instance
export const apiClient = new ApiClient();
export type {
  APIUser,
  LoginResponse,
  CreateWorkerData,
  UpdateWorkerData,
  Worker,
  KioskDevice,
  KioskDeviceCreate,
  KioskDeviceCreated,
  WorkerPinResponse,
  WorkerImportRow,
  WorkerBulkImportRequest,
  WorkerImportRowResult,
  WorkerBulkImportResponse,
  TimeRecord,
  Company,
  CreateCompanyData,
  UpdateCompanyData,
  WorkCenter,
  CreateWorkCenterData,
  UpdateWorkCenterData,
  WorkerWorkCenterAssignment,
  WorkerBulkWorkCenterRequest,
  WorkerBulkWorkCenterResult,
  Incident,
  UpdateIncidentData,
  Settings,
  UpdateSettingsData,
  PauseType,
  CreatePauseTypeData,
  UpdatePauseTypeData,
  ChangeRequest,
  UpdateChangeRequestData,
  AbsenceBlackoutPeriod,
  AbsenceType,
  AbsencePolicy,
  UpdateAbsencePolicyData,
  AbsenceValidationIssue,
  Absence,
  UpdateAbsenceData,
  AbsenceCalendarEntry,
  ShiftType,
  CreateShiftTypeData,
  UpdateShiftTypeData,
  PlannedShift,
  CellShiftInput,
  ShiftPlanWarning,
  RosterWorker,
  Roster,
  PublishShiftPlanData,
  BackupSchedule,
  S3ConfigInput,
  SFTPConfigInput,
  LocalConfig,
  BackupConfigInput,
  BackupConfigResponse,
  Backup,
  BackupListResponse,
  RestoreResponse,
  TestConnectionRequest,
  TestConnectionResponse,
  DailyWorkSummary,
  WorkerMonthlySummary,
  CompanyMonthlySummary,
  WorkerOvertimeSummary,
  OvertimeReport,
  RecordIntegrity,
  ReportExportParams,
  OvertimeExportParams,
  SmsConfig,
  SmsCredits,
  SmsMessage,
  SmsHistoryParams,
  SmsHistoryResponse,
  WorkerSmsConfig,
  SmsStats,
  SmsSendRequest,
  SmsSendResponse,
  SmsTemplateResponse,
  SmsTemplateUpdate,
  SubscriptionStatus,
  SubscriptionPortal,
  NotificationItem,
  NotificationListResponse,
  RealtimeEvent,
};
