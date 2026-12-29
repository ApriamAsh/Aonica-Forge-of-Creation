# Releasing Aonica on Windows

The two counters live in [stable.json](../Downloads/stable.json). A normal development build stays in temporary storage and does not change the channel. To prepare a release run exactly the command for the component being published from the repository root in PowerShell 7. Use specific notes describing the update.

```powershell
./Release/prepare.ps1 -Component game -Notes 'Describe game changes'
./Release/prepare.ps1 -Component launcher -Notes 'Describe launcher changes'
```

The default bump is Patch. Use `-Bump Minor` for features or `-Bump Major` for a breaking release. Commit the selected ZIP, manifest and, for the launcher, the MSI together. Never manually replace a published package or reuse a tag. Use the latest main branch as your baseline. See the [game](../Game/README.md) and [launcher](../Launcher/README.md) prerequisites. The installer uses WiX 4.0.6 restored from NuGet to temporary storage. MSI version fields are limited to 255.255.65535.

Each run generates an independent serial appended to the component and version. The embedded Windows file version, assembly version, product version and build.json are checked against the channel. The MSI uses the launcher version and includes exactly the launcher payload. Desktop caches are isolated by game build ID. Save schema and map generator versions are independent.

Before committing, check both packages against HEAD and exercise upgrades from the original pair. Use the same tests with `-Live` after publication.

```powershell
./Release/verify.ps1
./Release/smoke.ps1 -Upgrade
./Release/smoke.ps1 -Live -Upgrade
```

The smoke test uses a new temporary directory, validates both packages, runs hidden startup probes and checks rollback and save preservation. Omit `-Upgrade` for a clean install. It never uses the player's installation.

## Distribution

Pushing a changed stable manifest and its verified packages to main publishes to launchers from 0.1.1 onward. Only the two fixed ZIP filenames can be downloaded. GitHub cache propagation can delay an update. A size, checksum or version mismatch blocks installation.

For 0.1.0 launchers, also publish standard GitHub Releases. Each release needs the exact matching ZIP from Downloads under the component tag, for example `launcher-v0.1.1` or `game-v0.2.0`. Use the same ZIP bytes on both channels. Include the MSI with launcher releases. The publishing script supports GitHub Actions on main with the previous commit supplied to `verify.ps1 -Previous <commit> -Publish`. It validates both packages before publishing, skips unchanged components and refuses to retarget existing tags.
