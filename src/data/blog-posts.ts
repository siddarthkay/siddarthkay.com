import missingSymbolMacosGo from "./posts/missing-symbol-called-macos-go.md?raw";
import androidSeccompCrash from "./posts/android-seccomp-epoll-crash.md?raw";
import iosBuildXcodebuild from "./posts/ios-build-fails-xcodebuild-not-xcode.md?raw";
import reactNativeNim from "./posts/react-native-nim.md?raw";
import buildingMobileCicd from "./posts/building-mobile-cicd-status-app.md?raw";
import ogImageMemoryLeak from "./posts/og-image-memory-leak-nextjs.md?raw";
import rnUpgradeStatusMobile from "./posts/react-native-upgrade-status-mobile.md?raw";
import migratingAndroidCi from "./posts/migrating-android-ci-qt-69.md?raw";
import ethereumValidators from "./posts/ethereum-validators-year-in-review.md?raw";
import leftThirdPartyDocker from "./posts/left-third-party-docker-behind.md?raw";
import buildingThisSiteLean from "./posts/building-this-site-lean.md?raw";
import ios27Uiscene from "./posts/ios-27-uiscene-launch-crash.md?raw";
import reactNativeIosOnLinux from "./posts/react-native-ios-on-linux.md?raw";
import slopcop from "./posts/slopcop.md?raw";
import nullPointer from "./posts/null-pointer.md?raw";

export interface BlogPost {
  slug: string;
  date: string;
  title: string;
  excerpt: string;
  readTime: string;
  tags: string[];
  content: string;
}

