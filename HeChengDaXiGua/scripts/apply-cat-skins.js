/**
 * 将 assets/imgs/cat_*.png 直接覆盖到 native（不缩放）。
 * 若素材与引擎记录的像素尺寸不一致，会白屏 —— 请改用：
 *   node scripts/process-and-apply-cats.js
 *
 * 用法：node scripts/apply-cat-skins.js
 */
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const manifest = require("./ball-native-manifest.json");
const imgsDir = path.join(root, "assets", "imgs");
const nativeRoot = path.join(root, manifest.nativeRoot);

function walk(dir, out) {
  if (!fs.existsSync(dir)) return;
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    const st = fs.statSync(full);
    if (st.isDirectory()) walk(full, out);
    else if (name.endsWith(".png")) out.push(full);
  }
}

function logicalToCatFile(logical) {
  if (logical === "ball/ball_wnq") return "cat_wnq.png";
  const m = logical.match(/ball\/ball_(\d+)$/);
  if (!m) throw new Error("unknown logical: " + logical);
  return "cat_" + m[1] + ".png";
}

const pngs = [];
walk(nativeRoot, pngs);

function findByHash(hash) {
  const suffix = "." + hash + ".png";
  const hits = pngs.filter((p) => path.basename(p).endsWith(suffix));
  if (hits.length !== 1) return null;
  return hits[0];
}

let ok = 0;
for (const b of manifest.balls) {
  const srcName = logicalToCatFile(b.logical);
  const src = path.join(imgsDir, srcName);
  const dst = findByHash(b.nativeHash);
  if (!dst) {
    console.error("[失败] 找不到 native 目标:", b.logical, "hash=" + b.nativeHash);
    process.exitCode = 1;
    continue;
  }
  if (!fs.existsSync(src)) {
    console.error("[失败] 缺少素材:", src);
    process.exitCode = 1;
    continue;
  }
  fs.copyFileSync(src, dst);
  console.log("[OK]", srcName, "->", path.relative(root, dst));
  ok++;
}

if (ok === manifest.balls.length) {
  console.log("\n已全部替换 " + ok + " 张球贴图。请在微信开发者工具里重新编译预览。\n");
}
