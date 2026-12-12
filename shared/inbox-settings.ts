import { defineSettings } from "@getpaseo/plugin";
import { z } from "zod";

export type InboxSettings = {
  showSubagents: boolean;
  muteAutomatedCompletions: boolean;
  showPlacement: boolean;
  /** Workspace label names whose agents the inbox leaves out entirely. */
  hiddenLabels: string[];
};

export const DEFAULT_SETTINGS: InboxSettings = {
  showSubagents: false,
  muteAutomatedCompletions: false,
  showPlacement: true,
  hiddenLabels: [],
};

// Unknown keys from older versions (agentSort, defaultView) are stripped on read.
export const inboxSettingsSchema = z.object({
  showSubagents: z.boolean().default(DEFAULT_SETTINGS.showSubagents),
  muteAutomatedCompletions: z.boolean().default(DEFAULT_SETTINGS.muteAutomatedCompletions),
  showPlacement: z.boolean().default(DEFAULT_SETTINGS.showPlacement),
  hiddenLabels: z.array(z.string()).default([]),
});

/** Display preferences. Host-scoped: every client of the plugin's host shares them. */
export const inboxSettings = defineSettings({
  id: "inbox",
  scope: "host",
  version: 1,
  schema: inboxSettingsSchema,
});

/** Paseo's workspace label identity: whitespace collapsed, trimmed, case-insensitive. */
export function labelKey(name: string): string {
  return name.replace(/\s+/g, " ").trim().toLowerCase();
}

/** Labels to offer: those in use on the hosts, then saved ones no workspace carries right now. */
export function labelChoices(inUse: readonly string[], hidden: readonly string[]): string[] {
  const choices = new Map<string, string>();
  for (const name of [...inUse, ...hidden]) {
    const key = labelKey(name);
    if (key && !choices.has(key)) choices.set(key, name.trim());
  }
  return [...choices.values()];
}

/** `hidden` with `name` added or removed, matched like Paseo: trimmed, case-insensitive. */
export function toggleLabel(hidden: readonly string[], name: string, hide: boolean): string[] {
  const key = labelKey(name);
  const rest = hidden.filter((existing) => labelKey(existing) !== key);
  return hide && key ? [...rest, name.trim()] : rest;
}
