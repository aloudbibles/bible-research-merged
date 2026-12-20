export type InterfaceLanguage = "zh-CN" | "en";

export const interfaceLanguages = {
  "zh-CN": "简体中文",
  en: "English",
} as const satisfies Record<InterfaceLanguage, string>;

const zhCN = {
  "settings.title": "设置",
  "settings.bibleVersions": "圣经版本管理",
  "settings.interface": "界面管理",
  "interface.title": "界面管理",
  "interface.language": "界面语言",
  "interface.zhCN": "简体中文",
  "interface.en": "English",
  "interface.close": "关闭",
  "toolbar.left": "左侧",
  "toolbar.right": "右侧",
  "toolbar.back": "后退",
  "toolbar.forward": "前进",
  "toolbar.history": "历史记录",
  "toolbar.swap": "交换",
  "toolbar.structure": "结构",
  "toolbar.controls": "阅读与比较工具栏",
  "toolbar.baseGroup": "物理比较基准",
  "toolbar.leftBaseAria": "左侧比较基准",
  "toolbar.rightBaseAria": "右侧比较基准",
  "history.backAria": "比较历史后退",
  "history.forwardAria": "比较历史前进",
  "history.entriesAria": "比较历史条目",
  "history.entryAria": "历史条目",
  "history.current": "当前",
} as const;

export type TranslationKey = keyof typeof zhCN;

export const translations = {
  "zh-CN": zhCN,
  en: {
    "settings.title": "Settings",
    "settings.bibleVersions": "Bible Version Management",
    "settings.interface": "Interface Settings",
    "interface.title": "Interface Settings",
    "interface.language": "Interface language",
    "interface.zhCN": "Simplified Chinese",
    "interface.en": "English",
    "interface.close": "Close",
    "toolbar.left": "Left",
    "toolbar.right": "Right",
    "toolbar.back": "Back",
    "toolbar.forward": "Forward",
    "toolbar.history": "History",
    "toolbar.swap": "Swap",
    "toolbar.structure": "Structure",
    "toolbar.controls": "Reading and comparison toolbar",
    "toolbar.baseGroup": "Physical comparison base",
    "toolbar.leftBaseAria": "Left comparison base",
    "toolbar.rightBaseAria": "Right comparison base",
    "history.backAria": "Back in comparison history",
    "history.forwardAria": "Forward in comparison history",
    "history.entriesAria": "Comparison history entries",
    "history.entryAria": "History entry",
    "history.current": "Current",
  },
} satisfies Record<InterfaceLanguage, Record<TranslationKey, string>>;
