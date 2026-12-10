import * as vscode from "vscode";
import * as path from "path";

export function activate(context: vscode.ExtensionContext) {
  let disposable = vscode.commands.registerCommand(
    "openInGitlab.open",
    (uri?: vscode.Uri) => {
      // When run from the command palette no uri is passed: use the active editor.
      const resolvedUri = uri ?? vscode.window.activeTextEditor?.document.uri;

      if (!resolvedUri) {
        vscode.window.showErrorMessage(
          "Open in Gitlab: No file is currently open."
        );
        return;
      }

      const workspaceFolder = vscode.workspace.getWorkspaceFolder(resolvedUri);

      if (!workspaceFolder) {
        vscode.window.showErrorMessage("Workspace folder not found.");
        return;
      }

      const instanceUrl = getInstanceUrl();

      if (!instanceUrl) {
        vscode.window.showErrorMessage(
          "Open in Gitlab: instanceUrl is not configured. Please set it in your settings."
        );
        return;
      }

      // Extract repository name from workspace folder
      const repoName = workspaceFolder.name;
      const branch = getRepoHeadName(resolvedUri);

      // Get the file path relative to the repository root, using URL separators
      const relativeFilePath = path
        .relative(workspaceFolder.uri.fsPath, resolvedUri.fsPath)
        .split(path.sep)
        .join("/");

      // Construct the Gitlab URL
      const gitlabUrl = [instanceUrl, repoName, "-/blob", branch, relativeFilePath]
        .filter(Boolean)
        .join("/");

      console.log("GitLab URL:", gitlabUrl);

      vscode.env.openExternal(vscode.Uri.parse(gitlabUrl));
    }
  );
  context.subscriptions.push(disposable);
}

/**
 * Reads `instanceUrl`, falling back to the deprecated `basePath` setting when
 * only that one has been set, and strips any trailing slashes.
 */
function getInstanceUrl(): string {
  const config = vscode.workspace.getConfiguration("openInGitlab");
  const isSet = (key: string) => {
    const i = config.inspect<string>(key);
    return (
      i?.globalValue !== undefined ||
      i?.workspaceValue !== undefined ||
      i?.workspaceFolderValue !== undefined
    );
  };

  const url =
    !isSet("instanceUrl") && isSet("basePath")
      ? config.get<string>("basePath", "")
      : config.get<string>("instanceUrl", "https://gitlab.com");

  return url.trim().replace(/\/+$/, "");
}

function getRepoHeadName(workspaceUri: vscode.Uri): string {
  const gitExtension = vscode.extensions.getExtension("vscode.git")?.exports;
  if (!gitExtension) {
    vscode.window.showErrorMessage("Git extension is not available.");
    return "";
  }

  const api = gitExtension.getAPI(1);
  const repository =
    api.getRepository(workspaceUri) ?? api.repositories[0];

  if (!repository) {
    vscode.window.showErrorMessage(
      "Open in Gitlab: No git repository found for this file."
    );
    return "";
  }

  const headName = repository.state.HEAD?.name;

  if (!headName) {
    vscode.window.showErrorMessage(
      "Open in Gitlab: No head found. Make sure you're in an initialized git repository."
    );
    return "";
  }

  return headName;
}

export function deactivate() {}
