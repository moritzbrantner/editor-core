// src/telemetry.ts
var editorTelemetrySchemaVersion = 1;
var noopEditorTelemetrySink = () => {
};
function createEditorTelemetry(options) {
  const processors = options.processors ?? [];
  const clock = options.clock ?? Date.now;
  const now = options.now ?? defaultMonotonicNow;
  const createCorrelationId = options.createCorrelationId ?? createDefaultCorrelationIdFactory();
  return {
    correlationId: () => safely(createCorrelationId, options.onError) ?? "",
    emit(name, attributes, emitOptions = {}) {
      try {
        let event = {
          attributes,
          correlationId: emitOptions.correlationId ?? createCorrelationId(),
          name,
          schemaVersion: editorTelemetrySchemaVersion,
          timestamp: clock(),
          ...emitOptions.durationMs === void 0 ? {} : { durationMs: emitOptions.durationMs }
        };
        for (const processor of processors) {
          event = processor(event);
          if (event === null) {
            return;
          }
        }
        options.sink(event);
      } catch (error) {
        safely(() => options.onError?.(error));
      }
    },
    now: () => safely(now, options.onError) ?? 0
  };
}
function sampleEditorTelemetry(rate, random = Math.random) {
  return (event) => random() < rate ? event : null;
}
function filterEditorTelemetry(names) {
  const allowed = new Set(names);
  return (event) => allowed.has(event.name) ? event : null;
}
function enrichEditorTelemetry(context) {
  return (event) => ({
    ...event,
    context: { ...event.context, ...typeof context === "function" ? context() : context }
  });
}
function createEditorTelemetryRecorder() {
  const events = [];
  return {
    clear: () => {
      events.length = 0;
    },
    events,
    sink: (event) => {
      events.push(event);
    }
  };
}
function emitEditorTelemetry(telemetry, name, attributes, options) {
  telemetry?.emit(name, attributes, options);
}
function countEditorTelemetryIssues(issues) {
  let warningCount = 0;
  for (const issue of issues) {
    if (issue.severity === "warning") {
      warningCount += 1;
    }
  }
  return { errorCount: issues.length - warningCount, issueCount: issues.length, warningCount };
}
function getEditorTelemetryErrorName(error) {
  if (typeof error === "object" && error !== null) {
    const name = error.name;
    if (typeof name === "string" && name.length > 0) {
      return name;
    }
  }
  return typeof error;
}
function defaultMonotonicNow() {
  return globalThis.performance?.now() ?? Date.now();
}
function createDefaultCorrelationIdFactory() {
  const randomUUID = globalThis.crypto?.randomUUID?.bind(globalThis.crypto);
  if (randomUUID) {
    return randomUUID;
  }
  let counter = 0;
  const prefix = Date.now().toString(36);
  return () => `${prefix}-${(counter += 1).toString(36)}`;
}
function safely(run, onError) {
  try {
    return run();
  } catch (error) {
    try {
      onError?.(error);
    } catch {
    }
    return void 0;
  }
}

export {
  editorTelemetrySchemaVersion,
  noopEditorTelemetrySink,
  createEditorTelemetry,
  sampleEditorTelemetry,
  filterEditorTelemetry,
  enrichEditorTelemetry,
  createEditorTelemetryRecorder,
  emitEditorTelemetry,
  countEditorTelemetryIssues,
  getEditorTelemetryErrorName
};
