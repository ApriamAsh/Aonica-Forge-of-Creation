# Aonica Launcher

A per-user Windows launcher built with WPF and .NET Framework 4.8. Use the Windows installer and launch from the Start menu. No .NET SDK is needed to play.

## Repeated restarts or a blinking busy cursor

Install [launcher 0.1.2 or newer](https://github.com/ApriamAsh/Aonica-Forge-of-Creation/releases/latest/download/AonicaLauncherSetup.msi) over the existing installation. Open Aonica Launcher from Start after setup. Older versions could repeatedly open the same copy before reaching the update check. This fix keeps your games, saves and preferences. The two affected launchers are excluded from the rollback button. If a game was already installed, you may see **Play Aonica** or a game update.

## First launch

1. Close the launcher. Download the [Windows installer](https://github.com/ApriamAsh/Aonica-Forge-of-Creation/releases/latest/download/AonicaLauncherSetup.msi). This preview has no Authenticode signature. Check the [SHA-256 digests](../Downloads/stable.json) before use.
2. The installer places a starter in your local app data and adds a Start menu shortcut. Enable the optional desktop shortcut in the feature tree if desired. Windows Settings can uninstall the starter and shortcuts without deleting games, settings, active builds or saves.
3. Open **Aonica Launcher** from Start. Choose **Install game** once. Automatic checks run on startup, after exiting a game launched through the launcher and every 30 minutes while idle. An active game blocks maintenance.

Launcher 0.1.0 only reads old release attachments. Install the current MSI once to receive updates from the repository. Paused automatic launcher updates respect rollback. Windows Installed Apps shows the MSI version. The launcher footer shows the active version, which may have updated since installation.

## Maintenance

- **Overview** starts the installed game. The check button refreshes the feed without installing updates. Use Settings for manual installs or turn off both automatic switches for offline startup.
- **Manage** verifies the installed game against the local file inventory, repairs from the latest stable package, and rolls either component back one build. A rollback pauses that component’s automatic updates. Re-enable them in Settings when ready.
- **Backups** copy the saves directory to a timestamped ZIP. Restore keeps a second safety copy. A game rollback does not automatically downgrade campaign data. Restore a compatible save separately if required.
- **Storage** lives under `%LOCALAPPDATA%\Aonica\ForgeOfCreation`. The builds directory is disposable only through the cleanup control, which retains active and previous versions. Keep saves, mods and backups outside builds. Release notes are cached locally. Review logs before sharing them.
- **Recovery** if a newer launcher fails to open, run the original executable with `--recover` to activate that copy and pause launcher updates. For unreadable settings, close the launcher, preserve state.json and restore a readable state.json.bak. The saves directory is independent.
- **Game integration** the child process receives absolute directories in `AONICA_SAVES` and `AONICA_MODS`. The game must honor them and keep mutable settings outside its installation. Backups cover only AONICA_SAVES.

## Building and testing

From a Windows x64 machine with .NET Framework 4.8 and the .NET 8 SDK, run the following in a PowerShell session that permits local scripts.

    .\Launcher\build.ps1 -Test

Output defaults to `%TEMP%\AonicaBuild`. Use -OutDir to choose a dedicated build directory. Tests use an isolated temporary installation and a simulated release server. The game fixtures are small versioned test executables. The staged launcher probe loads the packaged interface. Run `./Release/startup-test.ps1` after packaging to exercise the full window startup twice with a temporary profile, including a previous installation with paused updates. The rendered preview path is printed during testing.

## Update contract

Use the [release scripts](../Release/README.md) for all releases. The launcher checks both the repository’s stable manifest and the last 100 public GitHub Releases. Each component uses its highest matching stable version. Drafts, prereleases, unrelated tags and assets with different names are skipped. Releases lists only the Windows installer. Both update packages live in the public repository. Never reuse version tags.

| Component | Example tag | Repository package | At ZIP root |
| --- | --- | --- | --- |
| Launcher | launcher-v0.1.2 | AonicaLauncher-win-x64.zip | AonicaLauncher.exe |
| Game | game-v0.4.1 | Aonica-win-x64.zip | Aonica.exe and its dependencies |

Both packages must include build.json alongside the executable. The component, version and build ID must match the executable’s metadata. The MSI installs the same launcher and build.json. Never package saves, personal settings or signing credentials.

The Releases API or repository manifest supplies file size and SHA-256. A conflict at the same version blocks that component. Downloads use fixed GitHub paths over HTTPS. The launcher verifies the archive, checks extraction paths, stages files separately, verifies embedded IDs and probes a new launcher before switching. A failed transfer leaves the prior selection in place.

This preview trusts the GitHub repository and its release administrators. A checksum from the same service cannot protect against a compromised publisher. Protect release access and add independent package signing before wide distribution. Downloads are limited to 8 GiB compressed and 16 GiB extracted. A cancelled download starts over. No background service runs after exit.

## Release smoke test

Check a clean install, a second launch with unchanged versions, one upgrade of each component, an offline launch and a rollback using disposable saves. Verify the app labels, persisted game path, save contents and installed file inventory. This requires actual published assets and is separate from the local tests.
