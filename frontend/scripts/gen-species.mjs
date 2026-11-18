// 生成 88 只新物种目录 → src/lib/blindbag/species-gen.ts
// 用法：node scripts/gen-species.mjs
import { writeFileSync } from "node:fs";

/* ---------- 种子随机 ---------- */
function rngOf(seed) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}
const rng = rngOf("greenhouse-88");
const pick = (arr) => arr[Math.floor(rng() * arr.length)];
const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/* ---------- 属性 ---------- */
const TYPES = ["grass","water","fire","wind","earth","ice","thunder","light","dark","super","time","dream","life","machine"];

/* ---------- 名字素材 ---------- */
const PREFIX = {
  grass: ["苔","藤","叶","菇","麦","竹","莓","蕨"],
  water: ["泡","澜","汐","露","浪","泉","雨","汀"],
  fire: ["焰","烬","炎","炬","烙","曜","炊","霞"],
  wind: ["风","岚","翼","笛","云","飙","啸","翎"],
  earth: ["岩","砾","丘","陶","砂","磊","峦","壑"],
  ice: ["霜","雪","凇","凛","寒","霰","冽","冰"],
  thunder: ["雷","闪","电","雳","鸣","驰","迸","掣"],
  light: ["曦","晖","煌","耀","晨","辉","曙","皓"],
  dark: ["影","夜","幽","冥","晦","谧","黛","暮"],
  super: ["灵","奇","念","跃","慧","劲","威","锐"],
  time: ["时","钟","晷","昔","瞬","恒","溯","错"],
  dream: ["梦","寐","枕","幻","呓","眠","惚","璃"],
  life: ["荣","芽","春","苏","愈","葱","盈","盛"],
  machine: ["齿","轮","枢","螺","轴","辐","甲","铆"],
};
/* 原型 → 名字后缀（生物名词） */
const SUFFIX = {
  orb: ["灵","珠","团"],
  drop: ["滴","露仔"],
  crystal: ["晶","棱"],
  puff: ["绒","蓬蓬"],
  quad: ["兽","驼仔"],
  feline: ["猫","貂"],
  canine: ["犬","狼崽"],
  rodent: ["鼠","鼬"],
  avian: ["雀","鸫"],
  imp: ["崽","小鬼"],
  knight: ["卫","骑士"],
  sage: ["贤","翁"],
  rogue: ["侠","隐士"],
  teapot: ["壶","茶壶"],
  clock: ["钟","闹钟"],
  book: ["卷","书册"],
  lantern: ["灯","笼仔"],
  wisp: ["魂","幽幽"],
  balloon: ["球","飘飘"],
  serpent: ["螭","蛟仔"],
  wyrm: ["蜃","龙仔"],
  cluster: ["丛","窝窝"],
  slime: ["冻","泥泥"],
};

/* ---------- 原型 × 体派 ---------- */
const ARCH = {
  orb: "elemental", drop: "elemental", crystal: "elemental", puff: "elemental",
  quad: "beast", feline: "beast", canine: "beast", rodent: "beast", avian: "beast",
  imp: "humanoid", knight: "humanoid", sage: "humanoid", rogue: "humanoid",
  teapot: "artifact", clock: "artifact", book: "artifact", lantern: "artifact",
  wisp: "float", balloon: "float",
  serpent: "dragon", wyrm: "dragon",
  cluster: "colony", slime: "colony",
};

/* 每个原型分配的属性倾向（保证组合观感合理） */
const ARCH_TYPES = {
  orb: ["grass","water","fire","super","dream","life"],
  drop: ["water","ice"],
  crystal: ["ice","earth","machine","light"],
  puff: ["wind","dream","grass"],
  quad: ["earth","grass","thunder","fire","dark"],
  feline: ["light","dark","super","wind"],
  canine: ["earth","thunder","fire","dark"],
  rodent: ["grass","life","earth","machine"],
  avian: ["wind","light","ice","thunder"],
  imp: ["fire","dark","super","dream"],
  knight: ["light","earth","machine","thunder"],
  sage: ["time","dream","life","light"],
  rogue: ["dark","wind","super","time"],
  teapot: ["water","life","time","fire"],
  clock: ["time","machine"],
  book: ["dream","time","light","machine"],
  lantern: ["fire","light","life","time"],
  wisp: ["dark","dream","fire","ice"],
  balloon: ["wind","super","dream","water"],
  serpent: ["water","grass","dark","time"],
  wyrm: ["fire","thunder","ice","earth"],
  cluster: ["grass","machine","life","water"],
  slime: ["water","dream","life","ice"],
};

