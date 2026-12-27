// はじめの画面の絵（site/title-wide.svg と site/title-tall.svg）を作る。
// 絵を直したら、web/ で node tools/title.mjs を実行する
import { writeFileSync } from "node:fs";

// # は黒、R はえんじ。人の R は、下の PEOPLE の色に塗り替える
const COLORS = { "#": "#1a1a1a", R: "#a50f2b" };
const PEOPLE = { red: "#a50f2b", blue: "#1d5fa6", green: "#2f7d4f", orange: "#e0791a", yellow: "#e2a912" };

const rows = (text) => text.trim().split("\n").map((row) => row.trim());

// DotGothic16 の16ドットの字形（「づ」の点々は、クレーンで吊るので別に描く）
const LETTERS = Object.fromEntries(
  Object.entries({
    モ: `
      ..############..
      ..############..
      ......#.........
      ......#.........
      ......#.........
      .##############.
      .....###........
      ......#.........
      ......#.........
      ......#.........
      ......#.........
      .......#######..`,
    ノ: `
      ............#...
      ............##..
      ............##..
      ............##..
      ...........##...
      ...........##...
      ..........##....
      ..........##....
      .........##.....
      ........##......
      ......###.......
      ....###.........
      ..###...........`,
    つ: `
      .....########...
      .############...
      ............#...
      .............#..
      .............##.
      .............##.
      .............##.
      ............##..
      ...........##...
      ........####....
      ...######.......`,
    く: `
      ...........#....
      ..........##....
      .........##.....
      .......###......
      ......##........
      ....###.........
      ...##...........
      ...#............
      ...##...........
      ....###.........
      ......###.......
      ........##......
      .........###....
      ...........##...`,
    り: `
      ....#...###.....
      ...##..#####....
      ...#..#....##...
      ..##.#......#...
      ..####......##..
      ..###.......##..
      ..###.......##..
      ..##........##..
      ..##........##..
      ...........##...
      ...........##...
      ..........##....
      .......####.....
      ...#####........`,
    研: `
      .#####.########.
      .####..########.
      ..##....##..##..
      ..##....##..##..
      ..####..##..##..
      .##.###########.
      .##.##..##..##..
      ###.##..##..##..
      .##.##..##..##..
      .##.##..##..##..
      .#####..##..##..
      .##....##...##..
      .##....##...##..
      ......##....##..`,
    究: `
      .......#........
      .......#........
      .##############.
      .##..........##.
      .#....#..#....#.
      ....###..#...##.
      .####..#.#####..
      .......#........
      ..##########....
      .....###..##....
      ......#....#....
      .....##...#...#.
      .....#....#...#.
      ...###....#...#.
      .###......####..`,
    所: `
      ............##..
      .#######.#####..
      .######.####....
      ........##......
      ..#####.##......
      .##..##.#######.
      .##..##.##..##..
      .##..##.##..##..
      .######.##..##..
      .##.....##..##..
      .##....##...##..
      .##....##...##..
      .##....##...##..
      ##....##....##..
      ##....##....##..`,
  }).map(([letter, text]) => [letter, rows(text)])
);

// 動くものは2コマ
const SPRITES = {
  // 点々を吊る金具と点々
  dakuten: [`
    ...#...
    #######
    RR..RR.
    RR..RR.
    .RR..RR
    .RR..RR`],
  // 合図をする人
  signal: [`
    ..###.R
    ..####R
    ..RRR.R
    ......R
    .RRRRR.
    R.RRR..
    R.RRR..
    ..R.R..
    ..R.R..`, `
    ..###..
    ..####.
    ..RRR..
    .......
    .RRRRRR
    R.RRR..
    R.RRR..
    ..R.R..
    ..R.R..`],
  // かなづちで打つ人
  hammer: [`
    ..####.....
    ..####.....
    ....#......
    ....#..###.
    ....#.####.
    .....R.RRR.
    .....R.....
    ......RRRR.
    .......RRRR
    .......RRR.
    .......R.R.
    .......R.R.`, `
    ...........
    ...........
    ...........
    .......###.
    ......####.
    ##.....RRR.
    ##.........
    #####RRRRR.
    ##.....RRRR
    ##.....RRR.
    .......R.R.
    .......R.R.`],
  // パソコンを使う人
  laptop: [`
    .RRR.........
    .RRR.......#.
    .RRR.......#.
    ..........#..
    .RRRRRR...#..
    RRR...R####..
    RRR.#########
    RRRRRR#....#.
    ..#..R#....#.
    ..#..R#....#.`, `
    .RRR.........
    .RRR.......#.
    .RRR.......#.
    ..........#..
    .RRRRRRR..#..
    RRR....####..
    RRR.#########
    RRRRRR#....#.
    ..#..R#....#.
    ..#..R#....#.`],
  // はしごを登る人
  climb: [`
    R.RRR..
    R.RRR..
    R.RRR.R
    R.....R
    .RRRRR.
    ..RRR..
    ..RRR..
    ..R.R..
    ..R....`, `
    ..RRR.R
    ..RRR.R
    R.RRR.R
    R.....R
    .RRRRR.
    ..RRR..
    ..RRR..
    ..R.R..
    ....R..`],
  // 撮影する人
  camera: [`
    .RRR..........
    .RRR..#####..#
    .RRR..R####.##
    ......########
    .RRRRRR####.##
    RRRR..#####..#
    RRRR....#.....
    .RRR...#.#....
    .R.R..#...#...
    .R.R..#...#...`, `
    .RRR..........
    .RRR..#####..#
    .RRR..#####.##
    ......########
    .RRRRRR####.##
    RRRR..#####..#
    RRRR....#.....
    .RRR...#.#....
    .R.R..#...#...
    .R.R..#...#...`],
  // 文字を持ち上げる人
  lift: [`
    R.....R
    R.###.R
    R.###.R
    R.RRR.R
    R.....R
    .RRRRR.
    ..RRR..
    ..RRR..
    ..R.R..
    ..R....`, `
    R.....R
    R.###.R
    R.###.R
    R.RRR.R
    R.....R
    .RRRRR.
    ..RRR..
    ..RRR..
    ..R.R..
    ....R..`],
};

