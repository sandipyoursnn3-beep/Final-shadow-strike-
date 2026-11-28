# SHADOW STRIKE

A playable 2D side-view stickman action-shooter prototype built with Phaser 3 and packaged for Android using Capacitor.

## Features in this starter build

- Side-view arena with a hybrid open combat space and platforms
- Stickman player and enemy NPCs drawn in crisp vector-like 2D graphics
- Manual mouse/touch aiming and firing
- Keyboard and touch movement controls
- Jumping, reload, health, ammo, credits and score
- Four basic enemy behaviors (rifle, runner, heavy and sniper)
- Survival waves and a mission objective mode
- Main menu, HUD, pause, results and settings screens
- Synthesized shooting/reload/hit sounds
- GitHub Actions workflow to produce a debug APK

This is the first playable foundation, not a finished commercial game. More maps, full animation frames, weapon selection, saved progression, boss encounters and additional sound assets can be added in later iterations.

## Run locally

Requires Node.js 20+ (Node 22 recommended).

```bash
npm install
npm run dev
```

Open the local Vite URL in a browser. Use A/D or arrow keys to move, W/Space to jump, mouse to aim and hold left mouse button to fire. Press R to reload. On touch devices, use the on-screen controls and tap/drag in the arena to aim and fire.

## Build for Android locally

```bash
npm install
npm run build
npx cap add android
npx cap sync android
cd android
./gradlew assembleDebug
```

APK output:

`android/app/build/outputs/apk/debug/app-debug.apk`

If `android/` already exists, do not run `npx cap add android` again; run `npx cap sync android` instead.

## Build APK on GitHub

1. Create a new GitHub repository.
2. Upload the contents of this ZIP to the repository root. Make sure `.github/workflows/android-build.yml` is included.
3. Open the repository's **Actions** tab.
4. Select **Android APK Build**.
5. Click **Run workflow** (or push to `main` to trigger it).
6. Wait until the workflow finishes successfully.
7. Open the completed workflow run and find **Artifacts**.
8. Download `shadow-strike-debug-apk`.
9. Extract the downloaded artifact ZIP; it contains `app-debug.apk`.

The GitHub runner creates the Android platform with Capacitor, then builds a debug APK. A debug APK is suitable for personal testing. A Play Store release needs a separately configured release signing key.

## Controls

### Desktop
- A / D or Left / Right: move
- W / Space: jump
- Mouse: aim
- Hold left mouse: fire
- R: reload

### Android
- Left / right buttons: move
- Jump: jump
- Fire: hold to shoot toward the last touched/aimed point
- Reload: reload

## Project layout

```text
shadow-strike/
├── index.html
├── package.json
├── capacitor.config.json
├── src/
│   ├── main.js
│   └── style.css
├── public/
│   └── assets/
│       └── shadow-strike-logo.svg
└── .github/
    └── workflows/
        └── android-build.yml
```
