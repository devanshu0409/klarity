# Klarity

Klarity is an open-source desktop client for Apache Kafka. It lets you browse and search messages, decode Protobuf, FlatBuffers and Avro payloads into readable JSON, inspect and administer topics and consumer groups, and produce test messages, all from a native app with no JVM and no server to deploy.

It runs on Windows, macOS and Linux and is built with Electron, React and TypeScript.

## Why Klarity

- **Binary payloads are first-class.** Most Kafka GUIs show Protobuf and FlatBuffers as opaque bytes. Klarity decodes them using your own schemas, and lets you fall back to JSON, text or a hex dump for any message.
- **Safe by default.** Destructive actions ask you to type the resource name to confirm. Read-only mode is enforced in the app's main process, not only hidden in the UI, so a read-only cluster profile cannot be written to by accident.
- **Credentials stay protected.** Passwords and SASL secrets are encrypted with your operating system's keychain and never written to disk in plaintext.
- **Fast on big clusters.** Message lists are virtualized, searches run as cancellable background jobs, and cluster metadata is cached rather than re-fetched on every click.

## Features

### Cluster connections

- Save any number of cluster profiles, duplicate them, and test a connection before saving.
- Authentication: SASL `PLAIN`, `SCRAM-SHA-256` and `SCRAM-SHA-512`.
- TLS, including an option to accept self-signed certificates for development clusters.
- Optional Confluent Schema Registry URL per profile.
- Read-only mode per profile, enforced in the main process.
- Secrets are stored using Electron `safeStorage` (Windows DPAPI, macOS Keychain, Linux libsecret).

### Topics and brokers

- Topic list with search, plus a detail panel showing partitions, replicas, in-sync replicas, offsets and configuration.
- Create topics, edit topic configuration, add partitions and delete topics. Irreversible actions require typing the topic name to confirm.
- Broker list and per-broker configuration.

### Message browsing

- **Search** a topic across all partitions or one, from a starting offset or a time range, with a case-insensitive contains-filter on the decoded text. Combine terms with `&&` (all must match) and `||` (any may match). Searches look at the most recent messages by default, with an option to scan from the beginning of the topic.
- **Peek** a single record at a known partition and offset.
- **Live tail** a topic as new messages arrive.
- Searches and tails run as cancellable jobs, so a large scan never freezes the UI. You can run several searches side by side in tabs.
- Results are virtualized, so very large result sets stay responsive.
- Inspect each record's key, value, headers, timestamp, partition, offset and size.
- Switch how a payload is displayed without changing how the topic is decoded: **Auto**, **JSON**, **Text** or **Hex**.
- **Find in value** with Ctrl+F (Cmd+F on macOS): highlights every match, shows a match counter, jumps between matches with Enter and Shift+Enter, and has a match-case toggle.
- Save a message's exact value bytes to a file, or export result rows to CSV or JSON.

### Decoding and schemas

- **Protobuf**: load `.proto` files, or import compiled message classes from jars and recover their descriptors automatically.
- **FlatBuffers**: register `.fbs` schemas and decode with the `flatc` compiler.
- **Avro** and other Schema Registry formats: decoded through Confluent's wire format.
- Configure the key and value serde per topic, and use the built-in "try it" test to check a schema against a real message before saving it.
- Decode errors are shown inline, with the raw bytes still available, instead of hiding the message.

### Consumer groups

- List and describe consumer groups, including members, assignments and state.
- Live lag monitoring with a trend sparkline.
- Reset offsets with a preview of the result before applying. Supports all five strategies.
- Delete groups that are no longer in use.

### Producing messages

- Send a single message, or produce from a file with the file's bytes sent untouched.
- Encode the payload as JSON, string, Protobuf, FlatBuffers or Avro (via Schema Registry).
- Set headers and choose an explicit partition.

### Application

- Light and dark themes.
- Update checks against GitHub Releases for packaged Windows and Linux builds.

## Status and known limitations

Klarity is early software (see the version on the Releases page). Please keep these in mind:

- **Load testing and verify-consumption are not implemented yet.** The IPC channels exist but are stubs.
- **`flatc` is not bundled.** FlatBuffers decoding needs the `flatc` binary. Point to it in Settings or put it on your `PATH`.
- **Schema Registry and Avro support is untested** against a live registry.
- **macOS builds are not notarized and do not auto-update.** See [macOS first launch](#macos-first-launch).
- Very large clusters: the consumer group list shows names only above 200 groups, and loads state and topics once you select a group.
- Not planned for v1: Kafka Connect, ksqlDB, ACL management, ZooKeeper browsing and multi-user server deployment.

## Install

Download the installer for your platform from the [Releases](https://github.com/devanshu0409/klarity/releases) page.

| Platform | Download |
|---|---|
| Windows | `Klarity-<version>-x64.exe` installer, or the portable `.zip` |
| macOS (Apple Silicon) | `Klarity-<version>-arm64.dmg` |
| macOS (Intel) | `Klarity-<version>-x64.dmg` |
| Linux | `Klarity-<version>.AppImage` |

On Linux, make the AppImage executable first: `chmod +x Klarity-*.AppImage`.

### Windows

The installer is unsigned, so Windows SmartScreen may warn you. Choose **More info**, then **Run anyway**.

### macOS first launch

macOS builds are ad-hoc signed but not notarized, because notarization needs a paid Apple Developer account. On first launch:

1. Open the `.dmg` and drag Klarity into **Applications**.
2. Right-click Klarity, choose **Open**, then choose **Open** again. On recent macOS versions you may need **System Settings, Privacy & Security, Open Anyway** instead.

If macOS says the app is damaged or cannot be opened, remove the quarantine flag that was added when it was downloaded:

```bash
xattr -cr /Applications/Klarity.app
```

macOS builds do not auto-update. Download new versions from the Releases page.

## Development

Requires Node.js 22 and npm.

```bash
git clone https://github.com/devanshu0409/klarity.git
cd klarity
npm ci
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | Run the app with hot reload |
| `npm run typecheck` | Type-check the main, renderer and test projects |
| `npm test` | Run the Vitest suites |
| `npm run build` | Build the app into `out/` |
| `npm run dist` | Build an installer for the current platform |
| `npm run dist:win` | Build the Windows installer and zip |
| `npm run dist:mac` | Build the macOS dmg and zip (macOS only) |
| `npm run pack:local` | Package an unpacked Windows build without electron-builder |

Continuous integration runs typecheck, tests and a build on every push to `main` and on pull requests.

### Releasing

Pushing a tag that starts with `v` runs the **Build installers** workflow. It builds Windows, macOS and Linux installers and attaches them, plus the `latest*.yml` update manifests, to a GitHub Release.

```bash
# set "version" in package.json first, then:
git tag v0.2.0
git push origin v0.2.0
```

### Project layout

```
src/main       Electron main process: Kafka clients, decoding, storage, IPC handlers
src/preload    contextBridge that exposes the typed IPC API to the renderer
src/renderer   React user interface
src/shared     IPC contract and types shared by main and renderer
tests          Vitest suites
```

The renderer never talks to Kafka directly. Every operation goes through the typed IPC contract in `src/shared/ipc.ts`, and Kafka clients live only in the main process.

## Contributing

Issues and pull requests are welcome. Please run `npm run typecheck` and `npm test` before opening a pull request.

## License

Apache-2.0. See [LICENSE](LICENSE).
