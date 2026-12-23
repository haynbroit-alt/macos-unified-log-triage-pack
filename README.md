# macOS Unified Log Triage Pack

A compact, offline-first field guide for collecting and triaging macOS Unified Logs. It includes practical predicate starting points for authentication, TCC/privacy decisions, Gatekeeper/XProtect assessments, persistence clues, and removable media. It is a triage aid—not an endpoint detection product or a complete audit trail.

This pack contains original guidance based on public Apple documentation and a clearly synthetic fixture. It contains no real device logs, user data, credentials, or private material. Collection commands are examples for an authorized Mac; the automated smoke test does not invoke macOS commands or inspect a host.

## Pin and license

| Field | Value |
| --- | --- |
| Scope | `skills` |
| SHA-256 | `35093c45c92fa5fc397df36747154486aae94e5b473ad97f00952fd3df8204db` |
| State root | `sha256-71337798dd362b88a7c9d8f8c83a986e355688fb1e484a311552f264c84f1697` |
| License | Apache-2.0 |

The exported Knowledge Image is `verification/skills.v5`. A receipt verifies image integrity and query replay; it does not prove that a security event happened or did not happen.

## Verify the published image and receipt

With Node.js and npm/npx available, run these commands from this repository. The first run may download the pinned CLI version.

```bash
npx --yes @knolo/cli@6.2.11 receipt verify verification/search.receipt.json --pack verification/skills.v5
npx --yes @knolo/cli@6.2.11 receipt cite verification/search.receipt.json --pack verification/skills.v5
```

Or run both checks together and run the synthetic-fixture smoke test:

```bash
npm run verify
npm test
```

The committed outputs are in `verification/search.verify.json` and `verification/search.cite.json`. The receipt bundle is `verification/search.receipt.json`; its `byteSha256` and `stateRoot` must match the pin above. The receipt query is public and uses only this pack's guidance.

## Rebuild the exported Knowledge Image

The image builder uses Knolo's source-workspace packages. To reproduce the image from this standalone repository, clone both repositories and copy this repository's committed files into Knolo's example path:

```bash
git clone https://github.com/haynbroit-alt/macos-unified-log-triage-pack.git
git clone https://github.com/HiveForensics-AI/knolo-core.git
mkdir -p knolo-core/examples/macos-unified-log-triage-pack
git -C macos-unified-log-triage-pack archive HEAD | tar -x -C knolo-core/examples/macos-unified-log-triage-pack
cd knolo-core
npm ci
npm run build --workspace @knolo/core
npm run build --workspace @knolo/box
node examples/macos-unified-log-triage-pack/build.mjs
node examples/macos-unified-log-triage-pack/verify.mjs
node --test examples/macos-unified-log-triage-pack/smoke.test.mjs
```

The builder exports under Apache-2.0 and uses isolated temporary publisher state. It does not include memory or transcripts. The smoke test checks the synthetic fixture and receipt round-trip; it does not execute macOS collection commands.

## Included guides

- `skills/unified-log-collection`: collect a bounded `.logarchive`, record the host/version, and hash the original archive.
- `skills/unified-log-triage`: focused NSPredicate examples for common triage questions.
- `skills/unified-log-privacy`: retention, redaction, archive compatibility, and interpretation limits.
- `fixtures/synthetic-unified-log.jsonl`: fabricated sample records for offline smoke checks only.

## Quick collection on an authorized Mac

First inspect the options available on that Mac and record its OS version. Some `log` operations require root privileges.

```bash
sw_vers -productVersion
log help
log help collect
case_dir="$HOME/Desktop/unified-log-case-$(date +%Y%m%d-%H%M%S)"
mkdir -m 700 -p "$case_dir"
archive="$case_dir/system.logarchive"
sudo log collect --last 3h --output "$archive"
shasum -a 256 "$archive" > "$archive.sha256"
```

Keep the archive on an access-controlled device. It can contain sensitive operational details. Do not run `log config` or `log erase` as part of this workflow. To read an archive, use `log show` or Console; the binary archive is not intended to be searched directly with `grep`.

## Predicate starting points

These predicates use keys and syntax documented for `log show --predicate` in `log(1)`. Process and subsystem names are versioned starting points, not stable detections. Validate them against the target Mac's `sw_vers -productVersion`, `log help`, and archive contents before relying on them. In particular, `subsystem` is available only for messages emitted through the `os_log` APIs.

```bash
archive="$HOME/Desktop/unified-log-case/system.logarchive"
# sudo / SSH authentication-related messages
log show --archive "$archive" --style compact \
  --predicate 'process == "sudo" OR process == "sshd"'
# TCC permission decisions: tccd and/or a TCC subsystem, if present
log show --archive "$archive" --style compact \
  --predicate 'process == "tccd" OR subsystem CONTAINS[c] "TCC"'
# Gatekeeper assessment / XProtect-related process names, if present
log show --archive "$archive" --style compact \
  --predicate 'process == "syspolicyd" OR process CONTAINS[c] "XProtect"'
# Persistence clues; this does not enumerate all launch items or file changes
log show --archive "$archive" --style compact \
  --predicate 'process == "launchd" OR eventMessage CONTAINS[c] "LaunchAgent" OR eventMessage CONTAINS[c] "LaunchDaemon"'
# Removable-media clues; absence is not proof that no device was connected
log show --archive "$archive" --style compact \
  --predicate 'process CONTAINS[c] "diskarbitration" OR subsystem CONTAINS[c] "DiskArbitration" OR eventMessage CONTAINS[c] "/Volumes/"'
```

Start with the default message level. Add `--info` or `--debug` only when the question warrants it and the additional volume and sensitivity are acceptable. A missing hit can reflect a different process/subsystem name, privacy redaction, logging configuration, retention, or an event that was never logged.

## Evidence and limits

Unified Logging uses memory and on-disk stores. Apple documents that debug messages are generally not persisted by default, info messages may require collection to persist, and retained messages are subject to storage limits and purging. There is no fixed retention period to assume. Privacy formatting can hide interpolated values, so a blank or redacted field is not evidence that the event did not occur.

An archive produced by a newer system may not be readable by an older `log` binary. Record the OS version and CLI help output with the case notes, and use a compatible reader. Preserve the original archive and hash; perform filtering on a working copy when practical.

## Public references

- [Apple: Logging](https://developer.apple.com/documentation/os/logging)
- [Apple: Viewing Log Messages](https://developer.apple.com/documentation/os/viewing-log-messages)
- [Apple: Generating Log Messages from Your Code](https://developer.apple.com/documentation/os/generating-log-messages-from-your-code)
- [Apple: OSLog Privacy](https://developer.apple.com/documentation/os/oslogprivacy)
- [`log(1)` manual: collect, show, stats, predicates](https://www.manpagez.com/man/1/log/)

## License

Apache-2.0. See [LICENSE](LICENSE).
