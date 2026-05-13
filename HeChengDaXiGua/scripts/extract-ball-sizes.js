const fs = require("fs");
const path = require("path");
const p = path.join(__dirname, "../subpackages/resources/import/0b/0b81c1dcd.cc244.json");
const str = fs.readFileSync(p, "utf8");
const re =
  /"name":"(ball_[^"]+)","rect":\[[^\]]*\],"offset":\[[^\]]*\],"originalSize":\[(\d+),(\d+)\]/g;
const map = {};
let m;
while ((m = re.exec(str))) {
  map[m[1]] = { w: parseInt(m[2], 10), h: parseInt(m[3], 10) };
}
console.log(JSON.stringify(map, null, 2));
