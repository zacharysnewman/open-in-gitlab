// Unit tests for the "Open in Gitlab" command. They run in plain Node
// (`npm test`) against a stubbed `vscode` module, so no VS Code download
// is needed.
import { test, beforeEach } from "node:test";
import * as assert from "node:assert/strict";
import * as path from "path";
import Module = require("module");

interface Scenario {
  /** Path module the extension sees: posix, or win32 to simulate Windows. */
  pathModule: typeof path.posix;
  workspace?: string;
  activeFile?: string;
  branch: string;
  config: Record<string, string>;
}

const defaultScenario = (): Scenario => ({
  pathModule: path.posix,
  workspace: "/work/myrepo",
  branch: "main",
  config: {},
});

let scenario = defaultScenario();
let opened: string[];
let errors: string[];

const fileUri = (fsPath: string) => ({ fsPath });

const vscodeStub = {
  commands: {
    registerCommand: (id: string, fn: (...args: unknown[]) => unknown) => {
      commands[id] = fn;
      return { dispose() {} };
    },
    executeCommand: async () => undefined,
  },
  window: {
    get activeTextEditor() {
      return scenario.activeFile
        ? { document: { uri: fileUri(scenario.activeFile) } }
        : undefined;
    },
    showErrorMessage: async (message: string) => {
      errors.push(message);
    },
    showWarningMessage: async () => undefined,
  },
  workspace: {
    getWorkspaceFolder: (uri: { fsPath: string }) => {
      const ws = scenario.workspace;
      return ws && uri.fsPath.startsWith(ws)
        ? { name: scenario.pathModule.basename(ws), uri: fileUri(ws) }
        : undefined;
    },
    getConfiguration: () => ({
      get: (key: string, fallback?: string) =>
        key in scenario.config ? scenario.config[key] : fallback,
      inspect: (key: string) =>
        key in scenario.config
          ? { key, globalValue: scenario.config[key] }
          : { key },
    }),
  },
  extensions: {
    getExtension: () => ({
      exports: {
        getAPI: () => ({
          getRepository: () => ({
            state: { HEAD: { name: scenario.branch } },
          }),
          repositories: [],
        }),
      },
    }),
  },
  env: {
    openExternal: async (uri: { toString(): string }) => {
      opened.push(uri.toString());
      return true;
    },
  },
  Uri: { parse: (value: string) => ({ toString: () => value }) },
};

const commands: Record<string, (...args: unknown[]) => unknown> = {};

// Serve the stub for `vscode`, and the scenario's path flavour for `path`.
const loader = Module as any;
const originalLoad = loader._load;
loader._load = function (request: string, ...rest: unknown[]) {
  if (request === "vscode") {
    return vscodeStub;
  }
  if (request === "path") {
    return new Proxy(path.posix, {
      get: (_, prop) => Reflect.get(scenario.pathModule, prop),
    });
  }
  return originalLoad.call(this, request, ...rest);
};

const extension = require("../extension");
extension.activate({ subscriptions: [] });

/** Runs the command; `file` is the explorer selection, or none for the palette. */
function run(file?: string) {
  commands["openInGitlab.open"](file ? fileUri(file) : undefined);
}

beforeEach(() => {
  scenario = defaultScenario();
  opened = [];
  errors = [];
});

test("command palette with no uri opens the active editor's file (#1)", () => {
  scenario.activeFile = "/work/myrepo/src/a.ts";
  scenario.config = { instanceUrl: "https://gitlab.com/group" };
  run();
  assert.deepEqual(opened, [
    "https://gitlab.com/group/myrepo/-/blob/main/src/a.ts",
  ]);
});

test("command palette with no file open shows an error instead of crashing (#1)", () => {
  run();
  assert.equal(opened.length, 0);
  assert.equal(errors.length, 1);
});

test("explorer selection builds a valid https:// URL", () => {
  scenario.branch = "dev";
  scenario.config = { instanceUrl: "https://gitlab.example.com/team/" };
  run("/work/myrepo/src/a.ts");
  assert.deepEqual(opened, [
    "https://gitlab.example.com/team/myrepo/-/blob/dev/src/a.ts",
  ]);
});

test("defaults to gitlab.com when nothing is configured", () => {
  run("/work/myrepo/a.ts");
  assert.deepEqual(opened, ["https://gitlab.com/myrepo/-/blob/main/a.ts"]);
});

test("a legacy basePath setting keeps working when instanceUrl is unset", () => {
  scenario.config = { basePath: "https://code.company.com/path" };
  run("/work/myrepo/a.ts");
  assert.deepEqual(opened, [
    "https://code.company.com/path/myrepo/-/blob/main/a.ts",
  ]);
});

test("instanceUrl wins over a legacy basePath", () => {
  scenario.config = {
    basePath: "https://old.example.com",
    instanceUrl: "https://new.example.com",
  };
  run("/work/myrepo/a.ts");
  assert.deepEqual(opened, ["https://new.example.com/myrepo/-/blob/main/a.ts"]);
});

test("Windows file paths become forward slashes in the URL", () => {
  scenario.pathModule = path.win32;
  scenario.workspace = "C:\\work\\myrepo";
  run("C:\\work\\myrepo\\src\\a.ts");
  assert.deepEqual(opened, ["https://gitlab.com/myrepo/-/blob/main/src/a.ts"]);
});
