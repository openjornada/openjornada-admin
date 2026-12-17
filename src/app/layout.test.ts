/*
 * OpenJornada - Sistema de Registro de Jornada Laboral
 * Copyright (C) 2024 HappyAndroids (https://happyandroids.com)
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published
 * by the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.
 */
// @vitest-environment node

import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/font/google", () => ({ Inter: () => ({ variable: "inter" }) }));
vi.mock("next-intl/server", () => ({
  getTranslations: async () => (key: string) => key,
}));

const manifest = JSON.parse(readFileSync("public/site.webmanifest", "utf8")) as {
  icons: { src: string }[];
};

afterEach(() => {
  vi.unstubAllEnvs();
});

describe.each(["", "/admin", "/tools/admin"])("metadata with basePath '%s'", (basePath) => {
  it("keeps all icons and the manifest under the application path", async () => {
    vi.stubEnv("NEXT_PUBLIC_BASE_PATH", basePath);
    vi.resetModules();
    const { generateMetadata } = await import("./layout");
    const metadata = await generateMetadata();

    expect(metadata.icons).toMatchObject({
      icon: [
        { url: `${basePath}/favicon.ico` },
        { url: `${basePath}/favicon.svg` },
        { url: `${basePath}/favicon-96x96.png` },
      ],
      apple: `${basePath}/apple-touch-icon.png`,
    });
    expect(metadata.manifest).toBe(`${basePath}/site.webmanifest`);

    const manifestUrl = new URL(String(metadata.manifest), "https://example.org");
    expect(manifest.icons.map(({ src }) => new URL(src, manifestUrl).pathname)).toEqual([
      `${basePath}/web-app-manifest-192x192.png`,
      `${basePath}/web-app-manifest-512x512.png`,
    ]);
  });
});
