/**
 * 将高清猫图处理为引擎要求的像素尺寸，并做椭圆（圆）透明遮罩，再写入 native。
 * 直接替换 PNG 若尺寸与 SpriteFrame 的 originalSize 不一致，会白屏/方块。
 *
 * 用法：在项目根目录执行  node scripts/process-and-apply-cats.js
 */
const fs = require("fs");
const path = require("path");
const Jimp = require("jimp");

const root = path.join(__dirname, "..");
const manifest = require("./ball-native-manifest.json");
const imgsDir = path.join(root, "assets", "imgs");
const nativeRoot = path.join(root, manifest.nativeRoot);
const prefabJson = path.join(
  root,
  "subpackages/resources/import/0b/0b81c1dcd.cc244.json"
);

function loadSizesFromPrefab() {
  const str = fs.readFileSync(prefabJson, "utf8");
  const re =
    /"name":"(ball_[^"]+)","rect":\[[^\]]*\],"offset":\[[^\]]*\],"originalSize":\[(\d+),(\d+)\]/g;
  const map = {};
  let m;
  while ((m = re.exec(str))) {
    map[m[1]] = { w: parseInt(m[2], 10), h: parseInt(m[3], 10) };
  }
  return map;
}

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

function findNativeByHash(pngs, hash) {
  const suffix = "." + hash + ".png";
  const hits = pngs.filter((p) => path.basename(p).endsWith(suffix));
  return hits.length === 1 ? hits[0] : null;
}

/** 内接椭圆外透明 → 画面上是圆/椭圆块 */
function applyEllipseMask(image) {
  const w = image.bitmap.width;
  const h = image.bitmap.height;
  const cx = (w - 1) / 2;
  const cy = (h - 1) / 2;
  const rx = w / 2;
  const ry = h / 2;
  image.scan(0, 0, w, h, function (x, y, idx) {
    const nx = (x - cx) / rx;
    const ny = (y - cy) / ry;
    if (nx * nx + ny * ny > 1) {
      this.bitmap.data[idx + 3] = 0;
    }
  });
}

async function main() {
  const sizes = loadSizesFromPrefab();
  const pngs = [];
  walk(nativeRoot, pngs);

  let ok = 0;
  for (const b of manifest.balls) {
    const key = b.logical.replace("ball/", "");
    const dim = sizes[key];
    if (!dim) {
      console.error("[失败] prefab 里没有尺寸:", key);
      process.exitCode = 1;
      continue;
    }

    const src = path.join(imgsDir, logicalToCatFile(b.logical));
    const dst = findNativeByHash(pngs, b.nativeHash);
    if (!dst) {
      console.error("[失败] 找不到 native:", b.logical);
      process.exitCode = 1;
      continue;
    }
    if (!fs.existsSync(src)) {
      console.error("[失败] 缺少素材:", src);
      process.exitCode = 1;
      continue;
    }

    const img = await Jimp.read(src);
    img.cover(dim.w, dim.h);
    applyEllipseMask(img);
    await img.writeAsync(dst);

    console.log(
      "[OK]",
      path.basename(src),
      "→",
      dim.w + "×" + dim.h,
      "椭圆遮罩 →",
      path.relative(root, dst)
    );
    ok++;
  }

  if (ok === manifest.balls.length) {
    console.log(
      "\n处理完成：已与 SpriteFrame 尺寸对齐并裁圆。请微信开发者工具清缓存后预览。\n"
    );
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
