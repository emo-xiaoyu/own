import type { Move, Spirit } from "./types";
import { GEN_SPECIES } from "./species-gen";

/**
 * 12 条精灵进化线。id 与后端 `app/services/blindbox.py` 的 POOLS 一一对应；
 * 造型：首批 3 只（mush/sea/chef）为自研开模组件（pets/registry.ts），
 * 其余暂用 CC0 位图兜底（art.ts）。
 *
 * moves = 每形态 [技能1, 技能2, 大招]；每阶都有专属大招。
 */

const m = (name: string, desc: string, fx: Move["fx"]): Move => ({ name, desc, fx });

const BASE_SPIRITS: Spirit[] = [
  /* ============ 首批开模：草·元素型 / 水·兽型 / 火·类人型 ============ */
  {
    id: "mush",
    name: "孢芽",
    type: "grass",
    plan: "elemental",
    rar: "n",
    moves: [
      [
        m("孢子扑", "喷出一小口痒痒的孢子", "grass"),
        m("叶刃", "头顶叶芽划出一道月牙", "grass"),
        m("菇盖砸", "跳起来用菇帽轻轻墩一下", "grass"),
      ],
      [
        m("馥郁孢子", "让对手哈欠连天的香雾", "grass"),
        m("根须缠绕", "地下根须悄悄绊脚", "grass"),
        m("菇伞旋风", "旋转菇帽掀起孢子风", "grass"),
      ],
      [
        m("百菇凋零", "伞面落下致密的孢子雨", "grass"),
        m("菌丝领域", "脚下菌丝缠住一切脚步", "grass"),
        m("万菌孢子阵", "漫天孢子云遮蔽天空，落地生根", "grass"),
      ],
    ],
    say: ["菇菇。", "孢子进鼻子啦——啾！", "雨后我要长高一大截"],
  },
  {
    id: "sea",
    name: "水珠崽",
    type: "water",
    plan: "beast",
    rar: "r",
    moves: [
      [
        m("水泡弹", "吐一颗啵啵弹", "water"),
        m("尾鳍拍水", "溅你一脸", "water"),
        m("翻浪", "小小的一朵浪替它翻跟头", "water"),
      ],
      [
        m("潮汐守势", "周身浮起水膜", "water"),
        m("鱼雷冲撞", "贴地滑行撞过来", "water"),
        m("漩涡陷阱", "脚下卷起小漩涡", "water"),
      ],
      [
        m("深海之息", "呼出一口冰凉的海雾", "water"),
        m("浪背冲锋", "踩着自己的浪背冲刺", "water"),
        m("沧海浪潮", "唤起巨浪盖下来，气泡漫天", "water"),
      ],
    ],
    say: ["啵——！", "深海里什么都有哦", "摸摸背鳍，凉凉的"],
  },
  {
    id: "chef",
    name: "焰崽",
    type: "fire",
    plan: "humanoid",
    rar: "sr",
    moves: [
      [
        m("火花拳", "叽一记小火苗直拳", "fire"),
        m("火星踢", "鞋尖冒出一串火星", "fire"),
        m("打火机", "头顶火冠「啵」地点亮", "fire"),
      ],
      [
        m("焰之构装", "双臂缠上火腕", "fire"),
        m("热身操", "认真做操，火力上升", "fire"),
        m("焰连拳", "左右开弓的火拳连击", "fire"),
      ],
      [
        m("熔岩护体", "皮肤裂开透出岩浆光", "fire"),
        m("燃烧意志", "火冠烧成王冠形", "fire"),
        m("熔岩爆裂", "大地裂开，岩浆与余烬喷发", "fire"),
      ],
    ],
    say: ["热吗？我还能更热。", "一拳一个小火山", "我的火从不认输"],
  },

  /* ============ 其余九只：位图兜底，属性/体派按新框架分配 ============ */
  {
    id: "crab",
    name: "小蟹",
    type: "water",
    plan: "beast",
    rar: "n",
    moves: [
      [m("横行霸道", "横着身子撞过去", "water"), m("钳击", "咔嚓", "water"), m("蟹壳防御", "缩壳", "water")],
      [m("铁甲钳", "更硬的咔嚓", "water"), m("泡沫盾", "泡泡护体", "water"), m("钳舞飞扬", "双钳乱舞", "water")],
      [m("深海蟹将", "披上深海甲", "water"), m("怒钳", "钳子发光", "water"), m("蟹黄风暴", "钳风席卷全场", "water")],
    ],
    say: ["横着走才有范儿", "钳子可不是摆设", "退潮的时候别踩我"],
  },
  {
    id: "frog",
    name: "豆苗",
    type: "life",
    plan: "beast",
    rar: "n",
    moves: [
      [m("抽新枝", "头顶冒新芽", "life"), m("呱叫", "呱。", "generic"), m("叶愈", "叶子贴贴回复力气", "life")],
      [m("蛙鸣三连", "呱呱呱", "generic"), m("藤鞭", "藤条抽击", "life"), m("生命绽放", "周围开出一圈小花", "life")],
      [m("翡翠之种", "播下治愈之种", "life"), m("花海步", "走过的路全是花", "life"), m("万木回春", "整片草地瞬间开花", "life")],
    ],
    say: ["呱。", "我在长大呀", "叶子上落了只露珠"],
  },
  {
    id: "pet",
    name: "橘喵",
    type: "light",
    plan: "beast",
    rar: "r",
    moves: [
      [m("喵之治愈", "蹭蹭回复", "generic"), m("猫拳", "啪嗒啪嗒", "generic"), m("晒太阳", "闪闪发光地打个盹", "light")],
      [m("光之肉球", "肉球发光拍击", "light"), m("猫眼凝视", "直勾勾盯着你", "generic"), m("流星扑", "带光尾的飞扑", "light")],
      [m("圣猫吐息", "呼出光尘", "light"), m("九命护身", "尾巴燃起九点光", "light"), m("喵光普照", "全身炸开温暖的光", "light")],
    ],
    say: ["喵呜～", "摸摸头，好运连连", "罐头时间到了吗"],
  },
  {
    id: "rock",
    name: "石板",
    type: "earth",
    plan: "artifact",
    rar: "r",
    moves: [
      [m("平板支撑", "纹丝不动", "generic"), m("石砾弹", "崩你几个小石子", "earth"), m("石板压", "压过来", "earth")],
      [m("叠石术", "身上石头立起来", "earth"), m("地震微震", "轻轻一抖", "earth"), m("岩铠", "穿上岩石甲", "earth")],
      [m("山之重", "重若整座山", "earth"), m("地脉引", "大地的力量涌来", "earth"), m("磐石领域", "脚下大地隆起环绕", "earth")],
    ],
    say: ["……（沉默）", "我很硬的", "山里什么都有"],
  },
  {
    id: "odd",
    name: "桌仔",
    type: "dream",
    plan: "artifact",
    rar: "r",
    moves: [
      [m("家具成精", "夜里悄悄动一下", "dream"), m("桌角磕碰", "duang", "generic"), m("午睡磁场", "让人犯困", "dream")],
      [m("梦境抽屉", "抽屉里冒出雾", "dream"), m("四腿乱蹬", "桌子跑起来了", "generic"), m("梦游陷阱", "脚下出现幻觉桌洞", "dream")],
      [m("入梦邀请", "把你拉进白日梦", "dream"), m("家什共鸣", "满屋家具一起响", "dream"), m("千梦夜宴", "整个房间陷入深深的梦", "dream")],
    ],
    say: ["我本来是张桌子。", "别在我身上放杯子", "夜深了家具会说话"],
  },
  {
    id: "gear",
    name: "齿轮",
    type: "machine",
    plan: "artifact",
    rar: "sr",
    moves: [
      [m("咬合", "咔哒咔哒", "machine"), m("齿轮弹射", "崩飞一颗小齿轮", "machine"), m("上发条", "给自己紧发条", "generic")],
      [m("过载旋转", "转速飙升", "machine"), m("零件风暴", "零件环四散飞射", "machine"), m("铁臂齿轮", "齿轮连成臂", "machine")],
      [m("精密格局", "全身齿轮展开", "machine"), m("时停齿轮", "周围慢了半拍", "time"), m("万轮机关", "巨型齿轮阵碾压", "machine")],
    ],
    say: ["咔哒，咔哒。", "少一颗牙我都转不动", "时间就是齿轮"],
  },
  {
    id: "shade",
    name: "暗甲虫",
    type: "dark",
    plan: "beast",
    rar: "ssr",
    moves: [
      [m("暗夜行", "融进影子里", "dark"), m("鞘翅斩", "黑刃一闪", "dark"), m("夜露", "冷冷的夜气", "dark")],
      [m("影分身", "影子多了一个", "dark"), m("蚀甲", "暗色铠甲加深", "dark"), m("午夜回旋", "黑影回旋冲撞", "dark")],
      [m("深渊低语", "听见不该听的声音", "dark"), m("噬影", "吞掉周围的光", "dark"), m("万魂夜巡", "夜色里全是它的翅音", "dark")],
    ],
    say: ["影子也有影子", "你看见我了吗", "别回头"],
  },
  {
    id: "armor",
    name: "毛仔",
    type: "thunder",
    plan: "beast",
    rar: "ur",
    moves: [
      [m("缩壳", "躲进毛壳里", "generic"), m("静电毛", "炸毛噼啪", "thunder"), m("小冲撞", "闷头一撞", "generic")],
      [m("雷壳", "壳上爬满电弧", "thunder"), m("带电冲撞", "闪着电冲过来", "thunder"), m("千毛针", "毛变成针弹出", "thunder")],
      [m("雷霆甲", "铠化完成，雷光缠绕", "thunder"), m("不坏金身", "雷甲纹丝不动", "thunder"), m("万雷铠皇", "周身落雷加身，无坚不摧", "thunder")],
    ],
    say: ["别看我小", "我的壳，万分之一", "总有一天，我会硬到没朋友"],
  },
  {
    id: "hidden",
    name: "时之齿轮",
    type: "time",
    plan: "artifact",
    rar: "hidden",
    moves: [
      [m("嘀嗒", "一秒变长了一点", "time"), m("时间裂隙", "空气裂开一条缝", "time"), m("回溯之光", "倒放的小光斑", "time")],
      [m("时缓领域", "周围慢了半拍", "time"), m("钟摆斩", "钟摆一样砸下", "time"), m("沙漏倒转", "沙子向上流", "time")],
      [m("时之壁", "未来推来一面墙", "time"), m("刹那镌刻", "把这一刻钉住", "time"), m("千秋万代", "时间绕着它飞驰", "time")],
    ],
    say: ["……", "你本不该看到我", "概率是 0.25%"],
  },
];

/** 究极期（第 4 阶）技能 = 成熟期全套升华，由 stageSpirit 统一加 ·究极 后缀 */
const withUltimateStage = (s: Spirit): Spirit => ({
  ...s,
  moves: [...s.moves, (s.moves[2] ?? []).map((m) => ({ ...m }))],
});

export const SPIRITS: Spirit[] = [...BASE_SPIRITS, ...GEN_SPECIES].map(withUltimateStage);

export const SPIRIT_BY_ID: Record<string, Spirit> = Object.fromEntries(
  SPIRITS.map((spirit) => [spirit.id, spirit]),
);

/** 第几号（图鉴编号，从 1 开始） */
export const SPIRIT_NO: Record<string, number> = Object.fromEntries(
  SPIRITS.map((spirit, index) => [spirit.id, index + 1]),
);

export function spiritById(id: string): Spirit | undefined {
  return SPIRIT_BY_ID[id];
}
