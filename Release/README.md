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
./Release/smoke.ps1 -PreviousGame
./Release/smoke.ps1 -Live -PreviousGame
./Release/smoke.ps1 -Live -Upgrade
```

The smoke test uses a new temporary directory, validates both packages, runs hidden startup probes and checks rollback and save preservation. Omit `-Upgrade` for a clean install. It never uses the player's installation.

## Distribution

Pushing a changed stable manifest and its verified packages to main publishes to launchers from 0.1.1 onward. Only the two fixed ZIP filenames can be downloaded. GitHub cache propagation can delay an update. A size, checksum or version mismatch blocks installation.

Every game update must ship its changed code, tested game ZIP and a new game version in the same commit. The publishing check rejects changed runtime code with an unchanged component version. By default the next game update after 0.4.1 is 0.4.2. Launcher changes use their own sequence.

The workflow verifies the archive, build ID and executable, and records each version in a Git tag. A game tag has no published GitHub Release. A launcher tag publishes only the tested MSI on the Releases page. GitHub also supplies source archives automatically. The repository and update files are public. The installer is the supported entry point. Players using the original 0.1.0 launcher need the current installer once.

After a push, verify the new tag, confirm that only installers are attached to public releases and run the live smoke test. Never retarget an existing tag.
