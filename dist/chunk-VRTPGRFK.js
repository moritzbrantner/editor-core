import {
  readEditorOperationLog
} from "./chunk-5NNIERTS.js";
import {
  EditorJsonParseError,
  EditorMigrationError,
  readEditorDocument,
  serializeEditorDocument
} from "./chunk-N3V74WF3.js";
import {
  createStableEditorJsonEquals,
  stableEditorJsonStringify
} from "./chunk-BKS7MGEC.js";

// src/testing.ts
var EditorAdapterContractError = class extends Error {
  issues;
  constructor(issues) {
    super(formatAdapterContractIssues(issues));
    this.name = "EditorAdapterContractError";
    this.issues = issues;
  }
};
function checkEditorDocumentAdapter(adapter, testCase) {
  const issues = [];
  try {
    const value = readEditorDocument(testCase.input, adapter, {
      migrations: testCase.migrations
    });
    if (testCase.expectIssues && testCase.expectIssues.length > 0) {
      issues.push(
        createAdapterIssue(
          testCase.id,
          "",
          `Expected ${testCase.expectIssues.length} issue(s), but the adapter accepted the input.`
        )
      );
    }
    if (testCase.expected !== void 0 && !editorAdapterValuesEqual(value, testCase.expected)) {
      issues.push(
        createAdapterIssue(
          testCase.id,
          "",
          `Expected ${stableEditorJsonStringify(testCase.expected)}, received ${stableEditorJsonStringify(value)}.`
        )
      );
    }
    if (testCase.roundtrip) {
      const serialized = serializeEditorDocument(value, adapter, { exportedAt: false });
      const roundtripped = readEditorDocument(serialized, adapter, {
        migrations: testCase.migrations
      });
      if (!editorAdapterValuesEqual(value, roundtripped)) {
        issues.push(
          createAdapterIssue(
            testCase.id,
            "",
            `Roundtrip changed the document from ${stableEditorJsonStringify(value)} to ${stableEditorJsonStringify(roundtripped)}.`
          )
        );
      }
    }
    return { issues, ok: issues.length === 0, value };
  } catch (error) {
    issues.push(...adapterIssuesFromError(testCase.id, error));
    issues.push(...compareExpectedIssues(testCase.id, testCase.expectIssues, issues));
    return { issues, ok: testCaseMatchesExpectedIssues(testCase.expectIssues, issues) };
  }
}
function assertEditorDocumentAdapter(adapter, cases) {
  const issues = cases.flatMap((testCase) => {
    const result = checkEditorDocumentAdapter(adapter, testCase);
    return result.ok ? [] : result.issues;
  });
  if (issues.length > 0) {
    throw new EditorAdapterContractError(issues);
  }
}
function checkEditorOperationLogAdapter(adapter, testCase) {
  const issues = [];
  try {
    const value = readEditorOperationLog(testCase.input, adapter, {
      migrations: testCase.migrations
    });
    if (testCase.expectIssues && testCase.expectIssues.length > 0) {
      issues.push(
        createAdapterIssue(
          testCase.id,
          "",
          `Expected ${testCase.expectIssues.length} issue(s), but the adapter accepted the input.`
        )
      );
    }
    if (testCase.expected !== void 0 && !editorAdapterValuesEqual(value, testCase.expected)) {
      issues.push(
        createAdapterIssue(
          testCase.id,
          "",
          `Expected ${stableEditorJsonStringify(testCase.expected)}, received ${stableEditorJsonStringify(value)}.`
        )
      );
    }
    return { issues, ok: issues.length === 0, value };
  } catch (error) {
    issues.push(...adapterIssuesFromError(testCase.id, error));
    issues.push(...compareExpectedIssues(testCase.id, testCase.expectIssues, issues));
    return { issues, ok: testCaseMatchesExpectedIssues(testCase.expectIssues, issues) };
  }
}
function assertEditorOperationLogAdapter(adapter, cases) {
  const issues = cases.flatMap((testCase) => {
    const result = checkEditorOperationLogAdapter(adapter, testCase);
    return result.ok ? [] : result.issues;
  });
  if (issues.length > 0) {
    throw new EditorAdapterContractError(issues);
  }
}
var editorAdapterValuesEqual = createStableEditorJsonEquals();
function adapterIssuesFromError(caseId, error) {
  if (error instanceof EditorJsonParseError) {
    return error.issues.map((issue) => createAdapterIssue(caseId, issue.path, issue.message));
  }
  if (error instanceof EditorMigrationError) {
    return [createAdapterIssue(caseId, "schemaVersion", error.message)];
  }
  return [
    createAdapterIssue(
      caseId,
      "",
      error instanceof Error ? error.message : "Adapter check failed."
    )
  ];
}
function compareExpectedIssues(caseId, expected, actual) {
  if (!expected || expected.length === 0) {
    return [];
  }
  const actualParseIssues = actual.map(({ path, message }) => ({ path, message }));
  if (editorAdapterValuesEqual(actualParseIssues, expected)) {
    return [];
  }
  return [
    createAdapterIssue(
      caseId,
      "",
      `Expected issues ${stableEditorJsonStringify(expected)}, received ${stableEditorJsonStringify(actualParseIssues)}.`
    )
  ];
}
function testCaseMatchesExpectedIssues(expected, actual) {
  if (!expected || expected.length === 0) {
    return actual.length === 0;
  }
  const actualParseIssues = actual.map(({ path, message }) => ({ path, message }));
  return editorAdapterValuesEqual(actualParseIssues, expected);
}
function createAdapterIssue(caseId, path, message, severity = "error") {
  return {
    caseId,
    message,
    path,
    severity
  };
}
function formatAdapterContractIssues(issues) {
  if (issues.length === 0) {
    return "Editor adapter contract failed.";
  }
  return issues.map((issue) => {
    const path = issue.path ? ` ${issue.path}` : "";
    return `${issue.caseId}${path}: ${issue.message}`;
  }).join("; ");
}

export {
  EditorAdapterContractError,
  checkEditorDocumentAdapter,
  assertEditorDocumentAdapter,
  checkEditorOperationLogAdapter,
  assertEditorOperationLogAdapter
};
