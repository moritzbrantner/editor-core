import {
  getEditorTelemetryErrorName
} from "./chunk-YM33N5R2.js";
import {
  redoEditorSnapshotHistory,
  resetEditorSnapshotHistory,
  undoEditorSnapshotHistory
} from "./chunk-JKPQFWDB.js";
import {
  getEditorHotkeyConflicts,
  isEditorEditableTarget,
  isEditorHotkeyValid,
  matchesEditorHotkey
} from "./chunk-UY47UHEH.js";

// src/commands/factory.ts
function createEditorCommands(definitions, context, options = {}) {
  const definitionsById = new Map(definitions.map((definition) => [definition.id, definition]));
  const include = options.include ?? definitions.map((definition) => definition.id);
  return include.map((id) => {
    const definition = definitionsById.get(id);
    if (!definition) {
      throw new Error(`Unknown editor command id "${id}".`);
    }
    const disabled = hasCommandOverride(options.disabled, id) ? options.disabled[id] === true : definition.disabled?.(context) === true;
    return {
      disabled,
      hotkeys: options.hotkeys?.[id] ?? definition.hotkeys,
      id,
      label: options.labels?.[id] ?? definition.label,
      run: async (event) => {
        if (disabled) {
          return;
        }
        await definition.run?.(context, event);
      }
    };
  });
}
function hasCommandOverride(overrides, id) {
  return overrides ? Object.hasOwn(overrides, id) : false;
}

// src/commands/diagnostics.ts
function getEditorCommandDiagnostics(commands) {
  const diagnostics = [];
  const commandIndexesById = /* @__PURE__ */ new Map();
  commands.forEach((command, index) => {
    commandIndexesById.set(command.id, [...commandIndexesById.get(command.id) ?? [], index]);
    if (command.label.trim().length === 0) {
      diagnostics.push({
        commandId: command.id,
        message: "Command labels should not be empty.",
        path: `${index}.label`,
        severity: "warning"
      });
    }
    for (const [hotkeyIndex, hotkey] of (command.hotkeys ?? []).entries()) {
      if (!isEditorHotkeyValid(hotkey)) {
        diagnostics.push({
          commandId: command.id,
          message: `Invalid hotkey "${hotkey}".`,
          path: `${index}.hotkeys.${hotkeyIndex}`,
          severity: "error"
        });
      }
    }
  });
  for (const [commandId, indexes] of commandIndexesById) {
    if (indexes.length <= 1) {
      continue;
    }
    for (const index of indexes.slice(1)) {
      diagnostics.push({
        commandId,
        message: `Duplicate command id "${commandId}".`,
        path: `${index}.id`,
        severity: "error"
      });
    }
  }
  const enabledCommands = commands.filter((command) => !command.disabled);
  const hotkeysByCommand = Object.fromEntries(
    enabledCommands.map((command) => [command.id, command.hotkeys ?? []])
  );
  const reportedConflicts = /* @__PURE__ */ new Set();
  commands.forEach((command, index) => {
    if (command.disabled) {
      return;
    }
    for (const [hotkeyIndex, hotkey] of (command.hotkeys ?? []).entries()) {
      const conflicts = getEditorHotkeyConflicts(command.id, hotkey, hotkeysByCommand, commands);
      for (const conflictingCommandId of conflicts) {
        const conflictKey = [command.id, conflictingCommandId].sort().join("\0");
        if (reportedConflicts.has(`${conflictKey}\0${hotkey}`)) {
          continue;
        }
        reportedConflicts.add(`${conflictKey}\0${hotkey}`);
        diagnostics.push({
          commandId: command.id,
          message: `Hotkey "${hotkey}" conflicts with command "${conflictingCommandId}".`,
          path: `${index}.hotkeys.${hotkeyIndex}`,
          severity: "warning"
        });
      }
    }
  });
  return diagnostics;
}

