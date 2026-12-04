import syncupContent from "./projects/syncup.md?raw";

export interface Project {
  index: string;
  name: string;
  year: string;
  description: string;
  tags: string[];
  href?: string;
  repo?: string;
  slug?: string;
  tagline?: string;
  status?: string;
  content?: string;
}

export const projects: Project[] = [
  {
    index: "01",
    name: "AppDrop",
    year: "2026",
    description:
      "CLI-first app distribution for iOS and Android. Upload .ipa / .apk builds, share a link or QR code, and testers install directly. No App Store, no TestFlight.",
    tags: ["Go", "React", "TypeScript", "Postgres", "S3", "CLI"],
    href: "https://appdrop.sh",
  },
  {
    index: "02",
    name: "SyncUp",
    year: "2026",
    description:
      "Peer-to-peer file sync for iPhone and Android, open source and cloud-free. Your files move straight between your own devices, never through someone else's datacenter.",
    tags: ["React Native", "Go", "gomobile", "Swift", "Kotlin", "Syncthing"],
    slug: "syncup",
    repo: "https://github.com/siddarthkay/syncthing-app",
    tagline: "Your files, on every device you own. No cloud in the middle.",
    status: "Live · Google Play, F-Droid, App Store",
    content: syncupContent,
  },
  {
    index: "03",
    name: "BladeRunner",
    year: "2026",
    description:
      "Ephemeral GitHub Actions runners for iOS and macOS builds. Every job boots its own throwaway macOS VM on Mac hardware I run myself, and the VM is destroyed when the job exits. One label in your workflow, nothing shared between jobs.",
    tags: ["Go", "tart", "macOS VMs", "GitHub Actions", "Postgres", "RabbitMQ"],
    href: "https://bladerunner.sh",
    status: "Invite only",
  },
  {
    index: "04",
    name: "null-pointer",
    year: "2026",
    description:
      "A mobile client for devnull, the social network for developers drawn as a git log. It talks to devnull and nothing else: no backend of mine, no analytics, no tracking.",
    tags: ["iOS", "Android", "Mobile client"],
    href: "https://apps.apple.com/us/app/null-pointer/id6825179027",
    status: "Live · App Store",
  },
];

export function getProject(slug: string): Project | undefined {
  return projects.find((p) => p.slug === slug);
}
