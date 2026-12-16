On October 12th I built and signed a React Native app on a normal `ubuntu-24.04` GitHub runner. Then I installed it on my iPhone and it opened. My exact words [on Twitter](https://x.com/siddarthkay/status/2109664117296701859) were "Holy shit it works."

![The app running on my iPhone, next to the green Linux job that built it](/blog/react-native-ios-on-linux-iphone.jpg "wide")

There is no macOS runner in that job, no `xcodebuild` and no CocoaPods. The first working run took 18m 42s. The next one had caches and took 10m 18s.

I run Macs for CI, so I wanted to know how much of an iOS build really needs one. Turns out, not that much.

## Two things made this possible

**React Native 0.87 ships experimental Swift Package Manager support.** Running `npx react-native spm` generates three local Swift packages under `ios/build/` (headers, codegen output, autolinked modules) and downloads prebuilt `React`, `ReactNativeDependencies` and `hermes-engine` frameworks. The Podfile stops doing any work.

**[xtool](https://github.com/xtool-org/xtool) builds a Swift package into an iOS app on Linux.** It uses the Swift toolchain's clang, links with `lld`, signs the result and talks to Apple's developer API for certificates and profiles.

So React Native can now give me Swift packages, and xtool can build Swift packages. I wanted to see if they work together.

![How the Linux build fits together: React Native generates Swift packages, xtool compiles, links and signs them on Ubuntu, and an IPA comes out](/blog/react-native-ios-on-linux.svg)

## They did not work together

React Native keeps its runtime frameworks out of the Swift package graph on purpose. SwiftPM can't switch a binary target between debug and release, and exposing `React.xcframework` as one puts a second `module React` in front of the compiler. In an Xcode project, React Native solves this by injecting linker flags and a copy phase. xtool had no equivalent.

So I [forked xtool](https://github.com/siddarthkay/xtool/tree/prebuilt-frameworks) and added two keys to `xtool.yml`:

```yaml
version: 1
bundleID: sh.xtool.rnpoc
product: XtoolRN
infoPath: ios/Support/Info.plist

frameworks:
  - ios/build/xcframeworks/$(CONFIGURATION)/React.xcframework
  - ios/build/xcframeworks/$(CONFIGURATION)/ReactNativeDependencies.xcframework
  - ios/build/xcframeworks/$(CONFIGURATION)/hermes-engine.xcframework

prebuild:
  - npx react-native bundle --platform ios --dev false --entry-file index.js --bundle-output ios/build/js/main.jsbundle --assets-dest ios/build/js

resources:
  - ios/build/js/main.jsbundle
  - ios/build/js/assets
```

`frameworks` links and embeds a prebuilt framework without showing its module map to your code. `prebuild` runs shell commands first, which is where the JS bundle comes from. Neither key knows anything about React Native.

After that the app only needs a normal `Package.swift`.

## The bugs between macOS and Linux

It built fine on my Mac. Then I tried it in a Linux container and things started breaking.

**React Native's scripts shell out to Apple tools.** `flavored-frameworks.js` calls `plutil` to read a plist and `otool` to check that a framework is dynamic. Neither exists on Linux. I patched in a small XML plist reader, and replaced `otool` with a check of the Mach-O header for the `MH_DYLIB` file type.

**The Hermes framework has two names.** `hermes-engine.xcframework` contains `hermesvm.framework`. xtool assumed the two names match, so it looked for a file that wasn't there. It now reads the name from the xcframework's `Info.plist`.

**You can't delete the Podfile.** Nothing uses CocoaPods any more, but the React Native CLI finds your iOS project by looking for a Podfile. Remove it and `npx react-native spm` fails with `CLI config did not provide project.ios.sourceDir`.

**Apple's linker also signs your app.** `ld` ad-hoc signs arm64 binaries as it links them. `lld` does not, and the simulator refuses to launch an unsigned executable. xtool now ad-hoc signs simulator builds when the host isn't a Mac. After that, the `.app` built in the Linux container launched on my Mac's simulator untouched.

**macOS `tar` packed extra files.** My SDK archive carried AppleDouble files, so the Linux build tripped over something called `._MacOSX.platform` and died with `Could not initialize build system`. One `find sdk -name '._*' -delete` fixed it.

## Signing

The workflow logs in with an App Store Connect API key, then builds and signs in one command:

```bash
xtool dev build --configuration release --sign --ipa \
  --device-udid "$DEVICE_UDID" --device-name "CI device"
```

I got one good build out of this. On the next push it compiled everything and then failed:

```
409 ENTITY_ERROR
You already have a current Development certificate
or a pending certificate request.
```

A GitHub runner is wiped after each job, so it has no memory of the certificate it made last time. It asks Apple for a new one, and Apple says no. For anything past an experiment, create the certificate once, store it as a secret and import it in each job.

## Where the 10 minutes go

```table
Step | Time
Build xtool from my fork | 4m35s
Install the iOS SDK | 1m30s
Free up disk space | 1m07s
Build and sign the IPA | 0m51s
Install Swift 6.4 | 0m48s
Everything else | 1m27s
```

This is the second run, the one with caches. Most of it is setup that could go into a container image. Building my app takes less than a minute.

## What is missing

- **You still need Apple's SDK.** I took it from Xcode on my Mac with `xtool sdk build` and keep it in a private release. Apple has rules about where you can use it, so read the licence first.
- **My app is just the React Native template.** A real app has a lot more native modules. Each one needs a `Package.swift`. `npx react-native spm scaffold` can make one from a podspec.
- **No Expo.** React Native's Swift package mode did not support it when I tried.
- **No asset catalogs or storyboards.** So the launch screen from the template is gone.
- **No App Store upload.** I only tried a development build on my own phone.
- **Use React Native 0.88 or newer.** I used 0.87.1, which does not support scenes. Apple says apps built with the iOS 27 SDK need that to open on iOS 27. I found out about this [in another app](/blog/ios-27-uiscene-launch-crash).

## So do you still need a Mac?

For the build, no.

I would not move a real app to this yet. I want to get my changes into xtool first, and then try it with a bigger app.

If that works, we can probably get rid of macOS CI for iOS apps. Which is a bit funny, because [running macOS CI](https://bladerunner.sh) is my side project.

Fin.
