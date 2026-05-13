/**
 * 检查球贴图：按 config 中的 native 版本哈希（*.795c1.png）在 subpackages/resources/native 下查找。
 * 用法：在项目根目录执行  node scripts/check-native.js
 */
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const manifest = require("./ball-native-manifest.json");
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

if (!fs.existsSync(nativeRoot)) {
  console.log("【缺失】目录不存在:", nativeRoot);
  console.log("请从完整微信发布包拷入整个 native 文件夹后再换皮。\n");
  process.exit(1);
}

const pngs = [];
walk(nativeRoot, pngs);

function findByHash(hash) {
  const suffix = "." + hash + ".png";
  return pngs.filter((p) => p.endsWith(suffix));
}

let bad = 0;
for (const b of manifest.balls) {
  const hits = findByHash(b.nativeHash);
  if (hits.length === 1) {
    console.log("[OK]", b.logical, "->", path.relative(root, hits[0]));
  } else if (hits.length === 0) {
    console.log("[!!]", b.logical, "未找到 *." + b.nativeHash + ".png");
    bad++;
  } else {
    console.log("[??]", b.logical, "多个匹配:", hits.map((h) => path.relative(root, h)).join(", "));
    bad++;
  }
}

console.log(
  bad
    ? "\n有缺失或多匹配时，请先补全 native 或手动核对 config.4e034.json 的 versions.native。\n"
    : "\n12 张球图均在 native 中；可直接编辑对应 PNG（建议保留尺寸与透明边距，减少穿帮）。\n"
);
process.exit(bad ? 1 : 0);
