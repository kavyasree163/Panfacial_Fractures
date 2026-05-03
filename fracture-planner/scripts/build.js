/**
 * Build script for Expo static deployment.
 * Starts Metro, downloads bundles/manifests, and outputs to static-build/.
 */

const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");
const { Readable } = require("stream");
const { pipeline } = require("stream/promises");

let metroProcess = null;

const projectRoot = path.resolve(__dirname, "..");

function findWorkspaceRoot(startDir) {
  let dir = startDir;
  while (dir !== path.dirname(dir)) {
    if (fs.existsSync(path.join(dir, "pnpm-workspace.yaml"))) {
      return dir;
    }
    dir = path.dirname(dir);
  }
  throw new Error("Could not find workspace root (no pnpm-workspace.yaml found)");
}

const workspaceRoot = findWorkspaceRoot(projectRoot);
const basePath = (process.env.BASE_PATH || "/").replace(/\/+$/, "");

function exitWithError(message) {
  console.error(message);
  if (metroProcess) metroProcess.kill();
  process.exit(1);
}

function setupSignalHandlers() {
  const cleanup = () => {
    if (metroProcess) {
      console.log("Cleaning up Metro process...");
      metroProcess.kill();
    }
    process.exit(0);
  };
  process.on("SIGINT", cleanup);
  process.on("SIGTERM", cleanup);
  process.on("SIGHUP", cleanup);
}