export const blogPosts: BlogPost[] = [
  {
    slug: "null-pointer",
    date: "December 2026",
    title: "null-pointer: a mobile app for a social network that looks like a git log",
    excerpt:
      "devnull launched as a website, so I built an iOS and Android app for it. It has a widget, works offline and has no passwords.",
    readTime: "4 min read",
    tags: ["React Native", "Expo", "iOS", "Android", "F-Droid", "Open Source"],
    content: nullPointer,
  },
  {
    slug: "slopcop",
    date: "December 2026",
    title: "SlopCop: a pull request check for code nobody read",
    excerpt:
      "A small Go CLI and GitHub Action that fails when a change ships placeholders, empty catches and comments that repeat the code. 96 rules, no model calls.",
    readTime: "5 min read",
    tags: ["Go", "GitHub Actions", "Code Review", "AI", "Open Source"],
    content: slopcop,
  },
  {
    slug: "react-native-ios-on-linux",
    date: "October 2026",
    title: "Building a React Native iOS app on a Linux GitHub runner",
    excerpt:
      "A signed IPA from ubuntu-24.04, with no macOS runner, no xcodebuild and no CocoaPods. It runs on my iPhone.",
    readTime: "6 min read",
    tags: ["React Native", "iOS", "Linux", "Swift", "CI/CD"],
    content: reactNativeIosOnLinux,
  },
  {
    slug: "ios-27-uiscene-launch-crash",
    date: "September 2026",
    title: "My CI upgraded Xcode and iOS 27 stopped launching my app",
    excerpt:
      "Apps built with the iOS 27 SDK crash at launch unless they adopt UIScene. The fix for React Native and Expo, and how the upgrade got past me.",
    readTime: "6 min read",
    tags: ["iOS", "React Native", "Expo", "Debugging", "CI/CD"],
    content: ios27Uiscene,
  },
  {
    slug: "building-this-site-lean",
    date: "March 2026",
    title: "Zero servers, zero dollars: How this site runs on GitHub Actions and static files",
    excerpt:
      "Conventional wisdom dictates that you need a backend if you want API integration without revealing your API keys client side, If you think outside the box there are many ways to skin a cat!",
    readTime: "10 min read",
    tags: ["GitHub Actions", "GitHub Pages", "CI/CD", "DevOps", "React"],
    content: buildingThisSiteLean,
  },
  {
    slug: "react-native-nim",
    date: "March 2026",
    title: "Bridging Nim and React Native via JSI",
    excerpt:
      "Nim is a systems language that compiles to C. React Native runs JavaScript on mobile. There's no official way to connect them. So I built one.",
    readTime: "12 min read",
    tags: ["Nim", "React Native", "JSI", "Mobile", "Open Source"],
    content: reactNativeNim,
  },
  {
    slug: "building-mobile-cicd-status-app",
    date: "March 2026",
    title: "Building mobile CI/CD for a crypto app from scratch",
    excerpt:
      "85 PRs, 7 months, and a pipeline that ships to Google Play, TestFlight, and F-Droid. With a Qt/QML app compiled through Nim, Go, and C.",
    readTime: "16 min read",
    tags: ["CI/CD", "Jenkins", "Docker", "iOS", "Android", "F-Droid"],
    content: buildingMobileCicd,
  },
  {
    slug: "og-image-memory-leak-nextjs",
    date: "March 2026",
    title: "A single config line was leaking 1.8GB in our Next.js app",
    excerpt:
      "How a copy-pasted Edge runtime directive caused OG image generation to eat 4.4GB of memory in three minutes.",
    readTime: "8 min read",
    tags: ["Next.js", "Debugging", "Memory Leak", "WASM", "Node.js"],
    content: ogImageMemoryLeak,
  },
  {
    slug: "migrating-android-ci-qt-69",
    date: "March 2026",
    title: "Migrating Android CI to Qt 6.9 with self-controlled Docker images",
    excerpt:
      "Why we stopped trusting upstream images and what it took to own the build environment entirely.",
    readTime: "5 min read",
    tags: ["CI/CD", "Android", "Docker", "Qt", "Jenkins"],
    content: migratingAndroidCi,
  },
  {
    slug: "ethereum-validators-year-in-review",
    date: "January 2026",
    title: "Running Ethereum validators: A year in review",
    excerpt:
      "Uptime, incidents, governance participation, and what I'd do differently with Nimbus and Nethermind.",
    readTime: "11 min read",
    tags: ["Ethereum", "Validators", "Nimbus", "Nethermind", "Rocket Pool"],
    content: ethereumValidators,
  },
  {
    slug: "left-third-party-docker-behind",
    date: "November 2025",
    title: "Why I left third-party Docker images behind",
    excerpt:
      "The hidden cost of convenience: build drift, supply chain risk, and the case for self-built base images.",
    readTime: "7 min read",
    tags: ["Docker", "Security", "CI/CD", "DevOps"],
    content: leftThirdPartyDocker,
  },
  {
    slug: "missing-symbol-called-macos-go",
    date: "May 2024",
    title: "\"missing symbol called\" and nothing else",
    excerpt:
      "Five words, no stack trace. A Go 1.20 regression left DNS symbols unresolved in our C-archive on macOS. Finding the symbol meant diffing the binaries.",
    readTime: "8 min read",
    tags: ["Go", "macOS", "Debugging", "Nix", "CI/CD"],
    content: missingSymbolMacosGo,
  },
  {
    slug: "react-native-upgrade-status-mobile",
    date: "March 2024",
    title: "Upgrading React Native from 0.63 to 0.73 in a production app",
    excerpt:
      "A year-long incremental upgrade across five major versions in Status, a ClojureScript app with Go bridges, nix builds, and a full Java-to-Kotlin migration along the way.",
    readTime: "14 min read",
    tags: ["React Native", "Mobile", "Status", "Kotlin", "CI/CD"],
    content: rnUpgradeStatusMobile,
  },
  {
    slug: "android-seccomp-epoll-crash",
    date: "December 2023",
    title: "A kernel syscall was killing our Android app on x86_64",
    excerpt:
      "The app worked on ARM, worked on x86, and crashed instantly on x86_64 emulators. Three months to find two Go libraries making raw epoll_wait calls that Android's seccomp filter blocked.",
    readTime: "11 min read",
    tags: ["Android", "Go", "Debugging", "Seccomp", "React Native"],
    content: androidSeccompCrash,
  },
  {
    slug: "ios-build-fails-xcodebuild-not-xcode",
    date: "May 2023",
    title: "Six months of broken iOS builds, fixed by one environment variable",
    excerpt:
      "Our app compiled in Xcode but failed via xcodebuild. For half a year nobody could figure out why. The fix was a single line in the Podfile.",
    readTime: "7 min read",
    tags: ["iOS", "React Native", "Debugging", "Xcode", "CI/CD"],
    content: iosBuildXcodebuild,
  },
];

export function getPost(slug: string): BlogPost | undefined {
  return blogPosts.find((p) => p.slug === slug);
}
