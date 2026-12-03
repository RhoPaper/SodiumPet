import type { PetSave } from './petState'

/** 对话框里的预设问题，按状态与文本风格轮换 */
export function suggestions(save: PetSave, flavor = 'chemistry'): string[] {
  const s = save.stats
  const pool: string[] = []
  const chemistry = flavor !== 'normal'
  if (s.satiety < 40) pool.push('你饿不饿？')
  if (chemistry) {
    if (s.paraffin < 40) pool.push('石蜡油还够吗？')
    if (s.oxidation > 50) pool.push('最近是不是该抛光了？')
  } else {
    if (s.paraffin < 40) pool.push('要不要喝点水？')
    if (s.oxidation > 50) pool.push('是不是该洗个澡了？')
  }
  if (s.electron < 40) pool.push('要不要睡一会儿？')
  if (s.mood < 50) pool.push('今天怎么了？')
  if (chemistry) {
    pool.push(
      '今天在做什么？',
      '讲个化学小知识吧',
      '你喜欢小氯吗？',
      '被夸会脸红吗？',
      '你是怎么被画出来的？',
      '实验室里最讨厌什么？',
      '想吃点什么？',
      '带我看看你的记录本'
    )
  } else {
    pool.push(
      '今天在做什么？',
      '给我讲个笑话吧',
      '你最喜欢什么？',
      '被夸会脸红吗？',
      '你平时喜欢做什么？',
      '最讨厌什么？',
      '想吃点什么？',
      '今天心情怎么样？'
    )
  }
  return pool.slice(0, 6)
}

export interface ChatEffect {
  mood?: number
  bond?: number
  electron?: number
  satiety?: number
  toast: string
}

/** 特定台词会影响数值 */
const RULES: Array<{ match: RegExp; effect: ChatEffect }> = [
  { match: /(摸头|摸摸|乖|抱抱)/, effect: { mood: 4, bond: 1, toast: '心情 +4 · 好感度 +1' } },
  { match: /(夸|可爱|好看|厉害|喜欢)/, effect: { mood: 3, bond: 1, toast: '心情 +3 · 好感度 +1' } },
  { match: /(吃饭|吃点什么|饿不饿)/, effect: { satiety: 5, toast: '饱食 +5' } },
  { match: /(睡|休息|困)/, effect: { electron: 5, toast: '电子 +5' } },
  { match: /(钠离子|Na\+|失电子)/, effect: { mood: -3, toast: '心情 −3（她不太喜欢这个称呼）' } },
  { match: /(扔进水里|丢水里|加水|遇水)/, effect: { mood: -4, toast: '心情 −4（别真的试）' } },
  { match: /(抛光|擦一擦|变暗)/, effect: { mood: 2, bond: 1, toast: '心情 +2 · 好感度 +1' } }
]

export function chatEffect(text: string): ChatEffect | null {
  for (const r of RULES) {
    if (r.match.test(text)) return r.effect
  }
  return null
}


export interface PresetDialogue {
  id: string
  /** 化学风格文案 */
  text: string
  /** 普通风格文案 */
  textNormal: string
  /** buff / debuff / random：随机类按状态决定好坏 */
  kind: 'buff' | 'debuff' | 'random'
  replyGood: string
  replyBad: string
  /** 好的时候给什么 */
  good: { mood?: number; bond?: number; electron?: number; satiety?: number; paraffin?: number; oxidation?: number; toast: string }
  bad: { mood?: number; electron?: number; satiety?: number; bond?: number; toast: string }
}