function getDeploymentDomain() {
  if (process.env.EXPO_PUBLIC_DOMAIN) {
    const d = process.env.EXPO_PUBLIC_DOMAIN.trim();
    return d.replace(/^https?:\/\//, "");
  }
  // Default to localhost for local builds
  return "localhost:8081";
}

function prepareDirectories(timestamp) {
  console.log("Preparing build directories...");
  const staticBuild = path.join(projectRoot, "static-build");
  if (fs.existsSync(staticBuild)) {
    fs.rmSync(staticBuild, { recursive: true });
  }
  const dirs = [
    path.join(staticBuild, timestamp, "_expo", "static", "js", "ios"),
    path.join(staticBuild, timestamp, "_expo", "static", "js", "android"),
    path.join(staticBuild, "ios"),
    path.join(staticBuild, "android"),
  ];
  for (const dir of dirs) fs.mkdirSync(dir, { recursive: true });
  console.log("Build:", timestamp);
}

function clearMetroCache() {
  console.log("Clearing Metro cache...");
  const cacheDirs = [
    path.join(projectRoot, ".metro-cache"),
    path.join(projectRoot, "node_modules/.cache/metro"),
  ];
  for (const dir of cacheDirs) {
    if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
  }
  console.log("Cache cleared");
}

async function checkMetroHealth() {
  try {
    const response = await fetch("http://localhost:8081/status", {
      signal: AbortSignal.timeout(5000),
    });
    return response.ok;
  } catch {
    return false;
  }
}

async function startMetro(domain) {
  const isRunning = await checkMetroHealth();
  if (isRunning) {
    console.log("Metro already running");
    return;
  }
  console.log("Starting Metro...");
  const env = { ...process.env, EXPO_PUBLIC_DOMAIN: domain };

  metroProcess = spawn("pnpm", ["exec", "expo", "start", "--no-dev", "--minify", "--localhost"], {
    stdio: ["ignore", "pipe", "pipe"],
    detached: false,
    cwd: projectRoot,
    env,
  });

  if (metroProcess.stdout) {
    metroProcess.stdout.on("data", (d) => {
      const out = d.toString().trim();
      if (out) console.log(`[Metro] ${out}`);
    });
  }
  if (metroProcess.stderr) {
    metroProcess.stderr.on("data", (d) => {
      const out = d.toString().trim();
      if (out) console.error(`[Metro Error] ${out}`);
    });
  }

  for (let i = 0; i < 60; i++) {
    await new Promise((r) => setTimeout(r, 1000));
    if (await checkMetroHealth()) {
      console.log("Metro ready");
      return;
    }
  }
  console.error("Metro timeout");
  process.exit(1);
}

async function downloadFile(url, outputPath) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5 * 60 * 1000);
  try {
    console.log(`Downloading: ${url}`);
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const file = fs.createWriteStream(outputPath);
    await pipeline(Readable.fromWeb(response.body), file);
    if (fs.statSync(outputPath).size === 0) {
      fs.unlinkSync(outputPath);
      throw new Error("Downloaded file is empty");
    }
  } catch (error) {
    if (fs.existsSync(outputPath)) fs.unlinkSync(outputPath);
    if (error.name === "AbortError") throw new Error(`Download timeout: ${url}`);
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

async function downloadBundle(platform, timestamp) {
  const entryPath = path.resolve(projectRoot, "node_modules", "expo-router", "entry");
  const bundlePath = path.relative(workspaceRoot, entryPath);
  const url = new URL(`http://localhost:8081/${bundlePath}.bundle`);
  url.searchParams.set("platform", platform);
  url.searchParams.set("dev", "false");
  url.searchParams.set("hot", "false");
  url.searchParams.set("lazy", "false");
  url.searchParams.set("minify", "true");

  const output = path.join("static-build", timestamp, "_expo", "static", "js", platform, "bundle.js");
  console.log(`Fetching ${platform} bundle...`);
  await downloadFile(url.toString(), output);
  console.log(`${platform} bundle ready`);
}

async function downloadManifest(platform) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 300_000);
  try {
    console.log(`Fetching ${platform} manifest...`);
    const response = await fetch("http://localhost:8081/manifest", {
      headers: { "expo-platform": platform },
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const manifest = await response.json();
    console.log(`${platform} manifest ready`);
    return manifest;
  } catch (error) {
    if (error.name === "AbortError") throw new Error(`Manifest timeout for: ${platform}`);
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

async function downloadBundlesAndManifests(timestamp) {
  console.log("Downloading bundles and manifests...");
  await downloadBundle("ios", timestamp);
  await downloadBundle("android", timestamp);
  const [iosManifest, androidManifest] = await Promise.all([
    downloadManifest("ios"),
    downloadManifest("android"),
  ]);
  console.log("All downloads completed");
  return { ios: iosManifest, android: androidManifest };
}

function extractAssets(timestamp) {
  const staticBuild = path.join(projectRoot, "static-build");
  const bundles = {
    ios: fs.readFileSync(path.join(staticBuild, timestamp, "_expo", "static", "js", "ios", "bundle.js"), "utf-8"),
    android: fs.readFileSync(path.join(staticBuild, timestamp, "_expo", "static", "js", "android", "bundle.js"), "utf-8"),
  };

  const assetsMap = new Map();
  const assetPattern = /httpServerLocation:"([^"]+)"[^}]*hash:"([^"]+)"[^}]*name:"([^"]+)"[^}]*type:"([^"]+)"/g;

  const extractFromBundle = (bundle, platform) => {
    for (const match of bundle.matchAll(assetPattern)) {
      const originalPath = match[1];
      const filename = match[3] + "." + match[4];
      const tempUrl = new URL(`http://localhost:8081${originalPath}`);
      const unstablePath = tempUrl.searchParams.get("unstable_path");
      if (!unstablePath) throw new Error(`Asset missing unstable_path: ${originalPath}`);
      const decodedPath = decodeURIComponent(unstablePath);
      const key = path.posix.join(decodedPath, filename);
      if (!assetsMap.has(key)) {
        assetsMap.set(key, {
          url: path.posix.join("/", decodedPath, filename),
          originalPath,
          filename,
          relativePath: decodedPath,
          hash: match[2],
          platforms: new Set(),
        });
      }
      assetsMap.get(key).platforms.add(platform);
    }
  };

  extractFromBundle(bundles.ios, "ios");
  extractFromBundle(bundles.android, "android");
  return Array.from(assetsMap.values());
}

async function downloadAssets(assets, timestamp) {
  if (assets.length === 0) return 0;
  console.log("Copying assets...");
  let successCount = 0;
  const failures = [];

  await Promise.all(assets.map(async (asset) => {
    const tempUrl = new URL(`http://localhost:8081${asset.originalPath}`);
    const unstablePath = tempUrl.searchParams.get("unstable_path");
    if (!unstablePath) throw new Error(`Asset missing unstable_path: ${asset.originalPath}`);
    const decodedPath = decodeURIComponent(unstablePath);
    const outputDir = path.join(projectRoot, "static-build", timestamp, "_expo", "static", "js", asset.relativePath);
    fs.mkdirSync(outputDir, { recursive: true });
    const output = path.join(outputDir, asset.filename);
    try {
      const candidates = [
        path.join(projectRoot, decodedPath, asset.filename),
        path.join(workspaceRoot, decodedPath, asset.filename),
      ];
      const found = candidates.find((p) => fs.existsSync(p));
      if (!found) throw new Error(`Asset not found: ${asset.filename}`);
      fs.copyFileSync(found, output);
      successCount++;
    } catch (error) {
      failures.push({ filename: asset.filename, error: error.message });
    }
  }));

  if (failures.length > 0) {
    exitWithError(`Failed to copy ${failures.length} asset(s):\n` + failures.map((f) => `  - ${f.filename}: ${f.error}`).join("\n"));
  }
  console.log(`Copied ${successCount} assets`);
  return successCount;
}

function updateBundleUrls(timestamp, baseUrl) {
  const updateForPlatform = (platform) => {
    const bundlePath = path.join(projectRoot, "static-build", timestamp, "_expo", "static", "js", platform, "bundle.js");
    let bundle = fs.readFileSync(bundlePath, "utf-8");
    bundle = bundle.replace(/httpServerLocation:"(\/[^"]+)"/g, (_match, capturedPath) => {
      const tempUrl = new URL(`http://localhost:8081${capturedPath}`);
      const unstablePath = tempUrl.searchParams.get("unstable_path");
      if (!unstablePath) throw new Error(`Asset missing unstable_path: ${capturedPath}`);
      const decodedPath = decodeURIComponent(unstablePath);
      return `httpServerLocation:"${baseUrl}${basePath}/${timestamp}/_expo/static/js/${decodedPath}"`;
    });
    fs.writeFileSync(bundlePath, bundle);
  };
  updateForPlatform("ios");
  updateForPlatform("android");
  console.log("Updated bundle URLs");
}

