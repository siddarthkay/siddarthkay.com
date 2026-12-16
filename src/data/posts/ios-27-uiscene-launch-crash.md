On September 29th someone opened [an issue](https://github.com/siddarthkay/syncup/issues/80) on SyncUp titled "App won't start - iOS 27". The logo showed up, then the app crashed. The previous version had worked for them. A second person replied with "exact same issue".

I had not touched the code that crashed since the first release. But I had changed the Xcode on my CI machine, and I did not notice.

## How to fix it

Your crash log probably says this:

```
Application failed to launch: UIScene life cycle is required
for apps built with this SDK.
```

Or it stops in `_UIApplicationEvaluateRuntimeIssueForNoSceneLifecycleAdoption` with an `EXC_BREAKPOINT`, before any JavaScript runs.

The fix depends on what you use:

- **React Native:** upgrade to 0.88 or newer. The maintainers [said they can't backport it](https://github.com/react/react-native/issues/58545), because the change also touches deep links and how `Dimensions` reports the window size.
- **Expo SDK 58 or newer:** it's on by default.
- **Expo SDK 57:** update to `expo` 57.0.23 and `expo-build-properties` 57.0.20 or later, then opt in and regenerate your iOS project:

```js
{
  "expo": {
    "plugins": [
      ["expo-build-properties", { "ios": { "enableSceneSupport": true } }]
    ]
  }
}
```

If you can't upgrade right now, or you keep your own `ios/` folder, [the manual fix](#the-manual-fix) is below.

## Why the old version still worked

For years an iOS app created its window in the `AppDelegate`. Apple wants that to happen in a scene delegate, and has been logging warnings about it since iOS 18.4. With iOS 27 the warning became a crash. [Apple's wording](https://developer.apple.com/documentation/uikit/transitioning-to-the-uikit-scene-based-life-cycle):

> Beginning in iOS 27 [...] apps built with the latest SDK must adopt the scene-based life cycle or they fail to launch.

So it depends on the Xcode you build with. Build with Xcode 26 and the app opens on iOS 27. Build the same code with Xcode 27 and it crashes. You get no build error, and my app passed App Store review too.

## How I upgraded Xcode without noticing

![Timeline: Xcode 26.4.1 on September 24th, Xcode 27.0 on September 25th, SyncUp 1.1.16 built four hours later, crash reports on the 29th](/blog/ios-27-xcode-timeline.svg "wide")

SyncUp builds on my own Mac runners. In late September I moved them to throwaway VMs, and the VM image came from a tag ending in `:latest`.

I also run nightly benchmarks on those machines, and they save the Xcode version. I only looked at it much later:

```table
Nightly run | Runner label | Xcode
September 24 | bladerunner-macos | 26.4.1
September 25 | bladerunner-macos | 27.0
```

I released SyncUp 1.1.16 about four hours after that second run.

The old release workflow used to print `xcodebuild -version`. I deleted that step in the same commit that moved SyncUp to the new VMs, half an hour before the release. Great timing.

## The manual fix

SyncUp has its own `ios/` folder in git, so I [fixed it there](https://github.com/siddarthkay/syncup/pull/79). There are three parts.

**1. Declare a scene in `Info.plist`**

```xml
<key>UIApplicationSceneManifest</key>
<dict>
  <key>UIApplicationSupportsMultipleScenes</key>
  <false/>
  <key>UISceneConfigurations</key>
  <dict>
    <key>UIWindowSceneSessionRoleApplication</key>
    <array>
      <dict>
        <key>UISceneConfigurationName</key>
        <string>Default Configuration</string>
        <key>UISceneDelegateClassName</key>
        <string>$(PRODUCT_MODULE_NAME).SceneDelegate</string>
      </dict>
    </array>
  </dict>
</dict>
```

**2. Stop creating the window in `AppDelegate`**

Keep building the React Native factory there, and save `launchOptions` for later. Delete the `UIWindow(frame:)` line and the `startReactNative` call.

**3. Start React Native from a `SceneDelegate`**

```swift
public class SceneDelegate: UIResponder, UIWindowSceneDelegate {
  public var window: UIWindow?

  private var appDelegate: AppDelegate? {
    UIApplication.shared.delegate as? AppDelegate
  }

  public func scene(
    _ scene: UIScene,
    willConnectTo session: UISceneSession,
    options connectionOptions: UIScene.ConnectionOptions
  ) {
    guard let windowScene = scene as? UIWindowScene,
          let appDelegate,
          let factory = appDelegate.reactNativeFactory else { return }

    let window = UIWindow(windowScene: windowScene)
    self.window = window
    appDelegate.window = window

    factory.startReactNative(
      withModuleName: "main",
      in: window,
      launchOptions: appDelegate.launchOptions)
  }
}
```

Remember to add the new file to your Xcode target.

## Check these too

The app opens now, but a few other things stop working and you won't see an error.

**Background and foreground callbacks.** UIKit stops calling `applicationDidEnterBackground` and the others like it. SyncUp schedules its background sync there, so I call them myself:

```swift
public func sceneDidEnterBackground(_ scene: UIScene) {
  appDelegate?.applicationDidEnterBackground(UIApplication.shared)
}
```

Do the same for `sceneWillEnterForeground`, `sceneDidBecomeActive` and `sceneWillResignActive`.

**Deep links.** A link that starts the app now comes in through `connectionOptions.urlContexts`. If the app is already open, it comes in through `scene(_:openURLContexts:)`. Pass both to your app delegate, and user activities too.

**Libraries that read `delegate.window`.** This is why the code above sets the window in both places.

## What I would do differently

I merged the fix on September 28th, one day before the first report. 1.1.18 came out on October 3rd, and on October 6th someone confirmed that it works on iOS and iPadOS.

So for about a week, the app did not open on iOS 27 if you had the latest update.

If you build iOS apps on CI:

- Print the Xcode version in your build logs.
- Don't use `:latest` for your build image.
- Open the release build once on the newest iOS before you ship it.

Any one of these would have saved me.
