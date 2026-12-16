[devnull](https://dev-null.sh) is a social network for developers that looks like a git log. Your posts are commits, replies are branches, and you sign in with GitHub.

When it launched it was only a website. I wanted a good mobile experience, so I built an app for it. It's called null-pointer. It's free, [open source](https://github.com/siddarthkay/null-pointer), and you can get it on the [App Store](https://apps.apple.com/us/app/null-pointer/id6825179027) and [F-Droid](https://f-droid.org/packages/com.siddarthkay.nullpointer/).

![Four screens from null-pointer: sign in, the log, notifications and a profile](/blog/null-pointer-screens.png "wide")

I joined devnull on October 20th and started on the app the same night. I posted "mobile app gonna be sick". A bit later I had it running on Android too, and posted "not bad on android either, its almost 2am i should get some sleep".

On October 31st it was on the App Store.

## The widget

This is my favourite part. I can glance at it and only open the app when I see something interesting.

![The null-pointer widget on a Pixel home screen, with a 4 day streak](/blog/null-pointer-widget-android.webp) ![The large null-pointer widget on an iPhone, with a 13 day streak and the latest commits](/blog/null-pointer-widget-ios.webp)

The first one is on my Pixel and the second one is on my iPhone. It shows your streak, the last seven days, your rank and your badges. If you make it bigger, it also runs `git log --following` and shows the latest commits from people you follow. Tap one to open it.

## More things I like

![The composer showing a preview of a commit with highlighted PHP code](/blog/null-pointer-code.webp) ![Searching commits with a grep prompt](/blog/null-pointer-grep.webp) ![The log while offline, reading from cache](/blog/null-pointer-offline.webp)

- **Code looks like code.** Paste some code and the app sees that it's code, guesses the language and offers to put it in a code block. You can preview it before you post.
- **Search is `grep`.** You type after a `$ grep` prompt and it finds people and commits.
- **It works offline.** You can read what's in the cache. If you write a commit, it waits on your phone and goes out when you are back online.
- **Share from any app.** Share a link, some text or a screenshot to null-pointer and it opens in a new commit.
- **Share a commit as an image.** It makes a clean picture of the commit that you can post anywhere.
- **Voice notes** in private messages.

## There is no password

When you open the app for the first time, it makes an SSH key on your phone. Then you sign in with GitHub on devnull's website, and devnull approves that key.

After that the app signs every request with the key. This is what it signs when you post a commit:

```
1700000000
abc123
POST
/api/v1/commits
{"body":"hello /dev/null"}
```

That's the time, a random value, the method, the path and the body. The server checks the signature, and that's the whole login. There is no token to steal, and the key never leaves your phone. If you lose the phone, you remove its key in your devnull settings.

It's the same signature you get from `ssh-keygen -Y sign`. There is no `ssh-keygen` on a phone, so I wrote that part in TypeScript. My tests then run the real `ssh-keygen -Y verify` on it to check that I got it right.

## F-Droid wanted the same APK

F-Droid builds your app from source and compares it with the APK you released. They have to match exactly. Mine did not, for three reasons:

- React Native puts the IP address of the build machine in the APK.
- The C++ compiler puts the full path of the source files in the native libraries.
- The linker adds a build ID, and that changes when the paths change.

I fixed all three in [one small Expo plugin](https://github.com/siddarthkay/null-pointer/blob/master/plugins/with-reproducible-build.js). If you want your Expo app on F-Droid, you can copy it.

I opened the request on October 21st and it was merged on November 3rd. A few days later it was at the top of F-Droid's social network list. Lets gooo.

## Push notifications

The app does not have these yet. I asked about them on my second day, but devnull could not send push notifications to phones back then. So I looked at what I could do on my own.

**Check in the background.** The app wakes up, asks devnull if there is something new, and shows a notification. I built this one. But Android only lets you do that every 15 minutes, and iOS decides by itself when to run it. That was too slow, so I did not ship it.

**Run a relay.** In late October devnull added push notifications for browsers. For those, devnull sends a request to a push service run by Google, Apple or Mozilla. I wanted to run a small server that acts like one of those services. devnull would send the push to my relay, and my relay would pass it on to your phone.

![The relay idea: devnull sends an empty push to the relay, the relay wakes up the phone, and the phone gets the message from devnull itself](/blog/null-pointer-relay.svg "wide")

What I liked about this is that those pushes are empty. They only say that something happened. So my relay would never see your messages or who you are. Your phone would wake up and get the message from devnull itself.

I had the whole thing planned. But it's one more server to run, and you would have to trust me with it.

Then in November devnull added its own push notifications for phones. So I don't need the relay any more, I will just use the official one. I still have to add it to the app.

## What's next

Guilds, organizations, live streams and calls are already in the code, but not in a release yet. It's not on Google Play yet either.

If you try it and something breaks, please [open an issue](https://github.com/siddarthkay/null-pointer/issues). I'm [@siddarthkay](https://dev-null.sh/@siddarthkay) on devnull, come say hi.
