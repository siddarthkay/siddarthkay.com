import { useEffect, useMemo, useRef } from "react";
import { mulberry32 } from "@/lib/motion";
import { useMotionPaused } from "@/lib/motion-pref";

/** Texture only: the kind of output that scrolls past on a normal day. */
const LINES = [
  "[jenkins] stage 'Build' platform=ios node=macos-01",
  "nix build .#android-release --print-build-logs",
  "xcodebuild -workspace App.xcworkspace -scheme Release archive",
  "fastlane ios beta   uploaded to TestFlight",
  "gradle :app:assembleRelease   BUILD SUCCESSFUL in 4m 12s",
  "docker build -t ci/android-qt:6.9 .   => exporting layers",
  "nft add rule inet filter input tcp dport 9000 accept",
  "nimbus_beacon_node   attestation sent   peers=74",
  "error: missing symbol called",
  "seccomp: blocked syscall epoll_wait (x86_64)",
  "go build -buildmode=c-archive ./mobile",
  "ansible-playbook deploy.yml --limit light-clients",
  "terraform plan   3 to add, 1 to change, 0 to destroy",
  "nix flake check   all checks passed",
  "ok unit   ok lint   ok e2e   flaky: retrying (2/3)",
  "WARN   Xcode bumped: DerivedData cleared",
  "GET /health   200   12ms",
  "jsi: installed host object NimBridge",
  "pod install   Pod installation complete",
  "codesign --verify --deep App.app: valid on disk",
  "apksigner verify --print-certs app-release.apk",
  "fdroid build   success",
  "nethermind   synced   head is canonical",
  "rsync: sent 1.2M bytes   received 84 bytes",
  "nimbus-eth1 benchmark   import 1000 blocks",
  "git push origin release",
];

const GLITCH = "#$%&@*+=<>/|01";
const ROWS = 72;

function buildRows(): { text: string; indent: number }[] {
  const rand = mulberry32(2014);
  return Array.from({ length: ROWS }, () => {
    const parts: string[] = [];
    for (let i = 0; i < 8; i++) parts.push(LINES[Math.floor(rand() * LINES.length)]);
    return { text: parts.join("        "), indent: Math.floor(rand() * 420) };
  });
}

/**
 * A wall of build output tailing slowly upward. One composited layer moves;
 * a timer swaps the odd character so it never looks like a looped video.
 */
export default function LogStream({ className = "" }: { className?: string }) {
  const rows = useMemo(buildRows, []);
  const trackRef = useRef<HTMLDivElement>(null);
  const paused = useMotionPaused();

  useEffect(() => {
    const track = trackRef.current;
    if (!track || paused) return;

    let visible = true;
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    observer.observe(track.parentElement!);

    const id = window.setInterval(() => {
      if (!visible) return;
      const index = Math.floor(Math.random() * ROWS);
      const original = rows[index].text;
      const at = Math.floor(Math.random() * original.length);
      if (original[at] === " ") return;
      const glitched =
        original.slice(0, at) + GLITCH[Math.floor(Math.random() * GLITCH.length)] + original.slice(at + 1);
      // The row appears twice (the track is doubled for a seamless loop).
      const a = track.children[index] as HTMLElement | undefined;
      const b = track.children[index + ROWS] as HTMLElement | undefined;
      if (!a || !b) return;
      a.textContent = glitched;
      b.textContent = glitched;
      window.setTimeout(() => {
        a.textContent = original;
        b.textContent = original;
      }, 900 + Math.random() * 1600);
    }, 120);

    return () => {
      window.clearInterval(id);
      observer.disconnect();
    };
  }, [rows, paused]);

  return (
    <div className={`logstream ${className}`} aria-hidden="true">
      <div ref={trackRef} className="logstream-track">
        {[...rows, ...rows].map((row, i) => (
          <div key={i} className="logstream-row" style={{ marginLeft: -row.indent }}>
            {row.text}
          </div>
        ))}
      </div>
    </div>
  );
}