const CHEM_PRESETS: PresetDialogue[] = [
  {
    id: 'c1',
    text: '给你一瓶新到的石蜡油',
    textNormal: '给你一瓶饮料',
    kind: 'buff',
    replyGood: '（眼睛亮了）哇，是新开的石蜡油！谢谢主人 (๑´ڡ`๑)',
    replyBad: '（小心接过）谢谢……不过这瓶好像开封有点久了？',
    good: { mood: 5, bond: 2, toast: '心情 +5 · 好感度 +2' },
    bad: { mood: 1, toast: '心情 +1' }
  },
  {
    id: 'c2',
    text: '今晚要不要一起抛光一下',
    textNormal: '今晚要不要一起洗个澡',
    kind: 'buff',
    replyGood: '（开心地转圈）要要要！抛光完我肯定亮闪闪的 (✿◡‿◡)',
    replyBad: '（犹豫）今天有点累了……改天吧',
    good: { mood: 6, bond: 2, toast: '心情 +6 · 好感度 +2' },
    bad: { mood: -2, toast: '心情 −2' }
  },
  {
    id: 'c3',
    text: '帮你剥掉表面的氧化层吧',
    textNormal: '帮你擦擦身上的灰',
    kind: 'random',
    replyGood: '（舒服地眯起眼）嗯——表面又变亮了，谢谢你',
    replyBad: '（躲开）诶诶，这个力道不对啦！',
    good: { mood: 4, bond: 1, toast: '心情 +4 · 好感度 +1' },
    bad: { mood: -3, electron: -2, toast: '心情 −3 · 电子 −2' }
  },
  {
    id: 'c4',
    text: '（神秘）我这有颗奇怪的药丸',
    textNormal: '（神秘）我这儿有颗奇怪的糖果',
    kind: 'random',
    replyGood: '（毫不犹豫吞下）……嗯？感觉电子都变活泼了！再给我一颗呀',
    replyBad: '（吞下后脸皱成一团）呜……这是什么反应啊，有点上头……',
    good: { electron: 8, mood: 4, toast: '电子 +8 · 心情 +4' },
    bad: { electron: -6, mood: -4, toast: '电子 −6 · 心情 −4' }
  },
  {
    id: 'c5',
    text: '今天要不要翘掉实验去玩',
    textNormal: '今天要不要出去玩',
    kind: 'buff',
    replyGood: '（捂住嘴）真的吗？那……那就玩一会儿！',
    replyBad: '（摇头）不行不行，今天的任务还没做完呢',
    good: { mood: 8, bond: 1, toast: '心情 +8 · 好感度 +1' },
    bad: { mood: -1, bond: 1, toast: '心情 −1 · 好感度 +1' }
  },
  {
    id: 'c6',
    text: '有人看见你偷喝冷凝水了',
    textNormal: '有人看见你偷吃零食了',
    kind: 'debuff',
    replyGood: '（支支吾吾）才、才没有！那是实验记录啦！',
    replyBad: '（脸红到耳根）呜……被发现了，好丢脸……',
    good: { mood: -2, bond: 1, toast: '心情 −2 · 好感度 +1' },
    bad: { mood: -5, toast: '心情 −5' }
  },
  {
    id: 'c7',
    text: '给你看点有趣的焰色反应',
    textNormal: '给你看点有趣的烟花',
    kind: 'buff',
    replyGood: '（兴奋地拍手）哇——是钠的黄！好看好看！',
    replyBad: '（被吓了一跳）呜，太亮了……眼睛有点花',
    good: { mood: 7, bond: 1, toast: '心情 +7 · 好感度 +1' },
    bad: { mood: -1, electron: -2, toast: '心情 −1 · 电子 −2' }
  },
  {
    id: 'c8',
    text: '要一起看电子排布图吗',
    textNormal: '要一起看会儿书吗',
    kind: 'buff',
    replyGood: '（凑过来）好呀！我最近在背能级顺序哦',
    replyBad: '（打了个哈欠）唔……一看书就想睡',
    good: { bond: 2, mood: 3, toast: '好感度 +2 · 心情 +3' },
    bad: { mood: -2, toast: '心情 −2' }
  },
  {
    id: 'c9',
    text: '摸了摸你的头',
    textNormal: '摸了摸你的头',
    kind: 'buff',
    replyGood: '（眯起眼睛）唔……手法越来越熟练了嘛 (๑•̀ㅂ•́)و✧',
    replyBad: '（别过头）头发会乱的啦……',
    good: { mood: 4, bond: 2, toast: '心情 +4 · 好感度 +2' },
    bad: { mood: -1, toast: '心情 −1' }
  },
  {
    id: 'c10',
    text: '给你递了块抛光砂纸',
    textNormal: '给你递了块湿巾',
    kind: 'buff',
    replyGood: '（接过来）谢谢！这个刚好能擦掉表层氧化膜~',
    replyBad: '（看了看）这个好像太粗了，会把我磨花的……',
    good: { mood: 3, bond: 1, toast: '心情 +3 · 好感度 +1' },
    bad: { electron: -2, mood: -2, toast: '精力 −2 · 心情 −2' }
  },
  {
    id: 'c11',
    text: '听说你今天实验做得很好',
    textNormal: '听说你今天做得很好',
    kind: 'buff',
    replyGood: '（耳朵发红）诶、被夸了……嘿嘿',
    replyBad: '（低头）其实有个步骤我搞错了……',
    good: { mood: 6, bond: 2, toast: '心情 +6 · 好感度 +2' },
    bad: { mood: -3, toast: '心情 −3' }
  },
  {
    id: 'c12',
    text: '（神秘）发现一瓶不明溶液',
    textNormal: '（神秘）发现一瓶不明饮料',
    kind: 'random',
    replyGood: '（小心尝了一口）……哇，电子好像活跃起来了！',
    replyBad: '（表情凝固）呜……这反应不对劲，胃里在冒泡……',
    good: { electron: 7, mood: 3, toast: '精力 +7 · 心情 +3' },
    bad: { electron: -5, mood: -5, satiety: -3, toast: '精力 −5 · 心情 −5 · 饱食 −3' }
  }
]