function updateManifests(manifests, timestamp, baseUrl, assetsByHash) {
  const updateForPlatform = (platform, manifest) => {
    if (!manifest.launchAsset || !manifest.extra) exitWithError(`Malformed manifest for ${platform}`);
    manifest.launchAsset.url = `${baseUrl}${basePath}/${timestamp}/_expo/static/js/${platform}/bundle.js`;
    manifest.launchAsset.key = `bundle-${timestamp}`;
    manifest.createdAt = new Date(Number(timestamp.split("-")[0])).toISOString();
    manifest.extra.expoClient.hostUri = baseUrl.replace("https://", "") + "/" + platform;
    manifest.extra.expoGo.debuggerHost = baseUrl.replace("https://", "") + "/" + platform;
    manifest.extra.expoGo.packagerOpts.dev = false;
    if (manifest.assets) {
      manifest.assets.forEach((asset) => {
        if (!asset.hash) return;
        const info = assetsByHash.get(asset.hash);
        if (!info) return;
        asset.url = `${baseUrl}${basePath}/${timestamp}/_expo/static/js/${info.relativePath}/${info.filename}`;
      });
    }
    fs.writeFileSync(
      path.join(projectRoot, "static-build", platform, "manifest.json"),
      JSON.stringify(manifest, null, 2),
    );
  };
  updateForPlatform("ios", manifests.ios);
  updateForPlatform("android", manifests.android);
  console.log("Manifests updated");
}

async function main() {
  console.log("Building static Expo deployment...");
  setupSignalHandlers();

  const domain = getDeploymentDomain();
  const baseUrl = domain.startsWith("localhost") ? `http://${domain}` : `https://${domain}`;
  const timestamp = `${Date.now()}-${process.pid}`;

  prepareDirectories(timestamp);
  clearMetroCache();
  await startMetro(domain);

  const manifests = await Promise.race([
    downloadBundlesAndManifests(timestamp),
    new Promise((_, reject) => setTimeout(() => reject(new Error("Overall build timeout (10min)")), 600000)),
  ]);

  const assets = extractAssets(timestamp);
  console.log("Found", assets.length, "unique asset(s)");

  const assetsByHash = new Map();
  for (const asset of assets) {
    assetsByHash.set(asset.hash, { relativePath: asset.relativePath, filename: asset.filename });
  }

  const assetCount = await downloadAssets(assets, timestamp);
  if (assetCount > 0) updateBundleUrls(timestamp, baseUrl);

  updateManifests(manifests, timestamp, baseUrl, assetsByHash);
  console.log("Build complete!");

  if (metroProcess) metroProcess.kill();
  process.exit(0);
}

main().catch((error) => {
  console.error("Build failed:", error.message);
  if (metroProcess) metroProcess.kill();
  process.exit(1);
});
