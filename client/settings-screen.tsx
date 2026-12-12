import { type PluginSurfaceProps, useSettings } from "@getpaseo/plugin/client";
import {
  SettingsAction,
  SettingsCard,
  SettingsInput,
  type SettingsInputHandle,
  SettingsSection,
  SettingsSwitch,
} from "@getpaseo/plugin/client/ui";
import { useRef } from "react";
import { Text } from "react-native";
import {
  type InboxSettings,
  inboxSettings,
  labelChoices,
  labelKey,
  toggleLabel,
} from "../shared/inbox-settings";
import { triageSettings } from "../shared/triage-settings";
import { useAllHostsMonitor } from "./monitor-data";

export function InboxSettingsScreen({ theme }: PluginSurfaceProps) {
  const prefs = useSettings(inboxSettings);
  const triage = useSettings(triageSettings);
  const { labelsInUse } = useAllHostsMonitor();
  const newLabel = useRef<SettingsInputHandle>(null);
  const muted = { color: theme.colors.foregroundMuted };
  const danger = { color: theme.colors.statusDanger };

  if (prefs.status === "loading") return <Text style={muted}>Loading settings…</Text>;
  if (prefs.status !== "ready") {
    return (
      <SettingsSection title="Inbox">
        <Text style={danger}>{prefs.error}</Text>
        <SettingsCard>
          <SettingsAction
            label="Reset preferences"
            actionLabel="Reset"
            disabled={prefs.saving}
            onPress={() => void prefs.reset()}
          />
        </SettingsCard>
      </SettingsSection>
    );
  }
  const save = (patch: Partial<InboxSettings>) =>
    void prefs.save({ ...prefs.values, ...patch }, prefs.revision);
  const recordCount = triage.status === "ready" ? Object.keys(triage.values.records).length : 0;
  const hidden = prefs.values.hiddenLabels;
  const hiddenKeys = new Set(hidden.map(labelKey));
  const addLabel = () => {
    const names = (newLabel.current?.getText() ?? "").split(",");
    let next = hidden;
    for (const name of names) if (labelKey(name)) next = toggleLabel(next, name, true);
    newLabel.current?.replaceText("");
    if (next !== hidden) save({ hiddenLabels: next });
  };

  return (
    <>
      <SettingsSection title="Inbox">
        <SettingsCard>
          <SettingsSwitch
            label="Show subagents"
            hint="Off: only top-level agents appear in the list, counts and sidebar badge"
            value={prefs.values.showSubagents}
            disabled={prefs.saving}
            onValueChange={(showSubagents) => save({ showSubagents })}
          />
          <SettingsSwitch
            label="Mute completions for chats without human messages"
            hint="Agent-to-agent messages and heartbeats don't count as human messages. Permission requests and errors are unaffected."
            value={prefs.values.muteAutomatedCompletions}
            disabled={prefs.saving}
            onValueChange={(muteAutomatedCompletions) => save({ muteAutomatedCompletions })}
          />
          <SettingsSwitch
            label="Show project / workspace"
            hint="Placement and branch under each title"
            value={prefs.values.showPlacement}
            disabled={prefs.saving}
            onValueChange={(showPlacement) => save({ showPlacement })}
          />
        </SettingsCard>
        {prefs.saveError ? <Text style={danger}>{prefs.saveError}</Text> : null}
      </SettingsSection>
      <SettingsSection title="Hidden workspace labels">
        <SettingsCard>
          {labelChoices(labelsInUse, hidden).map((name) => (
            <SettingsSwitch
              key={labelKey(name)}
              label={`Hide “${name}”`}
              hint="Its workspaces' agents and their subagents leave the list, counts and badge"
              value={hiddenKeys.has(labelKey(name))}
              disabled={prefs.saving}
              onValueChange={(hide) => save({ hiddenLabels: toggleLabel(hidden, name, hide) })}
            />
          ))}
          <SettingsInput
            ref={newLabel}
            label="Hide another label"
            hint="Label names, comma-separated; case-insensitive"
            placeholder="bot"
            disabled={prefs.saving}
            onChangeText={() => {}}
          />
          <SettingsAction
            label="Add to hidden labels"
            actionLabel="Hide"
            disabled={prefs.saving}
            onPress={addLabel}
          />
        </SettingsCard>
      </SettingsSection>
      <SettingsSection title="Settle and snooze">
        <SettingsCard>
          <SettingsAction
            label="Clear all settles and snoozes"
            hint={
              triage.status === "ready"
                ? `${recordCount} saved. Only inbox state; agents are not touched.`
                : triage.status === "loading"
                  ? "Loading…"
                  : `Unreadable: ${triage.error}`
            }
            actionLabel={triage.status === "ready" ? "Clear" : "Reset"}
            disabled={triage.saving || triage.status === "loading"}
            onPress={() => void triage.reset()}
          />
        </SettingsCard>
      </SettingsSection>
    </>
  );
}