/* ---------- 技能素材（每属性 6 普通技 + 3 大招） ---------- */
const SKILLS = {
  grass: [["孢子扑","喷出痒痒的孢子"],["叶刃","划出一道月牙"],["藤鞭抽","藤条抽击"],["花香催眠","香气让人犯困"],["光合护盾","叶子围成屏障"],["寄生种子","种下一颗麻烦"],["万菌孢子阵","漫天孢子云遮蔽天空"],["森罗蔓狱","藤蔓森林吞没全场"]],
  water: [["水泡弹","吐一颗啵啵弹"],["尾鳍拍水","溅你一脸"],["泡沫盾","泡泡护体"],["鱼雷冲","贴地滑行撞击"],["寒雾","呼出冰凉海雾"],["潮汐守势","周身浮起水膜"],["沧海浪潮","巨浪盖下气泡漫天"],["深渊漩涡","脚下卷起巨大漩涡"]],
  fire: [["火花拳","一记小火苗直拳"],["火星踢","鞋尖冒出火星"],["打火机","头顶「啵」地点亮"],["焰之构装","双臂缠上火腕"],["熔岩护体","皮肤透出岩浆光"],["燃烧意志","火冠烧成王冠"],["熔岩爆裂","大地裂开岩浆喷发"],["烈日焚野","整片原野燃烧"]],
  wind: [["旋风刃","一圈风刃掠过"],["吹口哨","吹走对方的注意"],["气弹","压缩空气弹"],["身轻如燕","飘起来躲闪"],["龙卷走廊","脚下起小龙卷"],["风之壁","气流挡下攻击"],["飓风眼","以我为中心的风暴"],["万里无云","吹散一切遮挡"]],
  earth: [["石砾弹","崩几个小石子"],["平板支撑","纹丝不动"],["地震微震","轻轻一抖"],["岩铠","穿上岩石甲"],["叠石术","石头立起来"],["沙暴迷眼","风沙糊脸"],["磐石领域","大地隆起环绕"],["山岳压顶","整座山压下来"]],
  ice: [["冰锥","指尖凝出冰锥"],["霜甲","结一层霜壳"],["冻气吐息","呼出寒气"],["冰面滑行","哧溜滑撞"],["雪堆陷阱","脚下积雪变深"],["凛冬将至","周围结霜"],["冰川时代","万物冻结"],["雪崩葬送","整面雪坡压下"]],
  thunder: [["静电毛","炸毛噼啪"],["雷壳","壳上爬满电弧"],["闪电冲","闪着电冲撞"],["千毛针","毛变成针弹出"],["感电场","周围麻麻的"],["雷霆甲","雷光缠身"],["落雷","头顶落下一道雷"],["万雷铠皇","周身落雷加身"]],
  light: [["喵之治愈","蹭蹭回复"],["光之肉球","发光肉球拍击"],["晒太阳","闪闪发光地打盹"],["流星扑","带光尾的飞扑"],["圣猫吐息","呼出光尘"],["闪光弹","亮到睁不开眼"],["喵光普照","全身炸开温暖的光"],["破晓之光","黎明第一缕光刺穿黑暗"]],
  dark: [["暗夜行","融进影子里"],["鞘翅斩","黑刃一闪"],["影分身","影子多了一个"],["噬影","吞掉周围的光"],["夜露","冷冷的夜气"],["深渊低语","听见不该听的声音"],["万魂夜巡","夜色里全是翅音"],["永夜降临","太阳被摘走了"]],
  super: [["意念挪物","隔空推动东西"],["慧眼","看穿一切伪装"],["劲力拳","隔空一拳"],["瞬间跳跃","眨眼挪位"],["威压","气势吓人"],["精神冲击","脑袋嗡的一下"],["念力风暴","意念搅成风暴"],["超越极限","打破自身的界限"]],
  time: [["嘀嗒","一秒变长了一点"],["时间裂隙","空气裂开一条缝"],["时缓领域","周围慢了半拍"],["钟摆斩","钟摆一样砸下"],["回溯之光","倒放的小光斑"],["刹那镌刻","把这一刻钉住"],["千秋万代","时间绕着它飞驰"],["时光倒流","一切回到开始前"]],
  dream: [["午睡磁场","让人犯困"],["梦境抽屉","抽屉里冒雾"],["梦游陷阱","脚下出现幻觉"],["入梦邀请","拉你进白日梦"],["呓语","说反话的咒"],["甜梦香","枕头般柔软的香气"],["千梦夜宴","整个空间陷入深梦"],["梦醒时分","把梦境整个收走"]],
  life: [["抽新枝","头顶冒新芽"],["叶愈","叶子贴贴回复力气"],["花香四溢","周围开一圈小花"],["生命绽放","治愈的光洒下"],["春之息","呼出春天的气息"],["丰收祝福","地上长出果实"],["万木回春","整片草地瞬间开花"],["生生不息","万物疯长包围全场"]],
  machine: [["咬合","咔哒咔哒"],["齿轮弹射","崩飞小齿轮"],["过载旋转","转速飙升"],["零件风暴","零件环四散"],["铁臂连击","机械臂连打"],["自检修复","咔哒修好自己"],["万轮机关","巨型齿轮阵碾压"],["纳米蜂群","无数微型机包围全场"]],
};
const ULT_OF = (t, i) => SKILLS[t][6 + i] ?? SKILLS[t][6];

