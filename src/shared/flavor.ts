import type { ItemCategory, StatKey } from './petState'

export type Flavor = 'chemistry' | 'normal'

export const FLAVOR_LABELS: Record<Flavor, Record<StatKey, string>> = {
  chemistry: {
    satiety: '饱食度',
    paraffin: '石蜡油',
    electron: '电子数',
    mood: '心情',
    oxidation: '氧化度',
    bond: '好感度'
  },
  normal: {
    satiety: '饱食',
    paraffin: '口渴',
    electron: '精力',
    mood: '心情',
    oxidation: '氧化度',
    bond: '好感度'
  }
}

export const FLAVOR_HINTS: Record<Flavor, Record<StatKey, string>> = {
  chemistry: {
    satiety: '饿了会掉心情',
    paraffin: '缺了会加速氧化',
    electron: '低了会晕乎乎',
    mood: '影响表情和台词',
    oxidation: '越高越糟，需要抛光',
    bond: '只涨不掉'
  },
  normal: {
    satiety: '饿了会掉心情',
    paraffin: '口渴了记得喝东西',
    electron: '困了就休息',
    mood: '影响表情和台词',
    oxidation: '脏了要洗澡',
    bond: '只涨不掉'
  }
}

/** 普通桌宠风格的物品名（导入角色用） */
export const NORMAL_ITEM_NAMES: Record<string, string> = {
  bread: '面包',
  riceball: '饭团',
  bento: '便当',
  noodle: '泡面',
  cake: '蛋糕',
  chicken: '炸鸡',
  soda: '苏打饼干',
  chalcanthite: '蓝莓果冻',
  salt: '海盐饼干',
  oil: '营养饮料',
  oil_plus: '高能饮料',
  saline: '运动饮料',
  coffee: '咖啡',
  milktea: '奶茶',
  sodapop: '气泡水',
  fakeacid: '柠檬水',
  alcohol: '能量水',
  sandpaper: '湿巾',
  vitc: '维生素片',
  ultrasonic: '泡泡浴',
  filter: '纸巾',
  cuso4: '蓝色水晶球',
  litmus: '便签纸',
  tube: '玩具试管',
  beaker: '水杯',
  flask: '漂亮瓶子',
  cylinder: '量杯',
  lamp: '小台灯',
  stand: '置物架',
  condenser: '吸管',
  crucible: '小碗',
  funnel: '漏斗玩具',
  book1: '图画书',
  book2: '故事书',
  book3: '百科全书',
  book4: '冒险书',
  book5: '大字典',
  book6: '数学书',
  book7: '谜题书',
  notebook: '笔记本',
  bookmark: '书签',
  cucrystal: '水晶摆件',
  chlorine: '玻璃瓶',
  cobaltglass: '蓝色玻璃球',
  benzene: '发夹',
  copperwire: '铜丝手环',
  pencil: '铅笔',
  note: '表扬信',
  flamepin: '火焰挂件'
}

/** 普通桌宠风格的任务名（导入角色用） */
export const NORMAL_JOB_NAMES: Record<string, string> = {
  wash: '洗碗',
  label: '贴便签',
  tidy: '整理书桌',
  duty: '打扫房间',
  solution: '配饮料',
  distill: '烧开水',
  waste: '倒垃圾',
  soda: '摆汽水摊',
  salt: '做菜',
  oxygen: '整理阳台',
  electro: '修水管',
  drawing: '画涂鸦',
  flame: '街头卖艺',
  crystal: '养多肉',
  notes: '抄笔记',
  table: '背单词',
  valency: '背公式',
  readbook: '看书',
  askteacher: '请教老师',
  ionic: '写作文',
  drill: '刷题',
  fix: '订正错题',
  lab: '做手工',
  xingda: '读课外书',
  contest: '刷难题',
  walk: '散步',
  anime: '看动画',
  game: '打游戏',
  draw: '画画'
}

export const NORMAL_CAT_LABELS: Record<ItemCategory, string> = {
  meal: '食物',
  drink: '饮料',
  drug: '日用品',
  gear: '玩具',
  book: '书籍',
  gift: '礼物'
}