// src/commands/runtime.ts
function createEditorCommandRuntime(options) {
  const resolve = (event) => {
    if (getRuntimeIgnoredReason(options, event)) {
      return null;
    }
    for (const command of options.commands) {
      if (command.disabled) {
        continue;
      }
      const hotkey = command.hotkeys?.find((candidate) => matchesEditorHotkey(event, candidate));
      if (hotkey) {
        return {
          command,
          commandId: command.id,
          hotkey
        };
      }
    }
    return null;
  };
  return {
    commands: options.commands,
    diagnostics() {
      return getEditorCommandDiagnostics(options.commands);
    },
    resolve,
    async run(event) {
      const { telemetry } = options;
      if (!telemetry) {
        return runEditorCommand(event);
      }
      const startedAt = telemetry.now();
      const report = (attributes) => telemetry.emit("command.run", attributes, { durationMs: telemetry.now() - startedAt });
      let result;
      try {
        result = await runEditorCommand(event);
      } catch (error) {
        report({
          commandId: resolve(event)?.commandId,
          errorName: getEditorTelemetryErrorName(error),
          status: "failed"
        });
        throw error;
      }
      if (result.status === "ignored" && result.reason === "no-match") {
        return result;
      }
      report(
        result.status === "ran" ? { commandId: result.commandId, status: "ran" } : { commandId: result.commandId, reason: result.reason, status: "ignored" }
      );
      return result;
    }
  };
  async function runEditorCommand(event) {
    const ignoredReason = getRuntimeIgnoredReason(options, event);
    if (ignoredReason) {
      return {
        reason: ignoredReason,
        status: "ignored"
      };
    }
    const match = resolve(event);
    if (!match) {
      return {
        reason: "no-match",
        status: "ignored"
      };
    }
    if (!match.command.run) {
      return {
        commandId: match.commandId,
        reason: "missing-run",
        status: "ignored"
      };
    }
    event.preventDefault?.();
    await match.command.run(event);
    return {
      command: match.command,
      commandId: match.commandId,
      hotkey: match.hotkey,
      status: "ran"
    };
  }
}
function getRuntimeIgnoredReason(options, event) {
  if (options.disabled) {
    return "runtime-disabled";
  }
  if (options.readOnly) {
    return "read-only";
  }
  if (options.isInScope?.(event) === false) {
    return "out-of-scope";
  }
  if (options.allowEditableTargets !== true && isEditorEditableTarget(event.target)) {
    return "editable-target";
  }
  return null;
}

// src/commands.ts
var defaultEditorSnapshotHistoryCommandHotkeys = {
  undo: ["Mod+Z"],
  redo: ["Mod+Shift+Z"],
  reset: ["Mod+Backspace"]
};
var defaultEditorSnapshotHistoryCommandLabels = {
  undo: "Undo",
  redo: "Redo",
  reset: "Reset"
};
var defaultEditorSnapshotHistoryCommandOrder = [
  "undo",
  "redo",
  "reset"
];
function createEditorSnapshotHistoryCommands(options) {
  return createEditorCommands(
    [
      {
        disabled: (context) => !context.history.canUndo,
        hotkeys: defaultEditorSnapshotHistoryCommandHotkeys.undo,
        id: "undo",
        label: defaultEditorSnapshotHistoryCommandLabels.undo,
        run: async (context, event) => {
          context.setHistory(
            (history) => undoEditorSnapshotHistory(history, context.historyOptions)
          );
          await context.onRun?.({ event, id: "undo" });
        }
      },
      {
        disabled: (context) => !context.history.canRedo,
        hotkeys: defaultEditorSnapshotHistoryCommandHotkeys.redo,
        id: "redo",
        label: defaultEditorSnapshotHistoryCommandLabels.redo,
        run: async (context, event) => {
          context.setHistory(
            (history) => redoEditorSnapshotHistory(history, context.historyOptions)
          );
          await context.onRun?.({ event, id: "redo" });
        }
      },
      {
        hotkeys: defaultEditorSnapshotHistoryCommandHotkeys.reset,
        id: "reset",
        label: defaultEditorSnapshotHistoryCommandLabels.reset,
        run: async (context, event) => {
          context.setHistory(
            () => resetEditorSnapshotHistory(context.getResetDocument(), context.historyOptions)
          );
          await context.onRun?.({ event, id: "reset" });
        }
      }
    ],
    options,
    {
      disabled: options.disabled,
      hotkeys: options.hotkeys,
      include: options.include ?? defaultEditorSnapshotHistoryCommandOrder,
      labels: options.labels
    }
  );
}
function resolveEditorCommands(commands, context) {
  return commands.map((command) => {
    const disabled = context.readOnly === true || command.canRun?.(context) === false;
    return {
      checked: typeof command.checked === "function" ? command.checked(context) : command.checked,
      disabled,
      group: command.group,
      hotkeys: command.hotkeys,
      id: command.id,
      label: command.label,
      menu: command.menu,
      run: async () => {
        if (!disabled) {
          await command.run?.(context);
        }
      }
    };
  });
}
function getRunnableEditorCommands(commands) {
  return commands.filter((command) => !command.disabled);
}

export {
  createEditorCommands,
  getEditorCommandDiagnostics,
  createEditorCommandRuntime,
  defaultEditorSnapshotHistoryCommandHotkeys,
  defaultEditorSnapshotHistoryCommandLabels,
  createEditorSnapshotHistoryCommands,
  resolveEditorCommands,
  getRunnableEditorCommands
};
