# Aonica Launcher 0.1.0

A per-user Windows launcher built with WPF and .NET Framework 4.8. The initial download is a single executable packaged in a ZIP. No administrator privileges, separate game engine, or .NET SDK are needed to run it.

## First launch

1. Download the [starter archive](../Downloads/AonicaLauncher-win-x64.zip) from this repository and extract it to a permanent folder. This preview build has no Authenticode signature. Check its SHA-256 before use.
2. Run AonicaLauncher.exe. Keep this entry point or make a shortcut to it. It opens the activated launcher build, even after an update.
3. When a stable game release appears, choose **Install game** once. With automatic updates enabled the launcher checks at startup and every 30 minutes while open and idle. An active game blocks maintenance. Close the game and use Check for updates or wait for the next check.

Starter ZIP SHA-256

    1f6a3e15e0e372160074a1e93a280f707c944fd67502f3c13d8a6ce4f190143f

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

Output defaults to `%TEMP%\AonicaBuild`. Use -OutDir to choose a dedicated build directory. Tests use an isolated temporary installation and a simulated release server. The game fixture contains no playable code. The staged launcher probe loads the packaged interface. The rendered preview path is printed during testing.

## Update contract

Publish each component independently in this repository. Use a public, stable GitHub Release. Drafts, prereleases, unrelated tags and assets with different names are skipped. The updater considers the most recent 100 releases. Do not reuse version tags.

| Component | Example tag | Required asset | At ZIP root |
| --- | --- | --- | --- |
| Launcher | launcher-v0.1.1 | AonicaLauncher-win-x64.zip | AonicaLauncher.exe |
| Game | game-v0.1.0 | Aonica-win-x64.zip | Aonica.exe and its dependencies |

For the launcher, increment AssemblyVersion in App.cs first. The first three version components must equal the tag. Run the tests and attach the resulting launcher ZIP. For a game export, archive the contents of the build directory without a containing folder. Never package saves, personal settings or signing credentials.

The public GitHub Releases API supplies the asset size and SHA-256 digest. The launcher requires both, downloads over HTTPS, verifies the archive, checks extraction paths and stages the files under a new ID. It probes a new launcher before committing state and restarting. A failed transfer leaves the prior selection in place. The starter ZIP in Downloads is for initial installation and does not trigger an update.

This preview trusts the GitHub repository and its release administrators. A checksum from the same service cannot protect against a compromised publisher. Protect release access and add independent package signing before wide distribution. Downloads are limited to 8 GiB compressed and 16 GiB extracted. A cancelled download starts over. No background service runs after exit.

## Release smoke test

Check a clean install, a second launch with unchanged versions, one upgrade of each component, an offline launch and a rollback using disposable saves. Verify the app labels, persisted game path, save contents and installed file inventory. This requires actual published assets and is separate from the local tests.
