/**
 * remotion_wrapper.js  —  Remotion Data-Driven Video Wrapper
 * Part of AI-Video-Studio-Kit  |  https://github.com/riturajjeesharma-crypto/AI-Video-Studio-Kit
 *
 * Remotion = React-based programmatic video — perfect for:
 *   • Animated data charts / graphs / statistics
 *   • Code walkthroughs with syntax highlighting
 *   • Dynamic text counters, progress bars
 *   • Auto-generated slides from JSON data
 *
 * Usage (render MP4 from data JSON):
 *   node toolkit/remotion_wrapper.js --data data.json --comp MyComp --out output.mp4
 *
 * Or scaffold a new Remotion project:
 *   node toolkit/remotion_wrapper.js --scaffold --name my-chart-video
 *
 * Prerequisites (auto-installed by install.ps1):
 *   npm install -g remotion
 */

const { execSync, spawnSync } = require("child_process");
const path = require("path");
const fs = require("fs");

const BASE = "E:/AI-Video-Production";
const PROJECTS_DIR = path.join(BASE, "Remotion-Projects");
const OUTPUT_DIR = path.join(BASE, "Edited-Videos");

// Parse CLI args
const args = process.argv.slice(2);
const getArg = (flag, def = null) => {
  const i = args.indexOf(flag);
  return i !== -1 && args[i + 1] ? args[i + 1] : def;
};
const hasFlag = (flag) => args.includes(flag);

// ---------------------------------------------------------------------------
// SCAFFOLD — create a new Remotion project
// ---------------------------------------------------------------------------
function scaffoldProject(name) {
  const dest = path.join(PROJECTS_DIR, name);
  fs.mkdirSync(PROJECTS_DIR, { recursive: true });

  console.log(`[Remotion] Scaffolding project: ${name}`);
  spawnSync("npx", ["create-video@latest", dest, "--yes"], {
    stdio: "inherit",
    shell: true,
  });

  // Inject a data-driven starter composition
  const starterComp = `
import { AbsoluteFill, useCurrentFrame, interpolate, spring, useVideoConfig } from "remotion";

// DATA-DRIVEN: pass any JSON data via --props flag when rendering
export const DataChart = ({ data = [] }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  return (
    <AbsoluteFill style={{ background: "#0a0a0a", display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column" }}>
      <h1 style={{ color: "#fff", fontFamily: "Inter, sans-serif", fontSize: 48 }}>
        Data Video
      </h1>
      {data.map((item, i) => {
        const delay = i * 10;
        const width = spring({ frame: frame - delay, fps, config: { stiffness: 100, damping: 20 } });
        return (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 16, margin: 8 }}>
            <span style={{ color: "#aaa", width: 150, textAlign: "right", fontFamily: "Inter", fontSize: 20 }}>
              {item.label}
            </span>
            <div style={{
              height: 32, width: interpolate(width, [0, 1], [0, item.value * 4]),
              background: "linear-gradient(90deg, #ff6b35, #f7c59f)",
              borderRadius: 4,
            }} />
            <span style={{ color: "#fff", fontFamily: "Inter", fontSize: 20 }}>{item.value}</span>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
`.trim();

  const srcDir = path.join(dest, "src");
  fs.mkdirSync(srcDir, { recursive: true });
  fs.writeFileSync(path.join(srcDir, "DataChart.tsx"), starterComp, "utf8");

  // Inject sample data
  const sampleData = JSON.stringify(
    { data: [{ label: "Views", value: 42 }, { label: "Likes", value: 18 }, { label: "Shares", value: 7 }] },
    null, 2
  );
  fs.writeFileSync(path.join(dest, "sample-data.json"), sampleData, "utf8");

  console.log(`[OK] Project created at: ${dest}`);
  console.log(`     Edit src/DataChart.tsx, then run:`);
  console.log(`     node toolkit/remotion_wrapper.js --render ${name} --comp DataChart --props sample-data.json`);
}


// ---------------------------------------------------------------------------
// RENDER — render an existing Remotion project to MP4
// ---------------------------------------------------------------------------
function renderProject(projectName, comp, propsFile, outFile) {
  const projectDir = path.join(PROJECTS_DIR, projectName);
  if (!fs.existsSync(projectDir)) {
    console.error(`[ERR] Project not found: ${projectDir}`);
    process.exit(1);
  }

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  const output = outFile || path.join(OUTPUT_DIR, `${projectName}_${comp}.mp4`);

  const propsFlag = propsFile ? ["--props", path.resolve(propsFile)] : [];

  console.log(`[Remotion] Rendering ${comp} from project: ${projectName}`);
  const result = spawnSync(
    "npx",
    ["remotion", "render", ".", comp, output, ...propsFlag, "--codec", "h264"],
    { cwd: projectDir, stdio: "inherit", shell: true }
  );

  if (result.status === 0) {
    console.log(`[OK] Rendered → ${output}`);
  } else {
    console.error(`[ERR] Remotion render failed with exit ${result.status}`);
    process.exit(result.status);
  }
}


// ---------------------------------------------------------------------------
// QUICK RENDER — single-file no-setup chart render
// ---------------------------------------------------------------------------
function quickChart(dataFile, outFile) {
  const data = JSON.parse(fs.readFileSync(dataFile, "utf8"));
  console.log("[Remotion] Quick chart mode — using inline composition");
  // Write a temp project
  const tmpDir = path.join(PROJECTS_DIR, "_quick_chart_tmp");
  scaffoldProject("_quick_chart_tmp");
  renderProject("_quick_chart_tmp", "DataChart", dataFile, outFile);
}


// ---------------------------------------------------------------------------
// ENTRY POINT
// ---------------------------------------------------------------------------
if (hasFlag("--scaffold")) {
  const name = getArg("--name", "my-data-video");
  scaffoldProject(name);
} else if (hasFlag("--render")) {
  const proj = getArg("--render");
  const comp = getArg("--comp", "DataChart");
  const props = getArg("--props");
  const out = getArg("--out");
  renderProject(proj, comp, props, out);
} else if (hasFlag("--quick-chart")) {
  const dataFile = getArg("--quick-chart");
  const out = getArg("--out");
  quickChart(dataFile, out);
} else {
  console.log(`
Remotion Wrapper — AI-Video-Studio-Kit
======================================
Usage:
  Scaffold new project:
    node toolkit/remotion_wrapper.js --scaffold --name my-video

  Render existing project:
    node toolkit/remotion_wrapper.js --render my-video --comp DataChart --props data.json --out output.mp4

  Quick data chart (no setup):
    node toolkit/remotion_wrapper.js --quick-chart data.json --out chart.mp4

Sample data.json:
  { "data": [{"label": "India", "value": 85}, {"label": "USA", "value": 72}] }
  `);
}
