import {
  createEditorCommandRuntime,
  resolveEditorCommands
} from "./chunk-HJNIZHTH.js";
import {
  getEditorTelemetryErrorName
} from "./chunk-YM33N5R2.js";

// src/plugins.ts
function createEditorPluginRegistry(plugins) {
  return {
    aspects: plugins.flatMap((plugin) => plugin.aspects ?? []),
    commands: plugins.flatMap((plugin) => plugin.commands ?? []),
    plugins: [...plugins],
    validators: plugins.flatMap((plugin) => plugin.validators ?? [])
  };
}
function getEditorPluginDiagnostics(registry) {
  const diagnostics = [];
  const pluginIndexesById = /* @__PURE__ */ new Map();
  const aspectIndexesById = /* @__PURE__ */ new Map();
  registry.plugins.forEach((plugin, index) => {
    pluginIndexesById.set(plugin.id, [...pluginIndexesById.get(plugin.id) ?? [], index]);
  });
  for (const [pluginId, indexes] of pluginIndexesById) {
    for (const index of indexes.slice(1)) {
      diagnostics.push({
        message: `Duplicate plugin id "${pluginId}".`,
        path: `${index}.id`,
        pluginId,
        severity: "error"
      });
    }
  }
  registry.aspects.forEach((aspect, index) => {
    aspectIndexesById.set(aspect.id, [...aspectIndexesById.get(aspect.id) ?? [], index]);
  });
  for (const [aspectId, indexes] of aspectIndexesById) {
    for (const index of indexes.slice(1)) {
      diagnostics.push({
        message: `Duplicate aspect id "${aspectId}".`,
        path: `aspects.${index}.id`,
        pluginId: findEditorPluginIdForAspect(registry.plugins, aspectId) ?? "",
        severity: "error"
      });
    }
  }
  diagnostics.push(
    ...createEditorCommandRuntime({
      commands: toEditorPluginDiagnosticCommands(registry.commands)
    }).diagnostics()
  );
  return diagnostics;
}
function resolveEditorPluginRuntimeOptions(registry, baseOptions) {
  const { telemetry } = baseOptions;
  const preflight = registry.plugins.flatMap(
    (plugin) => (plugin.operationPreflight ?? []).map(
      (hook) => observeEditorPluginHook(telemetry, plugin.id, "preflight", hook)
    )
  );
  const validators = registry.plugins.flatMap(
    (plugin) => (plugin.validators ?? []).map(
      (hook) => observeEditorPluginHook(telemetry, plugin.id, "validator", hook)
    )
  );
  return {
    ...baseOptions,
    aspects: [...baseOptions.aspects ?? [], ...registry.aspects],
    validate: composeEditorPluginValidators(baseOptions.validate, validators),
    preflight(context) {
      return preflight.flatMap((validateOperation) => validateOperation(context));
    }
  };
}
function observeEditorPluginHook(telemetry, pluginId, hook, run) {
  if (!telemetry) {
    return run;
  }
  return (argument) => {
    try {
      return run(argument);
    } catch (error) {
      telemetry.emit("plugin.failure", {
        errorName: getEditorTelemetryErrorName(error),
        hook,
        pluginId
      });
      throw error;
    }
  };
}
function resolveEditorPluginCommands(registry, context) {
  return resolveEditorCommands(registry.commands, context);
}
function composeEditorPluginValidators(baseValidator, validators) {
  return (document) => {
    const issues = [];
    issues.push(...baseValidator?.(document) ?? []);
    for (const validator of validators) {
      issues.push(...validator(document));
    }
    return issues;
  };
}
function findEditorPluginIdForAspect(plugins, aspectId) {
  return plugins.find((plugin) => plugin.aspects?.some((aspect) => aspect.id === aspectId))?.id ?? null;
}
function toEditorPluginDiagnosticCommands(commands) {
  return commands.map((command) => ({
    hotkeys: command.hotkeys,
    id: command.id,
    label: command.label
  }));
}

export {
  createEditorPluginRegistry,
  getEditorPluginDiagnostics,
  resolveEditorPluginRuntimeOptions,
  resolveEditorPluginCommands
};