const NORMAL_PRESETS: PresetDialogue[] = [
  {
    id: 'n1',
    text: '给你带了一份好吃的',
    textNormal: '给你带了一份好吃的',
    kind: 'buff',
    replyGood: '（眼睛发亮）哇！谢谢你！我开动啦 (๑´ڡ`๑)',
    replyBad: '（接过）谢谢……不过我已经吃过啦',
    good: { satiety: 6, mood: 4, toast: '饱食 +6 · 心情 +4' },
    bad: { mood: 1, toast: '心情 +1' }
  },
  {
    id: 'n2',
    text: '摸了你的头',
    textNormal: '摸了摸你的头',
    kind: 'buff',
    replyGood: '（眯起眼睛）嘿嘿……再摸一下嘛',
    replyBad: '（躲了一下）头发会乱的啦',
    good: { mood: 5, bond: 2, toast: '心情 +5 · 好感度 +2' },
    bad: { mood: -1, toast: '心情 −1' }
  },
  {
    id: 'n3',
    text: '陪你玩一会儿吧',
    textNormal: '陪你玩一会儿吧',
    kind: 'buff',
    replyGood: '（跳起来）好耶！玩什么玩什么？',
    replyBad: '（有点累）今天先不玩啦，想歇一会儿',
    good: { mood: 7, bond: 1, toast: '心情 +7 · 好感度 +1' },
    bad: { mood: -2, electron: -1, toast: '心情 −2 · 精力 −1' }
  },
  {
    id: 'n4',
    text: '发现了一颗奇怪的糖果',
    textNormal: '发现了一颗奇怪的糖果',
    kind: 'random',
    replyGood: '（毫不犹豫吃掉）嗯！甜甜的，好开心！还有吗？',
    replyBad: '（吃完表情扭曲）呜……这是什么味道，好怪啊……',
    good: { mood: 6, electron: 5, toast: '心情 +6 · 精力 +5' },
    bad: { mood: -5, electron: -3, toast: '心情 −5 · 精力 −3' }
  },
  {
    id: 'n5',
    text: '听说你今天很努力',
    textNormal: '听说你今天很努力',
    kind: 'buff',
    replyGood: '（不好意思地笑）被发现了……嘿嘿',
    replyBad: '（低下头）其实今天有点摸鱼……',
    good: { mood: 5, bond: 2, toast: '心情 +5 · 好感度 +2' },
    bad: { mood: -2, toast: '心情 −2' }
  },
  {
    id: 'n6',
    text: '有人看见你偷偷睡觉',
    textNormal: '有人看见你偷偷睡觉',
    kind: 'debuff',
    replyGood: '（辩解）那叫闭目养神！',
    replyBad: '（脸红）呜……被发现了',
    good: { mood: -1, bond: 1, toast: '心情 −1 · 好感度 +1' },
    bad: { mood: -4, toast: '心情 −4' }
  },
  {
    id: 'n7',
    text: '一起去晒太阳吧',
    textNormal: '一起去晒太阳吧',
    kind: 'buff',
    replyGood: '（伸个懒腰）好呀，暖洋洋的最舒服了',
    replyBad: '（缩了缩）今天有点热……下次吧',
    good: { mood: 6, electron: 3, toast: '心情 +6 · 精力 +3' },
    bad: { mood: -2, toast: '心情 −2' }
  },
  {
    id: 'n8',
    text: '给你讲个冷笑话',
    textNormal: '给你讲个冷笑话',
    kind: 'random',
    replyGood: '（笑得直不起腰）哈哈哈，好冷啊——再来一个！',
    replyBad: '（面无表情）……嗯，好冷。',
    good: { mood: 6, bond: 1, toast: '心情 +6 · 好感度 +1' },
    bad: { mood: -2, toast: '心情 −2' }
  },
  {
    id: 'n9',
    text: '给你倒了杯温水',
    textNormal: '给你倒了杯温水',
    kind: 'buff',
    replyGood: '（捧着杯子）谢谢~ 暖暖的很舒服',
    replyBad: '（小口喝了一点）谢谢……不过我现在还不渴',
    good: { paraffin: 6, mood: 3, toast: '心情 +3' },
    bad: { mood: 1, toast: '心情 +1' }
  },
  {
    id: 'n10',
    text: '陪你坐了一会儿',
    textNormal: '陪你坐了一会儿',
    kind: 'buff',
    replyGood: '（靠过来）就这样安静待着也挺好的',
    replyBad: '（有点坐不住）嗯……今天想一个人待会儿',
    good: { mood: 4, bond: 3, toast: '心情 +4 · 好感度 +3' },
    bad: { mood: -1, toast: '心情 −1' }
  },
  {
    id: 'n11',
    text: '给你看了个搞笑的视频',
    textNormal: '给你看了个搞笑的视频',
    kind: 'random',
    replyGood: '（笑到拍桌）哈哈哈哈这个也太蠢了吧！',
    replyBad: '（一脸茫然）……嗯？笑点在哪？',
    good: { mood: 7, toast: '心情 +7' },
    bad: { mood: -2, toast: '心情 −2' }
  },
  {
    id: 'n12',
    text: '把外套披在你肩上',
    textNormal: '把外套披在你肩上',
    kind: 'buff',
    replyGood: '（裹紧外套）嘿嘿，很暖和，谢谢你',
    replyBad: '（缩了缩）唔……我不太喜欢被盖住',
    good: { mood: 5, bond: 2, electron: 3, toast: '心情 +5 · 好感度 +2 · 精力 +3' },
    bad: { mood: -2, toast: '心情 −2' }
  }
]

export function presetsFor(flavor: string): PresetDialogue[] {
  return flavor === 'normal' ? NORMAL_PRESETS : CHEM_PRESETS
}

export function findPreset(id: string): PresetDialogue | undefined {
  return [...CHEM_PRESETS, ...NORMAL_PRESETS].find((p) => p.id === id)
}