/* ---------- 台词素材 ---------- */
const SAYS = ["你好呀，新人。", "今天也一起玩吧！", "我可是很厉害的哦。", "饿了吗？我也饿了。", "别看我可爱，我很强的。", "陪我待一会儿嘛。", "风的味道变了吗？", "嘿嘿，抓不到我～", "困了……借个肩膀。", "这颗果子给你吃。", "嘘——我在观察。", "你身上有阳光的味道。", "下次带我去花园吧！", "嘿嘿，是我赢啦。", "……（安静地蹭了蹭你）", "今天也要加油鸭！"];

/* ---------- 组装 88 只 ---------- */
const archNames = Object.keys(ARCH);
const RARITY_PLAN = [
  ["n", 27], ["r", 26], ["sr", 18], ["ssr", 11], ["ur", 4], ["hidden", 2],
];

// 属性池：每属性先用倾向表，循环补充
const typeCounter = Object.fromEntries(TYPES.map((t) => [t, 0]));
const usedNames = new Set(["孢芽","水珠崽","焰崽","小蟹","豆苗","橘喵","石板","桌仔","齿轮","酵母","暗甲虫","毛仔","时之齿轮"]);

const species = [];
let idx = 0;
for (const [rar, count] of RARITY_PLAN) {
  for (let k = 0; k < count; k++) {
    idx += 1;
    const id = `g${String(idx).padStart(2, "0")}`;
    // 原型：轮转保证均匀
    const arch = archNames[(idx - 1) % archNames.length];
    const plan = ARCH[arch];
    // 属性：从原型倾向里挑当前用得最少的
    const bias = shuffle(ARCH_TYPES[arch]).sort((a, b) => typeCounter[a] - typeCounter[b]);
    const type = bias[0];
    typeCounter[type] += 1;
    // 名字
    let name = "";
    for (let tries = 0; tries < 40; tries++) {
      name = pick(PREFIX[type]) + pick(SUFFIX[arch]);
      if (!usedNames.has(name)) break;
    }
    usedNames.add(name);
    // 技能：按属性池轮转取，避免同类同款
    const pool = SKILLS[type];
    const off = Math.floor(rng() * 6);
    const stageMoves = [0, 1, 2].map((st) => {
      const s1 = pool[(off + st * 2) % 6];
      const s2 = pool[(off + st * 2 + 1) % 6];
      const ult = ULT_OF(type, st);
      const fx = type;
      return [
        { name: s1[0], desc: s1[1], fx },
        { name: s2[0], desc: s2[1], fx },
        { name: ult[0], desc: ult[1], fx },
      ];
    });
    const says = shuffle(SAYS).slice(0, 3);
    species.push({ id, name, type, plan, rar, arch, moves: stageMoves, say: says });
  }
}

/* ---------- 输出 ---------- */
const lines = [];
lines.push(`import type { Spirit } from "./types";`);
lines.push("");
lines.push("/**");
lines.push(" * 批量生成的 88 只物种目录（generator.tsx 按原型+变体渲染造型）。");
lines.push(" * 由 scripts/gen-species.mjs 策展生成：名字 = 属性前缀 × 原型后缀；");
lines.push(" * 技能按属性池分段配给；三段各自配大招。");
lines.push(" */");
lines.push("");
lines.push("export const ARCH_OF_GEN: Record<string, string> = {");
for (const s of species) lines.push(`  "${s.id}": "${s.arch}",`);
lines.push("};");
lines.push("");
lines.push("export const GEN_SPECIES: Spirit[] = [");
for (const s of species) {
  lines.push("  {");
  lines.push(`    id: "${s.id}",`);
  lines.push(`    name: "${s.name}",`);
  lines.push(`    type: "${s.type}",`);
  lines.push(`    plan: "${s.plan}",`);
  lines.push(`    rar: "${s.rar}",`);
  lines.push("    moves: [");
  for (const stg of s.moves) {
    lines.push("      [");
    for (const mv of stg) lines.push(`        { name: "${mv.name}", desc: "${mv.desc}", fx: "${mv.fx}" },`);
    lines.push("      ],");
  }
  lines.push("    ],");
  lines.push(`    say: ${JSON.stringify(s.say)},`);
  lines.push("  },");
}
lines.push("];");
lines.push("");

writeFileSync(new URL("../src/lib/blindbag/species-gen.ts", import.meta.url), lines.join("\n"), "utf8");

/* 后端 POOLS 参考 */
const byRar = {};
for (const s of species) (byRar[s.rar] ??= []).push(s.id);
console.log("== 后端 POOLS 增量 ==");
for (const [rar, ids] of Object.entries(byRar)) console.log(rar, ids.length, ids.map((i) => `"${i}"`).join(", "));
console.log("types used:", typeCounter);
