# Open in Gitlab

## Overview

**Open in Gitlab** is a Visual Studio Code extension that allows you to quickly open files from your project directly in Gitlab. With a simple right-click, you can navigate to the corresponding file in your organization's Gitlab instance.

## Features

- **Quick Access:** Open any file in Gitlab directly from VS Code.
- **Customizable Settings:** Point it at gitlab.com or any self-hosted Gitlab instance.
- **Seamless Integration:** Works from the VS Code explorer context menu and the command palette.

## Installation

| Editor | Link |
|--------|------|
| VS Code | [Install from Marketplace](https://marketplace.visualstudio.com/items?itemName=zacharysnewman.open-in-gitlab) |
| Cursor / other VS Code-compatible editors | [Install from Open VSX](https://open-vsx.org/extension/zacharysnewman/open-in-gitlab) |

Or search for **"Open in Gitlab"** in your editor's Extensions panel.

## Usage

1. **Configure the Extension Settings:**

   - Open VS Code settings (`Ctrl+,` or `Cmd+,`).
   - Search for **Open in Gitlab** to find the extension's settings.
   - Set the following configuration options:

     - **Instance URL (`openInGitlab.instanceUrl`):**

       - The URL of your Gitlab instance plus any group path (e.g., `https://gitlab.com/my-group` or `https://gitlab.mycompany.com/team`).

2. **Using the Extension:**

   - In the VS Code explorer, right-click on a file and select **Open in Gitlab**, or
   - Open a file in the editor and run **Open in Gitlab** from the command palette (`Ctrl+Shift+P` / `Cmd+Shift+P`).
   - The corresponding file will open in your default web browser via Gitlab.

## Configuration Options

The extension can be customized through the following settings:

### `openInGitlab.instanceUrl`

- **Type:** `string`
- **Default:** `"https://gitlab.com"`
- **Description:** The full URL of your Gitlab instance, including `https://` and any group or namespace path that comes before the repository name. Trailing slashes are ignored.

### `openInGitlab.basePath` _(deprecated)_

- **Type:** `string`
- **Default:** `""`
- **Description:** Replaced by `openInGitlab.instanceUrl`. If you set `basePath` in an earlier version and haven't set `instanceUrl`, its value is still used.

## Example Configuration

You should configure the extension settings as follows:

- **Instance URL:**

  `https://code.company.com/path`

With these settings, the extension constructs the Gitlab URL as:

```
https://code.company.com/path/<workspace-folder>/-/blob/<headBranchName>/<relativeFilePath>
```

## Troubleshooting

- **Incorrect URL Structure:**

  - Double-check that `instanceUrl` includes `https://` and the group path, and matches your organization's Gitlab URL structure.

## License

This extension is licensed under the MIT License.