// 横に続くマスを1本にまとめて塗る
function paint(picture, left, top, colors = COLORS) {
  const paths = {};
  picture.forEach((row, y) => {
    for (const { 0: run, index } of row.matchAll(/([^.])\1*/g)) {
      (paths[run[0]] ??= []).push(`M${left + index} ${top + y}h${run.length}v1h-${run.length}z`);
    }
  });
  return Object.entries(paths).map(([key, d]) => `<path fill="${colors[key]}" d="${d.join("")}"/>`).join("");
}

// ひらがなは右と下に1マスずつ太らせる（漢字は線が多く、つぶれるのでそのまま）
function bolden(picture) {
  const filled = (x, y) => picture[y]?.[x] === "#";
  return Array.from({ length: picture.length + 1 }, (_, y) =>
    Array.from({ length: 17 }, (_, x) =>
      filled(x, y) || filled(x - 1, y) || filled(x, y - 1) || filled(x - 1, y - 1) ? "#" : "."
    ).join("")
  );
}

function draw({ width, height, letters, dakuten, ladder, people }) {
  const parts = [];

  // 文字は下の段から1段ずつ積み上がる
  letters.forEach(([letter, x, bottom], order) => {
    const picture = "研究所".includes(letter) ? LETTERS[letter] : bolden(LETTERS[letter]);
    picture.forEach((row, y) => {
      const delay = (0.2 + order * 0.12 + (picture.length - 1 - y) * 0.05).toFixed(2);
      parts.push(`<g class="row" style="animation-delay:${delay}s">${paint([row], x, bottom - picture.length + y)}</g>`);
    });
  });

  const [dx, dy] = dakuten;
  const rope = `<path fill="${COLORS["#"]}" d="M${dx + 3} -${height}h1v${height + dy}h-1z"/>`;
  parts.push(`<g class="crane">${rope}${paint(rows(SPRITES.dakuten[0]), dx, dy)}</g>`);

  if (ladder) {
    const [x, top, bottom] = ladder;
    const steps = Array.from({ length: bottom - top }, (_, i) => (i % 3 === 1 ? "#####" : "#...#"));
    parts.push(paint(steps, x, top));
  }

  for (const [name, x, bottom, seconds, color] of people) {
    const colors = { ...COLORS, R: PEOPLE[color] };
    const [a, b] = SPRITES[name].map(rows);
    parts.push(
      `<g class="a" style="animation-duration:${seconds}s">${paint(a, x, bottom - a.length, colors)}</g>` +
        `<g class="b" style="animation-duration:${seconds}s">${paint(b, x, bottom - b.length, colors)}</g>`
    );
  }

  // 動きを減らす設定の人には、#still を付けて止まった絵を出す（index.html の picture）
  return `<svg id="still" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges">
<style>
.b{opacity:0}
.row{animation:show .01s backwards}
.crane{animation:down 1.2s steps(12) 2s backwards}
.a{animation:hide steps(1) infinite}
.b{animation:show2 steps(1) infinite}
#still:target g{animation:none}
@keyframes show{from{opacity:0}}
@keyframes down{from{transform:translateY(-${dakuten[1] + 8}px)}}
@keyframes hide{50%{opacity:0}}
@keyframes show2{50%{opacity:1}}
</style>
${parts.join("\n")}
</svg>
`;
}

// パソコン用：2段
const wide = draw({
  width: 84,
  height: 46,
  letters: [
    ["モ", 1, 28],
    ["ノ", 17, 28],
    ["つ", 33, 28],
    ["く", 49, 28],
    ["り", 65, 28],
    ["研", 0, 46],
    ["究", 16, 46],
    ["所", 32, 46],
  ],
  dakuten: [44, 9],
  ladder: [77, 29, 46],
  people: [
    ["camera", 3, 15, 1.6, "blue"],
    ["signal", 36, 16, 1.2, "orange"],
    ["hammer", 49, 46, 0.8, "green"],
    ["laptop", 62, 46, 0.6, "red"],
    ["climb", 76, 42, 1, "yellow"],
  ],
});

// スマホ用：3段
const tall = draw({
  width: 51,
  height: 64,
  letters: [
    ["モ", 17, 17],
    ["ノ", 34, 17],
    ["つ", 0, 36],
    ["く", 17, 36],
    ["り", 34, 36],
    ["研", 1, 54],
    ["究", 17, 54],
    ["所", 34, 54],
  ],
  dakuten: [11, 17],
  people: [
    ["signal", 3, 24, 1.2, "orange"],
    ["lift", 5, 64, 1, "blue"],
    ["lift", 21, 64, 0.9, "yellow"],
    ["lift", 38, 64, 1.1, "green"],
  ],
});

const site = new URL("../site/", import.meta.url);
writeFileSync(new URL("title-wide.svg", site), wide);
writeFileSync(new URL("title-tall.svg", site), tall);
