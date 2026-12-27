# Night Thoughts

**Say what's keeping you up, then go to sleep.** Night Thoughts is an Android app that records a thought and writes it down on the phone itself, with no account, server or internet permission.

[Try the demo in your browser](https://rohitmanvar.github.io/NightThoughts/) (sample data, no microphone)

| Tonight | Capture | Thoughts | One thought | Week |
|---|---|---|---|---|
| ![Tonight screen](docs/tonight.png) | ![Recording](docs/capture.png) | ![List grouped by night](docs/thoughts.png) | ![Transcript and waveform](docs/thought.png) | ![Seven nights as moons](docs/week.png) |

## What it does

- **One tap to record.** The button is tonight's real moon phase. It turns full while listening, and its glow follows your voice.
- **Record from the lock screen** with a Quick Settings tile. Your saved thoughts stay behind the lock.
- **Audio is saved first, then transcribed** with Whisper on the phone. If the app is closed halfway, it finishes next time.
- **Sorts thoughts** into to-dos, ideas and worries. To-dos wait on the first screen for the morning.
- **Nights, not dates.** A thought at 2 AM belongs to the evening before.
- **Search, edit, share and export** everything as Markdown.

## How it works

```
mic ──> .m4a file ──> SQLite row (pending) ──> queue ──> decode to 16 kHz WAV ──> Whisper ──> tags
        saved before anything else can fail             AudioDecoder.kt          whisper.rn
```

Decisions worth knowing about:

- **Whisper needs raw PCM.** `whisper.rn` skips a 44-byte header and reads the rest as 16 kHz samples, so an `.m4a` reaches the model as noise. The same clip and model gave "(water running)" from the raw file and a correct transcript once decoded. `AudioDecoder.kt` does this with Android's own `MediaCodec`.
- **Privacy is enforced by the build.** The release manifest removes the `INTERNET` permission, even if a library asks for it.
- **The lock screen exception is narrow.** The app may show over the lock screen only while the capture screen is open.

## Run it

You need Node 18+, JDK 17 and the Android SDK. The Whisper model is included in the repository.

```bash
npm install
npm run android
```

To run the browser demo at http://localhost:8090:

```bash
npm run web
```

Checks:

```bash
npm run typecheck && npm run lint && npm test
```

## Release signing

Release builds use the debug key unless these are set in `~/.gradle/gradle.properties`: `NIGHTTHOUGHTS_STORE_FILE`, `NIGHTTHOUGHTS_STORE_PASSWORD`, `NIGHTTHOUGHTS_KEY_ALIAS` and `NIGHTTHOUGHTS_KEY_PASSWORD`.

## Limits

- Android only. There is no iOS project yet.
- It uses Whisper's smallest model, so accuracy varies by language. Choosing your language in Settings helps.
- Nothing is backed up. Export before you uninstall.

## Built with

React Native 0.73, TypeScript, Kotlin, whisper.rn, op-sqlite, Notifee and React Navigation. Type is set in [Newsreader](docs/Newsreader-LICENSE.txt) (SIL Open Font License).
