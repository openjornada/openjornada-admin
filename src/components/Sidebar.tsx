"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { AiOutlineHome, AiOutlineUser, AiOutlineClockCircle, AiOutlineAlert, AiOutlineSetting, AiOutlineBank, AiOutlineShop, AiOutlinePauseCircle, AiOutlineSafety, AiOutlineCloudServer, AiOutlineBarChart, AiOutlineMessage, AiOutlineCalendar, AiOutlineSchedule } from "react-icons/ai";
import { BiLogOutCircle as BiLogOut } from "react-icons/bi";
import { appConfig } from "@/lib/config";
import { useTranslations } from "next-intl";
import { useAuth } from "@/contexts/AuthContext";
import { apiClient } from "@/lib/api-client";

export default function Sidebar() {
  const pathname = usePathname();
  const t = useTranslations("nav");
  const { logout } = useAuth();
  const [absenceModuleAvailable, setAbsenceModuleAvailable] = useState(false);
  const [shiftModuleAvailable, setShiftModuleAvailable] = useState(false);

  useEffect(() => {
    // No existe un concepto de "empresa activa" en el admin: se muestra la
    // entrada si al menos una empresa tiene el módulo de ausencias activo.
    apiClient
      .getCompanies()
      .then((companies) => {
        setAbsenceModuleAvailable(companies.some((c) => c.absence_management_enabled));
        setShiftModuleAvailable(companies.some((c) => c.shift_planning_enabled));
      })
      .catch(() => {
        // Silencioso: si falla, simplemente no se muestra la entrada.
      });
  }, []);

  const isActive = (path: string) => {
    return pathname === path || pathname?.startsWith(path + "/");
  };

  return (
    <nav className="fixed top-0 left-0 h-full w-64 bg-sidebar border-r border-sidebar-border">
      <div className="flex flex-col h-full">
        {/* Logo */}
        <div className="px-6 py-5 border-b border-sidebar-border">
          <Link href="/" className="block">
            {appConfig.appLogo && appConfig.appLogo !== "/logo.png" ? (
              <div className="flex items-center gap-3">
                <Image
                  src={appConfig.appLogo}
                  alt={appConfig.appName}
                  width={32}
                  height={32}
                  className="object-contain"
                />
                <div>
                  <h1 className="text-lg font-bold text-sidebar-foreground">
                    {appConfig.appName}
                  </h1>
                  <p className="text-xs text-sidebar-foreground/60">{t("adminPanel")}</p>
                </div>
              </div>
            ) : (
              <div>
                <h1 className="text-xl font-bold text-sidebar-foreground">
                  {appConfig.appName}
                </h1>
                <p className="text-xs text-sidebar-foreground/60">{t("adminPanel")}</p>
              </div>
            )}
          </Link>
        </div>

        {/* Navigation */}
        <div className="flex-1 overflow-y-auto py-6">
          <ul className="space-y-2 px-3">
            <li>
              <Link
                href="/"
                className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                  isActive("/") && pathname === "/"
                    ? "bg-accent text-accent-foreground font-medium"
                    : "text-sidebar-foreground hover:bg-sidebar-accent"
                }`}
              >
                <AiOutlineHome className="text-xl" />
                <span>{t("dashboard")}</span>
              </Link>
            </li>

            <li>
              <Link
                href="/workers"
                className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                  isActive("/workers")
                    ? "bg-accent text-accent-foreground font-medium"
                    : "text-sidebar-foreground hover:bg-sidebar-accent"
                }`}
              >
                <AiOutlineUser className="text-xl" />
                <span>{t("workers")}</span>
              </Link>
            </li>

            <li>
              <Link
                href="/companies"
                className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                  isActive("/companies")
                    ? "bg-accent text-accent-foreground font-medium"
                    : "text-sidebar-foreground hover:bg-sidebar-accent"
                }`}
              >
                <AiOutlineBank className="text-xl" />
                <span>{t("companies")}</span>
              </Link>
            </li>

            <li>
              <Link
                href="/work-centers"
                className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                  isActive("/work-centers")
                    ? "bg-accent text-accent-foreground font-medium"
                    : "text-sidebar-foreground hover:bg-sidebar-accent"
                }`}
              >
                <AiOutlineShop className="text-xl" />
                <span>{t("workCenters")}</span>
              </Link>
            </li>

            <li>
              <Link
                href="/time-records"
                className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                  isActive("/time-records")
                    ? "bg-accent text-accent-foreground font-medium"
                    : "text-sidebar-foreground hover:bg-sidebar-accent"
                }`}
              >
                <AiOutlineClockCircle className="text-xl" />
                <span>{t("timeRecords")}</span>
              </Link>
            </li>

            <li>
              <Link
                href="/kiosks"
                className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                  isActive("/kiosks")
                    ? "bg-accent text-accent-foreground font-medium"
                    : "text-sidebar-foreground hover:bg-sidebar-accent"
                }`}
              >
                <AiOutlineClockCircle className="text-xl" />
                <span>{t("kiosks")}</span>
              </Link>
            </li>

            <li>
              <Link
                href="/pause-types"
                className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                  isActive("/pause-types")
                    ? "bg-accent text-accent-foreground font-medium"
                    : "text-sidebar-foreground hover:bg-sidebar-accent"
                }`}
              >
                <AiOutlinePauseCircle className="text-xl" />
                <span>{t("pauseTypes")}</span>
              </Link>
            </li>

            <li>
              <Link
                href="/incidents"
                className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                  isActive("/incidents")
                    ? "bg-accent text-accent-foreground font-medium"
                    : "text-sidebar-foreground hover:bg-sidebar-accent"
                }`}
              >
                <AiOutlineAlert className="text-xl" />
                <span>{t("incidents")}</span>
              </Link>
            </li>

            <li>
              <Link
                href="/change-requests"
                className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                  isActive("/change-requests")
                    ? "bg-accent text-accent-foreground font-medium"
                    : "text-sidebar-foreground hover:bg-sidebar-accent"
                }`}
              >
                <AiOutlineClockCircle className="text-xl" />
                <span>{t("changeRequests")}</span>
              </Link>
            </li>

            <li>
              <Link
                href="/gdpr"
                className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                  isActive("/gdpr")
                    ? "bg-accent text-accent-foreground font-medium"
                    : "text-sidebar-foreground hover:bg-sidebar-accent"
                }`}
              >
                <AiOutlineSafety className="text-xl" />
                <span>{t("gdpr")}</span>
              </Link>
            </li>

            <li>
              <Link
                href="/backups"
                className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                  isActive("/backups")
                    ? "bg-accent text-accent-foreground font-medium"
                    : "text-sidebar-foreground hover:bg-sidebar-accent"
                }`}
              >
                <AiOutlineCloudServer className="text-xl" />
                <span>{t("backups")}</span>
              </Link>
            </li>

            {/* SMS */}
            <li className="pt-4 mt-4 border-t border-sidebar-border">
              <span className="px-3 text-xs font-semibold uppercase text-sidebar-foreground/40 tracking-wider">
                {t("smsSection")}
              </span>
            </li>

            {/* Exact match: isActive("/sms") would also highlight when on /sms/history */}
            <li>
              <Link
                href="/sms"
                className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                  pathname === "/sms"
                    ? "bg-accent text-accent-foreground font-medium"
                    : "text-sidebar-foreground hover:bg-sidebar-accent"
                }`}
              >
                <AiOutlineMessage className="text-xl" />
                <span>{t("smsReminders")}</span>
              </Link>
            </li>

            <li>
              <Link
                href="/sms/history"
                className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                  isActive("/sms/history")
                    ? "bg-accent text-accent-foreground font-medium"
                    : "text-sidebar-foreground hover:bg-sidebar-accent"
                }`}
              >
                <AiOutlineClockCircle className="text-xl" />
                <span>{t("smsHistory")}</span>
              </Link>
            </li>

            {/* Cumplimiento */}
            <li className="pt-4 mt-4 border-t border-sidebar-border">
              <span className="px-3 text-xs font-semibold uppercase text-sidebar-foreground/40 tracking-wider">
                {t("complianceSection")}
              </span>
            </li>

            <li>
              <Link
                href="/reports"
                className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                  isActive("/reports")
                    ? "bg-accent text-accent-foreground font-medium"
                    : "text-sidebar-foreground hover:bg-sidebar-accent"
                }`}
              >
                <AiOutlineBarChart className="text-xl" />
                <span>{t("reports")}</span>
              </Link>
            </li>

            {absenceModuleAvailable && (
              <li>
                <Link
                  href="/absences"
                  className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                    isActive("/absences")
                      ? "bg-accent text-accent-foreground font-medium"
                      : "text-sidebar-foreground hover:bg-sidebar-accent"
                  }`}
                >
                  <AiOutlineCalendar className="text-xl" />
                  <span>{t("absences")}</span>
                </Link>
              </li>
            )}

            {shiftModuleAvailable && (
              <li>
                <Link
                  href="/shifts"
                  className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                    isActive("/shifts")
                      ? "bg-accent text-accent-foreground font-medium"
                      : "text-sidebar-foreground hover:bg-sidebar-accent"
                  }`}
                >
                  <AiOutlineSchedule className="text-xl" />
                  <span>{t("shifts")}</span>
                </Link>
              </li>
            )}

            <li>
              <Link
                href="/settings"
                className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                  isActive("/settings")
                    ? "bg-accent text-accent-foreground font-medium"
                    : "text-sidebar-foreground hover:bg-sidebar-accent"
                }`}
              >
                <AiOutlineSetting className="text-xl" />
                <span>{t("settings")}</span>
              </Link>
            </li>
          </ul>
        </div>

        {/* Logout */}
        <div className="border-t border-sidebar-border p-3">
          <button
            className="flex items-center gap-3 px-3 py-2 w-full rounded-lg text-sidebar-foreground hover:bg-sidebar-accent transition-colors"
            onClick={logout}
          >
            <BiLogOut className="text-xl" />
            <span>{t("logout")}</span>
          </button>
        </div>
      </div>
    </nav>
  );
}
