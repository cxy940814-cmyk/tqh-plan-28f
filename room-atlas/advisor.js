/* 居间 · 客厅风格决策助手 (advisor.js)
 * 零外部依赖 · 双用户隔离存储 (CXY / CJJ) · GitHub 私有仓库双向云同步 · 100% 兼容原有 20 种风格图鉴与两两对比
 */
(function () {
  'use strict';

  const LEGACY_STORAGE_KEY = 'tqh-room-atlas-private-v1';
  const USER_STORAGE_PREFIX = 'tqh-room-atlas-private-v1:';
  const CURRENT_USER_KEY = 'tqh-atlas-current-user-v1';
  const MIGRATED_KEY = 'tqh-atlas-migrated-v1';
  const GH_PAT_KEY = 'tqh-atlas-gh-pat-v1';
  const REMOTE_PEER_PREFIX = 'tqh-atlas-remote-peer-v1:';

  const GH_CONFIG = {
    owner: 'cxy940814-cmyk',
    repo: 'tqh-atlas-private',
    branch: 'main'
  };

  const USERS = {
    CXY: { id: 'CXY', displayName: 'CXY（我）' },
    CJJ: { id: 'CJJ', displayName: 'CJJ' }
  };
  const USER_IDS = ['CXY', 'CJJ'];
  const PRIVATE_MODES = new Set(['inspire', 'quiz', 'swipe', 'plan']);

  const SOURCE_TYPES = ['灵感参考', '平面图纸', '自家现状', '同户型参考', '模拟效果图'];
  const BUILTIN_COUNT = 20;

  // 20 种既有风格的结构化特征矩阵（用于匹配、现状适配与可追溯推荐）
  const STYLE_TRAITS = {
    1:  { warmth: 'neutral', wood: 'none',  sofa: 'minimal_low',      decor: 'minimal',  lightTemp: 'neutral', grayTileFit: 94, effort: '极低', needsWoodFloor: false, tags: ['极简', '灰白', '直线', '悬空柜', '利落'] },
    2:  { warmth: 'neutral', wood: 'dark',  sofa: 'minimal_low',      decor: 'minimal',  lightTemp: 'warm',    grayTileFit: 92, effort: '低',   needsWoodFloor: false, tags: ['深木', '皮革', '低座', '横向比例', '暗藏灯带'] },
    3:  { warmth: 'warm',    wood: 'light', sofa: 'fabric_round',     decor: 'minimal',  lightTemp: 'warm',    grayTileFit: 84, effort: '低',   needsWoodFloor: false, tags: ['奶白', '圆润', '布艺', '低绒地毯', '柔和'] },
    4:  { warmth: 'warm',    wood: 'light', sofa: 'fabric_round',     decor: 'moderate', lightTemp: 'warm',    grayTileFit: 68, effort: '中',   needsWoodFloor: true,  tags: ['浅橡木', '原木', '棉麻', '自然', '木地板'] },
    5:  { warmth: 'warm',    wood: 'dark',  sofa: 'leather_straight', decor: 'rich',     lightTemp: 'warm',    grayTileFit: 85, effort: '低',   needsWoodFloor: false, tags: ['胡桃木', '焦糖皮', '中古', '细腿', '暖光', '混搭'] },
    6:  { warmth: 'neutral', wood: 'dark',  sofa: 'minimal_low',      decor: 'moderate', lightTemp: 'neutral', grayTileFit: 90, effort: '低',   needsWoodFloor: false, tags: ['石纹', '金属', '象牙白', '现代轻奢'] },
    7:  { warmth: 'warm',    wood: 'light', sofa: 'fabric_round',     decor: 'moderate', lightTemp: 'warm',    grayTileFit: 78, effort: '中',   needsWoodFloor: false, tags: ['暖白', '细线条', '法式', '黄铜'] },
    8:  { warmth: 'warm',    wood: 'dark',  sofa: 'classic',          decor: 'moderate', lightTemp: 'warm',    grayTileFit: 76, effort: '中',   needsWoodFloor: false, tags: ['深木', '格栅', '东方', '沉稳'] },
    9:  { warmth: 'warm',    wood: 'dark',  sofa: 'classic',          decor: 'minimal',  lightTemp: 'warm',    grayTileFit: 80, effort: '低',   needsWoodFloor: false, tags: ['留白', '细木', '青瓷', '雅致'] },
    10: { warmth: 'warm',    wood: 'dark',  sofa: 'fabric_round',     decor: 'minimal',  lightTemp: 'warm',    grayTileFit: 58, effort: '高',   needsWoodFloor: true,  tags: ['微水泥', '肌理墙', '粗陶', '侘寂'] },
    11: { warmth: 'neutral', wood: 'light', sofa: 'fabric_round',     decor: 'moderate', lightTemp: 'neutral', grayTileFit: 82, effort: '极低', needsWoodFloor: false, tags: ['白墙', '浅木', '轻巧', '明快'] },
    12: { warmth: 'warm',    wood: 'light', sofa: 'minimal_low',      decor: 'minimal',  lightTemp: 'warm',    grayTileFit: 64, effort: '中',   needsWoodFloor: true,  tags: ['低坐', '浅木', '和纸', '格栅'] },
    13: { warmth: 'neutral', wood: 'none',  sofa: 'leather_straight', decor: 'rich',     lightTemp: 'neutral', grayTileFit: 86, effort: '低',   needsWoodFloor: false, tags: ['钢管', '原色', '几何', '包豪斯'] },
    14: { warmth: 'warm',    wood: 'dark',  sofa: 'leather_straight', decor: 'rich',     lightTemp: 'warm',    grayTileFit: 62, effort: '高',   needsWoodFloor: true,  tags: ['深木', '厚皮', '复古', '壁炉'] },
    15: { warmth: 'warm',    wood: 'dark',  sofa: 'classic',          decor: 'rich',     lightTemp: 'warm',    grayTileFit: 60, effort: '高',   needsWoodFloor: true,  tags: ['雕花', '古铜', '法式复古'] },
    16: { warmth: 'warm',    wood: 'dark',  sofa: 'classic',          decor: 'rich',     lightTemp: 'warm',    grayTileFit: 52, effort: '高',   needsWoodFloor: false, tags: ['对称', '大理石', '古典', '水晶灯'] },
    17: { warmth: 'cool',    wood: 'dark',  sofa: 'leather_straight', decor: 'moderate', lightTemp: 'warm',    grayTileFit: 74, effort: '高',   needsWoodFloor: false, tags: ['水泥灰', '黑钢', '红砖', '工业'] },
    18: { warmth: 'warm',    wood: 'light', sofa: 'fabric_round',     decor: 'moderate', lightTemp: 'neutral', grayTileFit: 55, effort: '高',   needsWoodFloor: false, tags: ['拱洞', '海蓝', '陶土'] },
    19: { warmth: 'warm',    wood: 'dark',  sofa: 'classic',          decor: 'rich',     lightTemp: 'warm',    grayTileFit: 70, effort: '中',   needsWoodFloor: true,  tags: ['柚木', '藤编', '百叶', '绿植'] },
    20: { warmth: 'warm',    wood: 'light', sofa: 'fabric_round',     decor: 'minimal',  lightTemp: 'warm',    grayTileFit: 79, effort: '低',   needsWoodFloor: false, tags: ['洞石', '曲线', '苔绿', '自然有机'] }
  };

  // 单变量同场景写实摄影对比 8 题（固定天琴海 28F 浅灰亮面地砖与基线，每次只改变 1 个变量）
  const AB_QUESTIONS = [
    {
      id: 'wood',
      title: '变量 1 / 8 · 木色基调（固定浅灰亮面地砖 + 暖白墙 + 奶油沙发）',
      fixedDesc: '固定：浅灰亮面地砖、暖白墙面、奶油布艺沙发、3200K 暖光',
      left:  { img: 'pairs/p1_a.jpg', label: '浅橡木（清爽原木系）', desc: '茶几与电视柜采用浅橡木/白蜡木，视觉更轻盈透气。', traits: { wood: 'light', warmth: 'warm' } },
      right: { img: 'pairs/p1_b.jpg', label: '胡桃深木（温润中古系）', desc: '茶几与边柜采用胡桃木色，与浅灰砖形成沉稳冷暖对比。', traits: { wood: 'dark', warmth: 'warm' } }
    },
    {
      id: 'sofa',
      title: '变量 2 / 8 · 主沙发材质与轮廓（固定灰砖 + 胡桃木茶几）',
      fixedDesc: '固定：浅灰亮面地砖、暖白墙面、胡桃木茶几、暖中性灯光',
      left:  { img: 'pairs/p2_a.jpg', label: '奶油布艺圆润沙发', desc: '柔和弧线与暖白布艺，中和灰砖的利落感，松弛包裹。', traits: { sofa: 'fabric_round', warmth: 'warm' } },
      right: { img: 'pairs/p2_b.jpg', label: '焦糖皮质直排沙发', desc: '线条利落、焦糖棕皮质提暖，带出中古/意式复古质感。', traits: { sofa: 'leather_straight', warmth: 'warm' } }
    },
    {
      id: 'tvwall',
      title: '变量 3 / 8 · 2.64m 电视墙造型（固定灰砖 + 暖白墙 + 85″ 电视比例）',
      fixedDesc: '固定：浅灰亮面地砖、暖白墙面、2.64m 西墙与 85 英寸电视居中位置',
      left:  { img: 'pairs/p3_a.jpg', label: '简洁悬空柜 + 暖白留白', desc: '只做一字型悬空低柜，墙面留白最大、预算与改动极低。', traits: { decor: 'minimal' } },
      right: { img: 'pairs/p3_b.jpg', label: '悬空柜 + 局部胡桃木饰面侧板', desc: '局部增加胡桃木护墙侧板与暗藏洗墙灯带，层次更丰富。', traits: { decor: 'moderate', wood: 'dark' } }
    },
    {
      id: 'warmth',
      title: '变量 4 / 8 · 保留浅灰亮面地砖的暖感中和（不砸砖策略）',
      fixedDesc: '固定：保留原有浅灰亮面地砖，对比两种不换地板的暖化手法',
      left:  { img: 'pairs/p4_a.jpg', label: '大块浅色低绒地毯 + 暖光', desc: '用大面积米白低绒地毯柔化亮面反光，脚感与视觉同步变暖。', traits: { warmth: 'warm', sofa: 'fabric_round' } },
      right: { img: 'pairs/p4_b.jpg', label: '裸露灰砖 + 焦糖复古单椅点缀', desc: '不铺大毯、方便扫地机通行，靠胡桃木/焦糖单椅与落地灯提暖。', traits: { warmth: 'neutral', sofa: 'leather_straight' } }
    },
    {
      id: 'lighting',
      title: '变量 5 / 8 · 傍晚灯光色温与氛围（固定灰砖与软装，拒绝冷白眩光）',
      fixedDesc: '固定：同样家具与灰砖，对比两种防眩光暖中性照明方案',
      left:  { img: 'pairs/p5_a.jpg', label: '3000K 暖柔 + 2700K 观影背景光', desc: '日常柔和偏暖，晚间观影/游戏开低色温背光，松弛氛围强。', traits: { lightTemp: 'warm', warmth: 'warm' } },
      right: { img: 'pairs/p5_b.jpg', label: '3500K 暖中性明亮日常光', desc: '色温更通透明亮、显色清爽，兼顾阅读与日常活动。', traits: { lightTemp: 'neutral', warmth: 'neutral' } }
    },
    {
      id: 'density',
      title: '变量 6 / 8 · 软装陈设密度（固定灰砖 + 主家具）',
      fixedDesc: '固定：浅灰亮面地砖、主沙发与电视柜，只对比软装陈设密度',
      left:  { img: 'pairs/p6_a.jpg', label: '极简克制留白', desc: '墙面仅留单幅大画与少量绿植，保持空间通透与易打理。', traits: { decor: 'minimal' } },
      right: { img: 'pairs/p6_b.jpg', label: '复古混搭松弛陈设', desc: '叠加挂画、落地灯、绿植与中古摆件，生活气息更浓。', traits: { decor: 'rich' } }
    },
    {
      id: 'table',
      title: '变量 7 / 8 · 茶几形态与材质（固定灰砖 + 奶油沙发 + 暖光）',
      fixedDesc: '固定：浅灰亮面地砖、暖白墙面与主沙发，只对比茶几形态与材质',
      left:  { img: 'pairs/p7_a.jpg', label: '圆润奶白洞石/岩板低矮圆几', desc: '圆弧边角更安全柔和，浅色石材与奶油沙发形成柔雅一体感。', traits: { sofa: 'fabric_round', decor: 'minimal', warmth: 'warm' } },
      right: { img: 'pairs/p7_b.jpg', label: '胡桃木外撇细腿中古长几', desc: '胡桃木温润纹理配外撇细腿，视觉轻盈且强化中古复古秩序。', traits: { wood: 'dark', sofa: 'leather_straight', decor: 'moderate' } }
    },
    {
      id: 'curtain',
      title: '变量 8 / 8 · 南向阳台窗帘质感与色系（固定灰砖与采光面）',
      fixedDesc: '固定：天琴海 28F 南向封闭阳台采光面与客厅主家具，只对比窗帘材质与色系',
      left:  { img: 'pairs/p8_a.jpg', label: '暖白/燕麦棉麻柔光纱 + 哑光米灰遮光帘', desc: '白天柔化强光、拉高空间透气感，与浅灰砖自然衔接。', traits: { warmth: 'neutral', decor: 'minimal', lightTemp: 'neutral' } },
      right: { img: 'pairs/p8_b.jpg', label: '浅咖/焦糖哑光厚绒垂坠窗帘', desc: '垂坠感与暖度更强，强化傍晚松弛包裹的中古/暖居氛围。', traits: { warmth: 'warm', decor: 'rich', lightTemp: 'warm' } }
    },
    {
      id: 'tqh_wood_tone',
      title: '深化 1 / 6 · 天琴海灰砖上的精准木色（左沙发右电视 · 高脚/悬空家具）',
      fixedDesc: '固定：天琴海 28F 东户实景（左东墙沙发、右西墙电视、正南阳台、保留灰砖与弧角吊顶、全高脚/悬空利好扫地机）',
      left:  { img: 'pairs/r3_1a.jpg', label: '中性灰棕木（栖月橡木调，不发红不发黄）', desc: '白天干净、晚上开灯不发红发黄，与浅灰亮面砖高度协调。', traits: { wood: 'light', warmth: 'neutral' } },
      right: { img: 'pairs/r3_1b.jpg', label: '深胡桃木（温润深褐中古调）', desc: '色彩对比更沉稳浓郁，压住浅灰亮面砖冷感，意式/中古质感更强。', traits: { wood: 'dark', warmth: 'warm' } }
    },
    {
      id: 'tqh_tvwall_layout',
      title: '深化 2 / 6 · 右侧 2.64m 西墙剪力墙轻改（绝不开槽 · 全悬空利好扫地机）',
      fixedDesc: '固定：右侧 2.64m 200mm 剪力墙、85″ 薄挂、离地 ≥20cm 悬空电视柜（扫地机畅通无死角）',
      left:  { img: 'pairs/r3_2a.jpg', label: '电视墙靠餐区侧 45cm 悬空深木开放展示格 + 暖灯', desc: '与悬空电视柜齐平离地不落地，补足收纳与氛围灯光，靠阳台侧留白通透。', traits: { decor: 'moderate', wood: 'dark' } },
      right: { img: 'pairs/r3_2b.jpg', label: '电视墙靠阳台侧 55cm 竖向胡桃木格栅 + 洗墙灯带', desc: '顺势隐藏西墙电视接线面板区，竖向线条拉高层高，视觉利落不占地面。', traits: { decor: 'minimal', wood: 'dark' } }
    },
    {
      id: 'tqh_sofa_style',
      title: '深化 3 / 6 · 左侧 2.35m 东墙高脚沙发与单椅（离地 ≥13cm 扫地机畅通）',
      fixedDesc: '固定：左侧 2.35m 东墙沙发位、高细脚离地 ≥13–15cm（拒绝贴地卫生死角）',
      left:  { img: 'pairs/r3_3a.jpg', label: '奶白/燕麦高脚极简低背布艺沙发 + 高脚轻盈茶几', desc: '利落横向低背不压 3.175m 开间，高细脚底部全通透、扫地机直进直出。', traits: { sofa: 'minimal_low', warmth: 'warm' } },
      right: { img: 'pairs/r3_3b.jpg', label: '浅灰米高脚低背布艺 + 阳台侧高脚焦糖中古皮单椅', desc: '主沙发耐脏耐看，配高细脚焦糖皮单椅提暖并强化轻中古层次，全程不挡扫地机。', traits: { sofa: 'leather_straight', warmth: 'warm' } }
    },
    {
      id: 'tqh_rug_ratio',
      title: '深化 4 / 6 · 保留灰砖的超薄平织地毯比例（≤6–8mm 防卷边 · 扫地机友好）',
      fixedDesc: '固定：不砸浅灰亮面砖，仅考虑超薄无流苏平织毯（扫地机可顺滑上下或完全避让）',
      left:  { img: 'pairs/r3_4a.jpg', label: '大面积超薄燕麦平织毯（覆盖约 70% 核心区）', desc: '最大化柔化亮面砖反光与冰凉感，无流苏薄边方便扫地机顺滑爬坡清扫。', traits: { warmth: 'warm', decor: 'moderate' } },
      right: { img: 'pairs/r3_4b.jpg', label: '紧凑尺寸超薄米灰平织毯（茶几下为主 · 留宽灰砖通道）', desc: '保留亮面砖通透显大优势，扫地机日常巡航与回洗基站零阻碍、维护最省心。', traits: { warmth: 'neutral', decor: 'minimal' } }
    },
    {
      id: 'tqh_wall_color',
      title: '深化 5 / 6 · 客厅墙面调色与亮面砖反光控制（实景同视角）',
      fixedDesc: '固定：天琴海 28F 东户实景（左高脚沙发、右悬空深木电视柜、保留灰砖与弧角吊顶）',
      left:  { img: 'pairs/r3_5a.jpg', label: '珍珠暖白低光泽哑光漆（明亮通透显大）', desc: '让 3.175m 开间视觉最大化，白天采光清透、适配多种木色。', traits: { warmth: 'neutral', decor: 'minimal' } },
      right: { img: 'pairs/r3_5b.jpg', label: '浅暖咖/可可蛋奶哑光漆（意式静奢包裹感）', desc: '有效压低亮面砖反光，空间更有温润高级的意式静奢氛围。', traits: { warmth: 'warm', decor: 'moderate' } }
    },
    {
      id: 'tqh_ceiling_light',
      title: '深化 6 / 6 · 保留原装弧角灯槽吊顶的夜景灯光方案（拒冷白防眩）',
      fixedDesc: '固定：保留天琴海 28F 现状弧角回字形灯槽吊顶与空调出风口，只对比主灯去留与分层暖光',
      left:  { img: 'pairs/r3_6a.jpg', label: '取消中心吸顶灯 · 改为防眩筒灯 + 3000K 原灯槽/柜底灯 + 钓鱼灯', desc: '不动原有吊顶结构，去掉中心吸顶灯彻底消除地砖眩光，傍晚氛围极佳。', traits: { decor: 'minimal', lightTemp: 'warm' } },
      right: { img: 'pairs/r3_6b.jpg', label: '保留原位极简超薄低眩光主灯（3500K）+ 3000K 原灯槽补光', desc: '几乎零电工改位、预算最省，日常基础照明均匀明亮且色温柔和。', traits: { decor: 'moderate', lightTemp: 'neutral' } }
    }
  ];

  // 默认状态（天琴海 28F 现状约束预填）
  function defaultState(userId) {
    return {
      version: 2,
      userId: userId || '',
      updatedAt: '',
      inspirations: [],
      customStyles: [],
      constraints: {
        grayTile:      { label: '现有浅灰亮面地砖', status: 'lock',   note: '天琴海 28F 现状保留，优先不砸砖' },
        wallStructure: { label: '户型与墙体结构（左东墙沙发 / 右西墙 200mm 剪力墙电视）', status: 'lock', note: '不拆改承重与主要结构墙，严守实景左右布局' },
        noColdGlare:   { label: '拒绝冷白光与直射眩光（客 3000–3500K / 书房先试 3500K / 卧 2700–3000K）', status: 'lock', note: '避免 5000K+ 冷白与亮面砖眩光' },
        robotVacuum:   { label: '扫地机器人全屋畅通刚需（所有家具离地 ≥12–15cm 或壁挂悬空）', status: 'lock', note: '无法让扫地机通过的低矮落地家具一律不考虑；地毯须超薄无流苏 ≤6–8mm' },
        ceilingMEP:    { label: '吊顶与既有水电', status: 'adjust', note: '尽量少改，优先利用现有点位' },
        wallColor:     { label: '墙面颜色', status: 'adjust', note: '可以调整（如暖白 / 燕麦浅灰）' },
        mainFurniture: { label: '沙发、茶几、电视柜', status: 'adjust', note: '重点发挥（可逆软装核心）' },
        softDecor:     { label: '窗帘、地毯、装饰画', status: 'adjust', note: '重点发挥（决定暖感与层次）' },
        lighting:      { label: '灯光与氛围', status: 'adjust', note: '优先优化（漫反射与可调色温）' }
      },
      abTest: {
        step: 0,
        answers: [],
        conflictAnswers: []
      },
      swipeDeck: {
        history: [],
        blindMode: true
      },
      aiConfig: {
        provider: 'openai',
        endpoint: '',
        model: '',
        apiKey: '',
        consented: false
      }
    };
  }

  function userStorageKey(userId) {
    return USER_STORAGE_PREFIX + userId;
  }

  function otherUserId(userId) {
    return userId === 'CXY' ? 'CJJ' : 'CXY';
  }

  function normalizeStateObject(parsed, userId) {
    const base = defaultState(userId);
    if (!parsed || typeof parsed !== 'object') return base;
    return {
      ...base,
      ...parsed,
      userId: userId || parsed.userId || '',
      inspirations: Array.isArray(parsed.inspirations) ? parsed.inspirations : [],
      customStyles: Array.isArray(parsed.customStyles) ? parsed.customStyles : [],
      constraints: { ...base.constraints, ...(parsed.constraints || {}) },
      abTest: {
        step: Number(parsed.abTest && parsed.abTest.step) || 0,
        answers: Array.isArray(parsed.abTest && parsed.abTest.answers) ? parsed.abTest.answers : [],
        conflictAnswers: Array.isArray(parsed.abTest && parsed.abTest.conflictAnswers) ? parsed.abTest.conflictAnswers : []
      },
      swipeDeck: {
        history: Array.isArray(parsed.swipeDeck && parsed.swipeDeck.history) ? parsed.swipeDeck.history : [],
        blindMode: parsed.swipeDeck && typeof parsed.swipeDeck.blindMode === 'boolean' ? parsed.swipeDeck.blindMode : true
      },
      aiConfig: { ...base.aiConfig, ...(parsed.aiConfig || {}) }
    };
  }

  function migrateLegacyDataIfNeeded() {
    try {
      if (localStorage.getItem(MIGRATED_KEY) === '1') return;
      const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
      const cxyRaw = localStorage.getItem(userStorageKey('CXY'));
      if (legacyRaw && !cxyRaw) {
        const parsed = JSON.parse(legacyRaw);
        const migrated = normalizeStateObject(parsed, 'CXY');
        if (!migrated.updatedAt) migrated.updatedAt = new Date().toISOString();
        localStorage.setItem(userStorageKey('CXY'), JSON.stringify(migrated));
      }
      localStorage.setItem(MIGRATED_KEY, '1');
    } catch (e) {
      // ignore migration errors
    }
  }

  function loadStoredCurrentUser() {
    try {
      const u = localStorage.getItem(CURRENT_USER_KEY);
      return u && USERS[u] ? u : '';
    } catch (e) {
      return '';
    }
  }

  function loadUserStateFromLocal(userId) {
    if (!userId || !USERS[userId]) return defaultState('');
    try {
      const raw = localStorage.getItem(userStorageKey(userId));
      if (!raw) return defaultState(userId);
      return normalizeStateObject(JSON.parse(raw), userId);
    } catch (e) {
      return defaultState(userId);
    }
  }

  function hasMeaningfulData(st) {
    if (!st) return false;
    return (st.inspirations && st.inspirations.length > 0) ||
      (st.abTest && st.abTest.answers && st.abTest.answers.length > 0) ||
      (st.swipeDeck && st.swipeDeck.history && st.swipeDeck.history.length > 0) ||
      (st.customStyles && st.customStyles.length > 0) ||
      Boolean(st.updatedAt);
  }

  migrateLegacyDataIfNeeded();

  let currentUser = loadStoredCurrentUser();
  let state = currentUser ? loadUserStateFromLocal(currentUser) : defaultState('');
  let expandedIds = new Set();
  let inspFilter = '全部';
  let uploadSourceType = '灵感参考';
  let linkSourceType = '灵感参考';
  let inspireScope = 'both';
  let quizScope = 'both';
  let swipeScope = currentUser ? 'mine' : 'both';
  let planTab = (currentUser && !hasMeaningfulData(loadUserStateFromLocal(otherUserId(currentUser)))) ? 'mine' : 'couple';
  let pendingTargetMode = '';
  let modalSelectedUser = currentUser || 'CXY';

  function isGuest() {
    return !currentUser;
  }

  function requireLoginForEdit(actionLabel) {
    if (!isGuest()) return true;
    toast(`访客模式仅供浏览，请先登录 CXY / CJJ 后再${actionLabel || '操作'}`);
    return false;
  }

  function getScopeMeta() {
    const selfId = currentUser || 'CXY';
    const peerId = otherUserId(selfId);
    return { selfId, peerId };
  }

  function renderScopeTabs(active, handlerName, tabs) {
    return `
      <div class="plan-tabs" role="tablist">
        ${tabs.map(t => `<button class="${active === t.key ? 'on' : ''}" role="tab" onclick="RoomAdvisor.${handlerName}('${t.key}')">${t.label}</button>`).join('')}
      </div>`;
  }

  function renderReadonlyBanner() {
    if (!isGuest()) return '';
    return `
      <div class="readonly-banner">
        <span>👀 访客只读浏览模式 · 可自由查看灵感、偏好测试与方案；登录后可上传、评价与答题</span>
        <button class="btn-xs btn-primary" onclick="RoomAdvisor.openLoginModal()">登录 CXY / CJJ</button>
      </div>`;
  }

  function renderSyncNudgeBanner(contextLabel) {
    if (isGuest() || getPAT()) return '';
    const suffix = contextLabel ? `（${esc(contextLabel)}）` : '';
    return `
      <div class="sync-nudge-banner">
        <span>☁️ 当前未配置私有云密钥（PAT）：暂无法看到对方数据，且快刷区仅显示本地基础图${suffix}</span>
        <button class="btn-xs btn-primary" onclick="RoomAdvisor.openAccountModal()">立即配置云同步</button>
      </div>`;
  }

  // GitHub 云同步状态
  let remoteShas = { CXY: null, CJJ: null };
  let remotePeerStates = { CXY: null, CJJ: null };
  let syncDebounceTimer = null;
  let syncStatus = {
    state: getPAT() ? 'idle' : 'local', // local | idle | syncing | synced | error
    lastSyncedAt: '',
    error: ''
  };

  // 私有小红书实景快刷牌堆（严格仅存内存，绝不写入 localStorage）
  let privateDeckCatalog = null;
  let privateDeckLoading = false;
  let privateDeckError = '';
  let swipeDeckFilter = 'auto'; // 'auto' | 'xhs' | 'all' | 'builtin' | 'tqh_r3'
  let swipeFramingQueue = 'wide'; // 'wide' | 'detail'
  const privateImgUrlCache = new Map(); // imgPath -> objectUrl
  const privateImgPending = new Map();  // imgPath -> Promise<string>

  function getEffectiveSwipeDeckFilter() {
    const hasXhs = !!(privateDeckCatalog && Array.isArray(privateDeckCatalog.cards) && privateDeckCatalog.cards.length > 0);
    if (swipeDeckFilter === 'auto') {
      return hasXhs ? 'xhs' : 'builtin';
    }
    return swipeDeckFilter;
  }

  function clearPrivateDeckCache() {
    privateImgUrlCache.forEach(url => {
      try { URL.revokeObjectURL(url); } catch (e) { /* ignore */ }
    });
    privateImgUrlCache.clear();
    privateImgPending.clear();
    privateDeckCatalog = null;
    privateDeckLoading = false;
    privateDeckError = '';
    swipeDeckFilter = 'auto';
    swipeFramingQueue = 'wide';
  }

  async function loadPrivateSwipeDeck(force) {
    const pat = getPAT();
    if (!pat) return false;
    if ((privateDeckCatalog && !force) || privateDeckLoading) {
      return !!privateDeckCatalog;
    }
    privateDeckLoading = true;
    privateDeckError = '';
    const url = `https://api.github.com/repos/${GH_CONFIG.owner}/${GH_CONFIG.repo}/contents/deck/catalog.json?ref=${encodeURIComponent(GH_CONFIG.branch)}`;
    try {
      const res = await fetch(url, {
        method: 'GET',
        headers: {
          'Authorization': 'Bearer ' + pat,
          'Accept': 'application/vnd.github.raw+json',
          'X-GitHub-Api-Version': '2022-11-28'
        }
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();
      if (!data || !Array.isArray(data.cards)) {
        throw new Error('catalog.json 格式无效');
      }
      privateDeckCatalog = {
        version: data.version || 1,
        count: typeof data.count === 'number' ? data.count : data.cards.length,
        buckets: data.buckets || {},
        cards: data.cards
      };
      privateDeckError = '';
      return true;
    } catch (err) {
      privateDeckError = (err && err.message) || '私有牌堆加载失败';
      return false;
    } finally {
      privateDeckLoading = false;
      if (mode === 'swipe') render();
    }
  }

  async function fetchPrivateDeckImage(imgPath) {
    if (!imgPath) return '';
    if (privateImgUrlCache.has(imgPath)) {
      return privateImgUrlCache.get(imgPath);
    }
    if (privateImgPending.has(imgPath)) {
      return privateImgPending.get(imgPath);
    }
    const pat = getPAT();
    if (!pat) return '';

    const cleanPath = String(imgPath).replace(/^\/+/, '');
    const url = `https://api.github.com/repos/${GH_CONFIG.owner}/${GH_CONFIG.repo}/contents/${cleanPath}?ref=${encodeURIComponent(GH_CONFIG.branch)}`;
    const req = (async () => {
      try {
        const res = await fetch(url, {
          method: 'GET',
          headers: {
            'Authorization': 'Bearer ' + pat,
            'Accept': 'application/vnd.github.raw+json',
            'X-GitHub-Api-Version': '2022-11-28'
          }
        });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const blob = await res.blob();
        const objectUrl = URL.createObjectURL(blob);
        privateImgUrlCache.set(imgPath, objectUrl);
        return objectUrl;
      } catch (err) {
        return '';
      } finally {
        privateImgPending.delete(imgPath);
      }
    })();

    privateImgPending.set(imgPath, req);
    return req;
  }

  function hydratePrivateDeckImages(root) {
    const scope = root || main;
    if (!scope || !scope.querySelectorAll) return;
    scope.querySelectorAll('img[data-gh-img]').forEach(img => {
      const imgPath = img.getAttribute('data-gh-img');
      if (!imgPath) return;
      const cached = privateImgUrlCache.get(imgPath);
      if (cached) {
        img.src = cached;
        img.removeAttribute('data-gh-img');
        img.classList.remove('is-loading');
        return;
      }
      img.classList.add('is-loading');
      fetchPrivateDeckImage(imgPath).then(url => {
        if (!img.isConnected) return;
        img.classList.remove('is-loading');
        if (url) {
          img.src = url;
          img.removeAttribute('data-gh-img');
        }
      });
    });
  }

  function prefetchUpcomingPrivateCards(unseenCards) {
    if (!Array.isArray(unseenCards) || !getPAT()) return;
    let count = 0;
    for (let i = 0; i < unseenCards.length && count < 4; i++) {
      const c = unseenCards[i];
      if (!c || c.kind !== 'gh_private_img' || !c.imgPath) continue;
      count++;
      if (!privateImgUrlCache.has(c.imgPath) && !privateImgPending.has(c.imgPath)) {
        fetchPrivateDeckImage(c.imgPath);
      }
    }
  }

  function getPAT() {
    try {
      return (localStorage.getItem(GH_PAT_KEY) || '').trim();
    } catch (e) {
      return '';
    }
  }

  function setPAT(token) {
    const clean = (token || '').trim();
    if (clean) {
      localStorage.setItem(GH_PAT_KEY, clean);
      if (syncStatus.state === 'local') syncStatus.state = 'idle';
    } else {
      localStorage.removeItem(GH_PAT_KEY);
      syncStatus = { state: 'local', lastSyncedAt: '', error: '' };
    }
    updateHeaderUserPill();
  }

  function formatHHMM(dateObj) {
    const d = dateObj || new Date();
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }

  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }

  function base64ToUtf8(b64) {
    const clean = String(b64 || '').replace(/\s+/g, '');
    const bin = atob(clean);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  function ghContentUrl(userId, withRef) {
    const base = `https://api.github.com/repos/${GH_CONFIG.owner}/${GH_CONFIG.repo}/contents/users/${userId}.json`;
    return withRef ? `${base}?ref=${encodeURIComponent(GH_CONFIG.branch)}` : base;
  }

  function buildCloudPayload(st, userId) {
    const cleanAi = { ...(st.aiConfig || {}), apiKey: '' }; // 不将第三方 AI API Key 上传至 GitHub
    return {
      version: 2,
      userId,
      updatedAt: st.updatedAt || new Date().toISOString(),
      inspirations: st.inspirations || [],
      customStyles: st.customStyles || [],
      constraints: st.constraints || defaultState(userId).constraints,
      abTest: st.abTest || { step: 0, answers: [], conflictAnswers: [] },
      swipeDeck: st.swipeDeck || { history: [], blindMode: true },
      aiConfig: cleanAi
    };
  }

  function getSyncBadgeInfo() {
    const pat = getPAT();
    if (!pat) {
      return {
        pillText: '📱 本地',
        fullText: '📱 仅本地（点此配置云同步）',
        cls: 'is-local',
        pillCls: 'pill-muted'
      };
    }
    if (syncStatus.state === 'syncing') {
      return {
        pillText: '🔄 同步中...',
        fullText: '🔄 同步中...',
        cls: 'is-syncing',
        pillCls: 'pill-warn'
      };
    }
    if (syncStatus.state === 'synced') {
      const tm = syncStatus.lastSyncedAt || formatHHMM();
      return {
        pillText: `☁️ 已同步 ${tm}`,
        fullText: `☁️ 已同步 ${tm}`,
        cls: 'is-synced',
        pillCls: 'pill-green'
      };
    }
    if (syncStatus.state === 'error') {
      return {
        pillText: '⚠️ 同步失败',
        fullText: `⚠️ 同步失败（点击重试）${syncStatus.error ? ' · ' + syncStatus.error : ''}`,
        cls: 'is-error',
        pillCls: 'pill-danger'
      };
    }
    return {
      pillText: '☁️ 待同步',
      fullText: '☁️ 已配置云同步（等待拉取/推送）',
      cls: 'is-synced',
      pillCls: 'pill-green'
    };
  }

  function updateHeaderUserPill() {
    const btn = document.getElementById('adv-user-pill');
    if (!btn) return;
    if (!currentUser) {
      btn.className = 'adv-user-pill is-guest';
      btn.textContent = '👀 访客只读 · 登录';
      return;
    }
    const info = getSyncBadgeInfo();
    btn.className = `adv-user-pill ${info.cls}`;
    btn.textContent = `👤 ${currentUser} · ${info.pillText}`;
  }

  async function ghGetUserFile(userId, pat) {
    const res = await fetch(ghContentUrl(userId, true), {
      method: 'GET',
      headers: {
        'Authorization': 'Bearer ' + pat,
        'Accept': 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28'
      }
    });
    if (res.status === 404) return { notFound: true, sha: null, data: null };
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`HTTP ${res.status}${errText ? ': ' + errText.slice(0, 80) : ''}`);
    }
    const json = await res.json();
    const sha = json.sha || null;
    remoteShas[userId] = sha;
    let parsed = null;
    if (json.content) {
      const decoded = base64ToUtf8(json.content);
      parsed = decoded.trim() ? JSON.parse(decoded) : null;
    }
    return { notFound: false, sha, data: parsed };
  }

  async function pullPeerReadOnly(peerId, pat) {
    try {
      const resp = await ghGetUserFile(peerId, pat);
      if (!resp.notFound && resp.data) {
        const normalized = normalizeStateObject(resp.data, peerId);
        remotePeerStates[peerId] = normalized;
        try {
          localStorage.setItem(REMOTE_PEER_PREFIX + peerId, JSON.stringify(normalized));
        } catch (e) { /* ignore quota */ }
        return normalized;
      }
    } catch (e) {
      // 只读拉取对方失败不阻塞当前用户
    }
    return null;
  }

  function mergeUserStates(localSt, remoteSt, userId) {
    const local = normalizeStateObject(localSt, userId);
    const remote = normalizeStateObject(remoteSt, userId);
    const localTs = local.updatedAt ? (Date.parse(local.updatedAt) || 0) : 0;
    const remoteTs = remote.updatedAt ? (Date.parse(remote.updatedAt) || 0) : 0;
    const localNewer = localTs > remoteTs;
    const newer = localNewer ? local : remote;

    // 1. Inspirations: union by id and normalizedUrl, preferring imageDataUrl and more element votes
    const countElementVotes = item => {
      if (!item || !item.elements || typeof item.elements !== 'object') return 0;
      return Object.values(item.elements).filter(el => el && el.vote && el.vote !== 'ignore').length;
    };
    const pickBetterInspiration = (a, b) => {
      const hasImgA = Boolean(a && a.imageDataUrl);
      const hasImgB = Boolean(b && b.imageDataUrl);
      const votesA = countElementVotes(a);
      const votesB = countElementVotes(b);
      let primary;
      let secondary;
      if (hasImgA !== hasImgB) {
        primary = hasImgA ? a : b;
        secondary = hasImgA ? b : a;
      } else if (votesA !== votesB) {
        primary = votesA > votesB ? a : b;
        secondary = votesA > votesB ? b : a;
      } else {
        primary = localNewer ? a : b;
        secondary = localNewer ? b : a;
      }
      const merged = { ...primary };
      if (!merged.imageDataUrl && secondary && secondary.imageDataUrl) {
        merged.imageDataUrl = secondary.imageDataUrl;
      }
      if (secondary && secondary.elements && typeof secondary.elements === 'object') {
        const baseEls = { ...(merged.elements || {}) };
        if (countElementVotes(secondary) > countElementVotes(primary)) {
          merged.elements = { ...baseEls, ...secondary.elements };
        } else {
          Object.keys(secondary.elements).forEach(k => {
            const secEl = secondary.elements[k];
            const curEl = baseEls[k];
            if (secEl && secEl.vote && secEl.vote !== 'ignore' && (!curEl || !curEl.vote || curEl.vote === 'ignore')) {
              baseEls[k] = secEl;
            }
          });
          merged.elements = baseEls;
        }
      }
      return merged;
    };

    const mergedInspirations = [];
    const inspById = new Map();
    const inspByUrl = new Map();
    const ingestInspirations = (list, isLocal) => {
      (Array.isArray(list) ? list : []).forEach(item => {
        if (!item || typeof item !== 'object') return;
        const idKey = item.id ? String(item.id) : '';
        const urlKey = item.normalizedUrl ? String(item.normalizedUrl) : '';
        let existingIdx = -1;
        if (idKey && inspById.has(idKey)) existingIdx = inspById.get(idKey);
        else if (urlKey && inspByUrl.has(urlKey)) existingIdx = inspByUrl.get(urlKey);

        if (existingIdx >= 0) {
          const existing = mergedInspirations[existingIdx];
          const chosen = isLocal ? pickBetterInspiration(item, existing) : pickBetterInspiration(existing, item);
          mergedInspirations[existingIdx] = chosen;
          if (chosen.id) inspById.set(String(chosen.id), existingIdx);
          if (chosen.normalizedUrl) inspByUrl.set(String(chosen.normalizedUrl), existingIdx);
        } else {
          const idx = mergedInspirations.length;
          mergedInspirations.push({ ...item });
          if (idKey) inspById.set(idKey, idx);
          if (urlKey) inspByUrl.set(urlKey, idx);
        }
      });
    };
    ingestInspirations(remote.inspirations, false);
    ingestInspirations(local.inspirations, true);

    // 2. abTest: keep side with more answers (or newer timestamp if tied), union conflictAnswers
    const localAns = Array.isArray(local.abTest && local.abTest.answers) ? local.abTest.answers : [];
    const remoteAns = Array.isArray(remote.abTest && remote.abTest.answers) ? remote.abTest.answers : [];
    const useLocalAb = localAns.length > remoteAns.length || (localAns.length === remoteAns.length && localNewer);
    const baseAb = useLocalAb ? local.abTest : remote.abTest;
    const conflictSet = new Set([
      ...((remote.abTest && Array.isArray(remote.abTest.conflictAnswers)) ? remote.abTest.conflictAnswers : []),
      ...((local.abTest && Array.isArray(local.abTest.conflictAnswers)) ? local.abTest.conflictAnswers : [])
    ]);
    const mergedAbTest = {
      step: Number(baseAb && baseAb.step) || 0,
      answers: Array.isArray(baseAb && baseAb.answers) ? baseAb.answers.slice() : [],
      conflictAnswers: Array.from(conflictSet)
    };

    // 3. swipeDeck.history: union by cardId (preserve order, keep latest ts), keep newer blindMode
    const remoteHist = Array.isArray(remote.swipeDeck && remote.swipeDeck.history) ? remote.swipeDeck.history : [];
    const localHist = Array.isArray(local.swipeDeck && local.swipeDeck.history) ? local.swipeDeck.history : [];
    const histOrder = [];
    const histByCardId = new Map();
    const ingestHist = (list, isLocal) => {
      list.forEach(entry => {
        if (!entry || !entry.cardId) return;
        const existing = histByCardId.get(entry.cardId);
        if (!existing) {
          histOrder.push(entry.cardId);
          histByCardId.set(entry.cardId, { ...entry });
        } else {
          const exTs = existing.ts ? (Date.parse(existing.ts) || 0) : 0;
          const curTs = entry.ts ? (Date.parse(entry.ts) || 0) : 0;
          if (curTs > exTs || (curTs === exTs && isLocal && localNewer)) {
            histByCardId.set(entry.cardId, { ...entry });
          }
        }
      });
    };
    ingestHist(remoteHist, false);
    ingestHist(localHist, true);
    const mergedSwipeDeck = {
      history: histOrder.map(id => histByCardId.get(id)),
      blindMode: (newer.swipeDeck && typeof newer.swipeDeck.blindMode === 'boolean')
        ? newer.swipeDeck.blindMode
        : true
    };

    // 4. customStyles: union by id
    const csMap = new Map();
    const csOrder = [];
    const ingestCustom = (list, overwrite) => {
      (Array.isArray(list) ? list : []).forEach(cs => {
        if (!cs) return;
        const key = cs.id || cs.atlasId || cs.name;
        if (!key) return;
        if (!csMap.has(key)) {
          csOrder.push(key);
          csMap.set(key, { ...cs });
        } else if (overwrite) {
          csMap.set(key, { ...cs });
        }
      });
    };
    ingestCustom(remote.customStyles, false);
    ingestCustom(local.customStyles, localNewer);
    const mergedCustomStyles = csOrder.map(k => csMap.get(k));

    // 5. constraints: take from side with newer updatedAt
    const mergedConstraints = { ...(newer.constraints || defaultState(userId).constraints) };

    // 6. aiConfig: preserve local apiKey
    const mergedAiConfig = {
      ...(newer.aiConfig || defaultState(userId).aiConfig),
      apiKey: (local.aiConfig && local.aiConfig.apiKey) || (remote.aiConfig && remote.aiConfig.apiKey) || ''
    };

    return normalizeStateObject({
      ...newer,
      userId: userId || newer.userId || '',
      updatedAt: new Date(Math.max(localTs, remoteTs) || Date.now()).toISOString(),
      inspirations: mergedInspirations,
      customStyles: mergedCustomStyles,
      constraints: mergedConstraints,
      abTest: mergedAbTest,
      swipeDeck: mergedSwipeDeck,
      aiConfig: mergedAiConfig
    }, userId);
  }

  async function syncFromCloud(userId, opts) {
    const targetUser = userId || currentUser;
    const pat = getPAT();
    if (!targetUser || !pat) {
      syncStatus.state = pat ? 'idle' : 'local';
      updateHeaderUserPill();
      return false;
    }
    syncStatus.state = 'syncing';
    syncStatus.error = '';
    updateHeaderUserPill();
    loadPrivateSwipeDeck(false);

    try {
      const peerId = otherUserId(targetUser);
      const [selfResp] = await Promise.all([
        ghGetUserFile(targetUser, pat),
        pullPeerReadOnly(peerId, pat)
      ]);

      if (!selfResp.notFound && selfResp.data) {
        const remoteState = normalizeStateObject(selfResp.data, targetUser);
        // 保留本机 aiConfig.apiKey
        if (state.aiConfig && state.aiConfig.apiKey && (!remoteState.aiConfig || !remoteState.aiConfig.apiKey)) {
          remoteState.aiConfig = { ...remoteState.aiConfig, apiKey: state.aiConfig.apiKey };
        }
        const remoteHasData = hasMeaningfulData(remoteState);
        const localHasData = hasMeaningfulData(state);

        if (remoteHasData && (!localHasData || (opts && opts.forceRemote))) {
          state = remoteState;
          saveState({ skipCloud: true, preserveUpdatedAt: true });
          syncStatus = { state: 'synced', lastSyncedAt: formatHHMM(), error: '' };
          updateHeaderUserPill();
          render();
          if (opts && opts.notify) toast(`已从云端拉取 ${targetUser} 与 ${peerId} 的最新数据`);
          return true;
        } else if (remoteHasData && localHasData) {
          const merged = mergeUserStates(state, remoteState, targetUser);
          const comparable = stObj => {
            const p = buildCloudPayload(stObj, targetUser);
            return JSON.stringify({
              inspirations: p.inspirations,
              customStyles: p.customStyles,
              constraints: p.constraints,
              abTest: p.abTest,
              swipeDeck: p.swipeDeck,
              aiConfig: p.aiConfig
            });
          };
          const needsPush = comparable(merged) !== comparable(remoteState);
          if (needsPush) {
            merged.updatedAt = new Date().toISOString();
            state = merged;
            saveState({ skipCloud: true, preserveUpdatedAt: true });
            render();
            if (opts && opts.notify) toast('检测到多端增量数据，已字段级无损合并并同步至云端…');
            return await pushUserToCloud(targetUser, false);
          } else {
            state = merged;
            saveState({ skipCloud: true, preserveUpdatedAt: true });
            syncStatus = { state: 'synced', lastSyncedAt: formatHHMM(), error: '' };
            updateHeaderUserPill();
            render();
            if (opts && opts.notify) toast(`已从云端拉取 ${targetUser} 与 ${peerId} 的最新数据`);
            return true;
          }
        } else if (localHasData) {
          if (opts && opts.notify) toast('检测到本地数据较新，正在推送至云端…');
          return await pushUserToCloud(targetUser, false);
        }
      } else if (hasMeaningfulData(state)) {
        return await pushUserToCloud(targetUser, false);
      }

      syncStatus = { state: 'synced', lastSyncedAt: formatHHMM(), error: '' };
      updateHeaderUserPill();
      if (mode === 'plan' && planTab === 'couple') render();
      if (opts && opts.notify) toast(`云端已是最新（${syncStatus.lastSyncedAt}）`);
      return true;
    } catch (err) {
      syncStatus = { state: 'error', lastSyncedAt: syncStatus.lastSyncedAt, error: err.message || '网络异常' };
      updateHeaderUserPill();
      if (opts && opts.notify) toast('云端拉取失败：' + (err.message || '请检查 PAT 权限或网络'));
      return false;
    }
  }

  async function pushUserToCloud(userId, isRetry) {
    const targetUser = userId || currentUser;
    const pat = getPAT();
    if (!targetUser || !pat) return false;

    syncStatus.state = 'syncing';
    syncStatus.error = '';
    updateHeaderUserPill();

    try {
      let sha = remoteShas[targetUser];
      if (!sha) {
        const probe = await ghGetUserFile(targetUser, pat);
        sha = probe.sha || null;
      }
      const payload = buildCloudPayload(state, targetUser);
      const bodyObj = {
        message: `sync(${targetUser}): update room-atlas data ${payload.updatedAt}`,
        content: utf8ToBase64(JSON.stringify(payload, null, 2)),
        branch: GH_CONFIG.branch
      };
      if (sha) bodyObj.sha = sha;

      const res = await fetch(ghContentUrl(targetUser, false), {
        method: 'PUT',
        headers: {
          'Authorization': 'Bearer ' + pat,
          'Accept': 'application/vnd.github+json',
          'X-GitHub-Api-Version': '2022-11-28',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(bodyObj)
      });

      if (res.status === 409 && !isRetry) {
        // 遇到 409 Conflict 自动重新 GET 最新 sha 后重试一次
        remoteShas[targetUser] = null;
        await ghGetUserFile(targetUser, pat);
        return await pushUserToCloud(targetUser, true);
      }

      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        throw new Error(`HTTP ${res.status}${errText ? ': ' + errText.slice(0, 80) : ''}`);
      }

      const result = await res.json();
      if (result && result.content && result.content.sha) {
        remoteShas[targetUser] = result.content.sha;
      }
      syncStatus = { state: 'synced', lastSyncedAt: formatHHMM(), error: '' };
      updateHeaderUserPill();
      return true;
    } catch (err) {
      syncStatus = { state: 'error', lastSyncedAt: syncStatus.lastSyncedAt, error: err.message || '写入失败' };
      updateHeaderUserPill();
      return false;
    }
  }

  function scheduleCloudPush() {
    if (!currentUser || !getPAT()) return;
    clearTimeout(syncDebounceTimer);
    syncDebounceTimer = setTimeout(() => {
      pushUserToCloud(currentUser, false);
    }, 1800);
  }

  function saveState(opts) {
    if (!currentUser) return;
    if (!(opts && opts.preserveUpdatedAt)) {
      state.updatedAt = new Date().toISOString();
    }
    state.userId = currentUser;
    try {
      localStorage.setItem(userStorageKey(currentUser), JSON.stringify(state));
    } catch (e) {
      toast('本地存储空间接近上限，建议删除部分旧图或导出备份。');
    }
    if (!(opts && opts.skipCloud)) {
      scheduleCloudPush();
    }
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function uid(prefix) {
    return (prefix || 'id') + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }

  let toastTimer = null;
  function toast(msg) {
    let el = document.getElementById('adv-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'adv-toast';
      el.className = 'adv-toast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
  }

  // ==================== 同步自定义风格到原有图鉴 S / ids ====================
  function syncCustomStylesToAtlas() {
    S.length = BUILTIN_COUNT + 1;
    ids.length = BUILTIN_COUNT;
    state.customStyles.forEach((cs, idx) => {
      const styleId = BUILTIN_COUNT + 1 + idx;
      cs.atlasId = styleId;
      const nearStr = [styleId].concat((cs.baseStyleIds || [5, 1, 3]).slice(0, 3)).join(' ');
      const palHex = (cs.paletteHex && cs.paletteHex.length ? cs.paletteHex : ['bd773e', 'e6e1d9', '69402c'])
        .map(h => h.replace(/^#/, '')).slice(0, 3).join(' ');
      S.push([
        cs.name,
        '自定义 ' + (cs.group || '混搭'),
        nearStr,
        cs.tagline || '个人定制混搭客厅风格',
        cs.colorsText || '暖白、胡桃棕、浅灰',
        cs.materialsText || '胡桃木、布艺、浅灰亮面地砖',
        cs.furnitureText || '圆润布艺沙发、细腿木茶几、悬空电视柜',
        cs.lookForText || '结合个人灵感与天琴海现状约束定制的混搭方案。',
        palHex
      ]);
      ids.push(styleId);
    });
    if (A > S.length - 1) A = 1;
    if (B > S.length - 1 || B === A) B = A === 1 ? 6 : 1;
    if (cur > S.length - 1) cur = 1;
  }

  // ==================== 色彩工具 & 本地像素分析 ====================
  function hexToRgb(hex) {
    const h = hex.replace(/^#/, '');
    const v = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
    return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
  }
  function rgbToHex(r, g, b) {
    return '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  }
  function colorDist(rgb1, rgb2) {
    return Math.sqrt(
      Math.pow(rgb1[0] - rgb2[0], 2) +
      Math.pow(rgb1[1] - rgb2[1], 2) +
      Math.pow(rgb1[2] - rgb2[2], 2)
    );
  }

  function analyzeCanvasPixels(canvas) {
    const w = 64, h = 48;
    const tmp = document.createElement('canvas');
    tmp.width = w; tmp.height = h;
    const ctx = tmp.getContext('2d');
    ctx.drawImage(canvas, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h).data;

    // 8x8 灰度指纹
    const fpC = document.createElement('canvas');
    fpC.width = 8; fpC.height = 8;
    const fpCtx = fpC.getContext('2d');
    fpCtx.drawImage(canvas, 0, 0, 8, 8);
    const fpD = fpCtx.getImageData(0, 0, 8, 8).data;
    const grays = [];
    for (let i = 0; i < fpD.length; i += 4) {
      grays.push(0.299 * fpD[i] + 0.587 * fpD[i + 1] + 0.114 * fpD[i + 2]);
    }
    const avgGray = grays.reduce((a, b) => a + b, 0) / grays.length;
    const fingerprint = grays.map(g => g >= avgGray ? '1' : '0').join('');

    // 颜色分桶统计与冷暖/饱和度分析
    const buckets = new Map();
    let warmSum = 0, satSum = 0, lumSum = 0, lowSatCount = 0, darkWoodCount = 0, lightWoodCount = 0;
    const total = w * h;
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i], g = data[i + 1], b = data[i + 2];
      const max = Math.max(r, g, b), min = Math.min(r, g, b);
      const sat = max === 0 ? 0 : (max - min) / max;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      satSum += sat;
      lumSum += lum;
      warmSum += (r - b);
      if (sat < 0.12) lowSatCount++;
      if (r > g + 15 && g > b + 8 && lum > 55 && lum < 155) darkWoodCount++;
      if (r > g + 8 && g > b + 12 && lum >= 155 && lum < 225) lightWoodCount++;

      const key = `${r >> 5},${g >> 5},${b >> 5}`;
      const curB = buckets.get(key) || { count: 0, r: 0, g: 0, b: 0 };
      curB.count++; curB.r += r; curB.g += g; curB.b += b;
      buckets.set(key, curB);
    }

    const sorted = Array.from(buckets.values()).sort((a, b) => b.count - a.count);
    const palette = [];
    for (const bk of sorted) {
      const rgb = [bk.r / bk.count, bk.g / bk.count, bk.b / bk.count];
      if (palette.every(p => colorDist(hexToRgb(p), rgb) > 36)) {
        palette.push(rgbToHex(rgb[0], rgb[1], rgb[2]));
      }
      if (palette.length >= 5) break;
    }
    while (palette.length < 5 && sorted[palette.length]) {
      const bk = sorted[palette.length];
      palette.push(rgbToHex(bk.r / bk.count, bk.g / bk.count, bk.b / bk.count));
    }

    const avgWarm = warmSum / total;
    const avgSat = satSum / total;
    const avgLum = lumSum / total;
    const lowSatRatio = lowSatCount / total;
    const looksLikeFloorplan = lowSatRatio > 0.90 && avgLum > 170;

    return {
      fingerprint,
      palette,
      avgWarm,
      avgSat,
      avgLum,
      warmth: avgWarm > 14 ? 'warm' : avgWarm < -8 ? 'cool' : 'neutral',
      darkWoodRatio: darkWoodCount / total,
      lightWoodRatio: lightWoodCount / total,
      looksLikeFloorplan
    };
  }

  // 生成 6 维元素拆解与风格匹配（严格遵守纯平面图防误判硬规则）
  function buildElementsAndMatches(item, px) {
    if (item.sourceType === '平面图纸') {
      const unknownText = '未知（仅平面图，不凭空认定装修风格）';
      item.isFloorplan = true;
      item.warmth = 'unknown';
      item.analysisSource = 'floorplan_layout';
      item.elements = {
        color:     { label: '配色倾向',       value: unknownText, basis: '平面图未知', vote: null, tags: [] },
        wood:      { label: '木色与木作',     value: unknownText, basis: '平面图未知', vote: null, tags: [] },
        material:  { label: '主要材质',       value: unknownText, basis: '平面图未知', vote: null, tags: [] },
        furniture: { label: '家具形态',       value: unknownText, basis: '平面图未知', vote: null, tags: [] },
        lighting:  { label: '灯光与色温氛围', value: unknownText, basis: '平面图未知', vote: null, tags: [] },
        space:     { label: '地面与空间布局条件', value: '仅提取平面布局条件：可核对开间进深、采光面朝向、动线与门洞/沙发电视墙关系（材质与色彩未凭空推断）', basis: '人工确认', vote: null, tags: ['布局参考'] }
      };
      item.matchedStyles = [];
      item.mixTags = [];
      return;
    }

    item.isFloorplan = false;
    if (!px) {
      item.analysisSource = 'manual';
      item.elements = {
        color:     { label: '配色倾向',       value: '待补传截图或手动补充主配色', basis: '人工确认', vote: null, tags: [] },
        wood:      { label: '木色与木作',     value: '待补传截图或手动补充木色倾向', basis: '人工确认', vote: null, tags: [] },
        material:  { label: '主要材质',       value: '待补传截图或手动补充材质特征', basis: '人工确认', vote: null, tags: [] },
        furniture: { label: '家具形态',       value: '待补传截图或手动补充沙发/茶几轮廓', basis: '人工确认', vote: null, tags: [] },
        lighting:  { label: '灯光与色温氛围', value: '待补传截图或手动补充色温氛围', basis: '人工确认', vote: null, tags: [] },
        space:     { label: '地面与空间条件', value: '待确认地面材质与天琴海灰砖差异', basis: '人工确认', vote: null, tags: [] }
      };
      item.matchedStyles = [];
      return;
    }

    item.palette = px.palette;
    item.warmth = px.warmth;
    item.analysisSource = 'local_pixel';

    const hasDarkWood = px.darkWoodRatio > 0.10;
    const hasLightWood = px.lightWoodRatio > 0.12;
    const isWarm = px.warmth === 'warm';
    const isBright = px.avgLum > 165;

    const colorVal = isWarm
      ? (hasDarkWood ? '暖米白 + 胡桃棕 / 焦糖暖调' : '奶白 / 燕麦暖米色系')
      : (px.warmth === 'cool' ? '冷灰 / 雾白偏清冷色调' : '暖灰 + 雾白中性低饱和色系');

    const woodVal = hasDarkWood
      ? '胡桃木 / 暖深木色占比较明显（木质家具或木地板特征）'
      : (hasLightWood ? '浅橡木 / 原木暖浅色纹理为主' : '木色占比偏低，以中性灰白/石材为主');

    const matVal = hasDarkWood
      ? '胡桃木饰面、暖感布艺/皮质、局部织物地毯'
      : (isBright ? '哑光涂料、浅色布艺、棉麻或浅木' : '哑光柜门、石材/瓷砖、细金属线条');

    const furnVal = hasDarkWood
      ? '圆润或细腿中古边柜、松弛主沙发与造型单椅'
      : (isWarm ? '圆润柔和布艺沙发、低矮圆几' : '低靠背直排沙发、利落几何茶几');

    const lightVal = isWarm
      ? '偏暖氛围光（约 2700–3200K 暖光倾向，柔和无冷白眩光）'
      : '中性漫反射光（约 3500K 左右，明亮利落）';

    const spaceVal = (hasDarkWood || hasLightWood)
      ? '参考图含明显暖木地面/大面积木色；天琴海 28F 现状为浅灰亮面地砖（需注意地面材质替换策略）'
      : '浅中性地面与简洁墙面，与天琴海 28F 浅灰亮面地砖基调较接近';

    const colorTags = isWarm ? ['warm', '暖色'] : ['neutral', '灰白'];
    const woodTags = hasDarkWood ? ['dark_wood', 'wood_floor', '胡桃木'] : (hasLightWood ? ['light_wood', 'wood_floor', '浅橡木'] : ['no_wood']);
    const matTags = hasDarkWood ? ['胡桃木', '布艺', '皮革'] : ['哑光', '布艺'];
    const furnTags = hasDarkWood ? ['leather_straight', 'fabric_round', '中古'] : (isWarm ? ['fabric_round'] : ['minimal_low']);
    const lightTags = isWarm ? ['warm_light'] : ['neutral_light'];
    const spaceTags = (hasDarkWood || hasLightWood) ? ['wood_floor', 'diff_gray_tile'] : ['gray_tile_ok'];

    item.elements = {
      color:     { label: '配色倾向',       value: colorVal, basis: '本地像素采样', vote: null, tags: colorTags },
      wood:      { label: '木色与木作',     value: woodVal,  basis: '本地像素采样', vote: null, tags: woodTags },
      material:  { label: '主要材质',       value: matVal,   basis: '本地像素采样', vote: null, tags: matTags },
      furniture: { label: '家具形态',       value: furnVal,  basis: '本地像素采样', vote: null, tags: furnTags },
      lighting:  { label: '灯光与色温氛围', value: lightVal, basis: '本地像素采样', vote: null, tags: lightTags },
      space:     { label: '地面与空间条件', value: spaceVal, basis: '本地像素采样', vote: null, tags: spaceTags }
    };

    computeItemStyleMatches(item);
  }

  function computeItemStyleMatches(item) {
    if (item.sourceType === '平面图纸' || !item.palette || !item.palette.length) {
      item.matchedStyles = [];
      return;
    }
    const itemRgbs = item.palette.map(hexToRgb);
    const woodTags = (item.elements.wood && item.elements.wood.tags) || [];
    const lightTags = (item.elements.lighting && item.elements.lighting.tags) || [];
    const hasDarkWood = woodTags.includes('dark_wood');
    const hasLightWood = woodTags.includes('light_wood');
    const hasWoodFloor = ((item.elements.space && item.elements.space.tags) || []).includes('wood_floor');

    const scores = [];
    for (let id = 1; id <= BUILTIN_COUNT; id++) {
      const sPal = S[id][8].split(' ').map(h => hexToRgb('#' + h));
      let minDistSum = 0;
      for (const sRgb of sPal) {
        let best = 999;
        for (const iRgb of itemRgbs) {
          const d = colorDist(sRgb, iRgb);
          if (d < best) best = d;
        }
        minDistSum += best;
      }
      const avgDist = minDistSum / sPal.length;
      let sc = Math.max(20, Math.round(100 - avgDist * 0.42));
      const tr = STYLE_TRAITS[id];
      const overlaps = [];
      const diffs = [];

      if (tr.warmth === item.warmth) { sc += 10; overlaps.push(item.warmth === 'warm' ? '整体暖色调一致' : '中性色基调一致'); }
      if (hasDarkWood && tr.wood === 'dark') { sc += 14; overlaps.push('胡桃/深木色特征重合'); }
      if (hasLightWood && tr.wood === 'light') { sc += 14; overlaps.push('浅橡木/原木色特征重合'); }
      if (!hasDarkWood && !hasLightWood && tr.wood === 'none') { sc += 10; overlaps.push('低木色比例一致'); }
      if (lightTags.includes('warm_light') && tr.lightTemp === 'warm') { sc += 6; overlaps.push('暖光氛围一致'); }

      if (hasWoodFloor && state.constraints.grayTile.status === 'lock') {
        diffs.push('参考图偏向暖木地面，天琴海现状为浅灰亮面地砖（建议用木质家具+浅色低绒地毯过渡）');
      }
      if (tr.needsWoodFloor && state.constraints.grayTile.status === 'lock') {
        diffs.push(`${S[id][0]}传统做法依赖木地板，保留灰砖时需调整地面软装策略`);
      }
      if (!diffs.length) {
        diffs.push(`局部家具比例与材质细节可结合天琴海现状微调`);
      }
      if (!overlaps.length) overlaps.push('色彩明度与空间层次接近');

      scores.push({ id, score: Math.min(98, sc), overlaps, diffs });
    }
    scores.sort((a, b) => b.score - a.score);
    item.matchedStyles = scores.slice(0, 3);
    if (!item.mixTags || !item.mixTags.length) {
      item.mixTags = item.matchedStyles.slice(0, 2).map(m => S[m.id][0]);
    }
  }

  // ==================== 冲突检测与动态双维推荐引擎 ====================
  function detectWoodFloorConflict(targetState) {
    const st = targetState || state;
    if (!st || !st.constraints || !st.constraints.grayTile || st.constraints.grayTile.status !== 'lock') return null;

    const likedWoodReasons = [];
    (st.inspirations || []).forEach(item => {
      if (item.sourceType === '平面图纸') return;
      const woodEl = item.elements && item.elements.wood;
      const spaceEl = item.elements && item.elements.space;
      if (woodEl && woodEl.vote === 'like' && (woodEl.tags.includes('dark_wood') || woodEl.tags.includes('light_wood') || woodEl.tags.includes('wood_floor'))) {
        likedWoodReasons.push(`灵感《${item.title}》中点赞了「${woodEl.label}」`);
      }
      if (spaceEl && spaceEl.vote === 'like' && spaceEl.tags.includes('wood_floor')) {
        likedWoodReasons.push(`灵感《${item.title}》中点赞了暖木空间感`);
      }
    });

    const woodAns = ((st.abTest && st.abTest.answers) || []).find(a => a.qId === 'wood');
    if (woodAns && (woodAns.choice === 'right' || woodAns.choice === 'left' || woodAns.choice === 'both')) {
      likedWoodReasons.push('单变量测试中明确表达了对暖木色的偏好');
    }

    if (!likedWoodReasons.length) return null;
    const cAnswers = (st.abTest && st.abTest.conflictAnswers) || [];
    return {
      reasons: likedWoodReasons,
      resolved: cAnswers.length > 0,
      answers: cAnswers
    };
  }

  // ==================== 56 张内置快刷训练卡池（+ 当前登录用户非平面图灵感） ====================
  function deriveInspirationSwipeTraits(item) {
    const tr = {};
    if (item.warmth && item.warmth !== 'unknown') tr.warmth = item.warmth;
    const woodTags = (item.elements && item.elements.wood && item.elements.wood.tags) || [];
    if (woodTags.includes('dark_wood')) tr.wood = 'dark';
    else if (woodTags.includes('light_wood')) tr.wood = 'light';
    else if (woodTags.includes('no_wood')) tr.wood = 'none';
    const furnTags = (item.elements && item.elements.furniture && item.elements.furniture.tags) || [];
    if (furnTags.includes('fabric_round')) tr.sofa = 'fabric_round';
    else if (furnTags.includes('leather_straight')) tr.sofa = 'leather_straight';
    else if (furnTags.includes('minimal_low')) tr.sofa = 'minimal_low';
    const lightTags = (item.elements && item.elements.lighting && item.elements.lighting.tags) || [];
    if (lightTags.includes('warm_light')) tr.lightTemp = 'warm';
    else if (lightTags.includes('neutral_light')) tr.lightTemp = 'neutral';
    return tr;
  }

  const FRAMING_WEIGHTS = {
    wide:   { warmth: 1.0, wood: 0.8, sofa: 1.0, decor: 1.0, lightTemp: 1.0, style: 1.0 },
    detail: { warmth: 0.7, wood: 1.2, sofa: 0.3, decor: 0.3, lightTemp: 1.0, style: 0.3 }
  };

  function getEntryFraming(entry, cardMap) {
    if (entry && (entry.framing === 'detail' || entry.framing === 'wide')) {
      return entry.framing;
    }
    const card = entry && cardMap && cardMap[entry.cardId];
    return (card && card.framing === 'detail') ? 'detail' : 'wide';
  }

  function buildSwipeDeckCards(targetState, opts) {
    // 1. 16 张基础天琴海 28F 灰砖写实摄影卡（左右错开排列，避免同题连续出现）
    const baseAbQuestions = AB_QUESTIONS.filter(q => !q.id.startsWith('tqh_'));
    const tqhR3Questions = AB_QUESTIONS.filter(q => q.id.startsWith('tqh_'));

    const pairLefts = baseAbQuestions.map(q => ({
      cardId: 'pair_' + q.id + '_left',
      kind: 'img',
      deckGroup: 'builtin',
      framing: 'wide',
      img: q.left.img,
      title: q.left.label,
      subtitle: q.title,
      desc: q.left.desc,
      traits: q.left.traits || {},
      tags: [q.left.label],
      grayTileFit: 92,
      sourceLabel: '天琴海灰砖写实'
    }));
    const pairRights = baseAbQuestions.map((_, idx) => {
      const q = baseAbQuestions[(idx + 3) % baseAbQuestions.length];
      return {
        cardId: 'pair_' + q.id + '_right',
        kind: 'img',
        deckGroup: 'builtin',
        framing: 'wide',
        img: q.right.img,
        title: q.right.label,
        subtitle: q.title,
        desc: q.right.desc,
        traits: q.right.traits || {},
        tags: [q.right.label],
        grayTileFit: 92,
        sourceLabel: '天琴海灰砖写实'
      };
    });
    const pairsOrdered = pairLefts.concat(pairRights); // 16 张

    // 1b. 12 张天琴海 28F 东户可行轻改造精准定制卡（Round 3）
    const tqhLefts = tqhR3Questions.map(q => ({
      cardId: 'pair_' + q.id + '_left',
      kind: 'img',
      deckGroup: 'tqh_r3',
      framing: 'wide',
      img: q.left.img,
      title: q.left.label,
      subtitle: q.title,
      desc: q.left.desc,
      traits: q.left.traits || {},
      tags: [q.left.label],
      grayTileFit: 96,
      sourceLabel: '天琴海28F定制'
    }));
    const tqhRights = tqhR3Questions.map((_, idx) => {
      const q = tqhR3Questions[(idx + 2) % tqhR3Questions.length];
      return {
        cardId: 'pair_' + q.id + '_right',
        kind: 'img',
        deckGroup: 'tqh_r3',
        framing: 'wide',
        img: q.right.img,
        title: q.right.label,
        subtitle: q.title,
        desc: q.right.desc,
        traits: q.right.traits || {},
        tags: [q.right.label],
        grayTileFit: 96,
        sourceLabel: '天琴海28F定制'
      };
    });
    const tqhR3Deck = tqhLefts.concat(tqhRights); // 12 张

    // 2. 40 张内置客厅风格卡（20 种风格 × 2 套示例，确定性洗牌且同风格不相邻）
    const makeStyleCard = (id, setIdx) => ({
      cardId: 'style_' + id + '_s' + setIdx,
      kind: 'canvas',
      deckGroup: 'builtin',
      framing: 'wide',
      styleId: id,
      setIdx,
      title: S[id][0],
      subtitle: S[id][1],
      desc: S[id][3],
      traits: STYLE_TRAITS[id],
      tags: (STYLE_TRAITS[id] && STYLE_TRAITS[id].tags) ? STYLE_TRAITS[id].tags.slice() : [],
      grayTileFit: (STYLE_TRAITS[id] && STYLE_TRAITS[id].grayTileFit) || 75,
      sourceLabel: setIdx === 0 ? '图鉴示例 1' : '图鉴示例 2'
    });
    const set0Cards = [];
    const set1Cards = [];
    for (let k = 0; k < BUILTIN_COUNT; k++) {
      const id0 = ((k * 7 + 2) % BUILTIN_COUNT) + 1;
      const id1 = ((k * 11 + 5) % BUILTIN_COUNT) + 1;
      set0Cards.push(makeStyleCard(id0, 0));
      set1Cards.push(makeStyleCard(id1, 1));
    }
    const stylesOrdered = set0Cards.concat(set1Cards); // 40 张

    // 3. 确定性交错：[P, S, S, P, S, S, S] × 8 = 56 张
    const builtinDeck = [];
    let pIdx = 0;
    let sIdx = 0;
    const pattern = ['P', 'S', 'S', 'P', 'S', 'S', 'S'];
    for (let round = 0; round < 8; round++) {
      for (let j = 0; j < pattern.length; j++) {
        if (pattern[j] === 'P' && pIdx < pairsOrdered.length) {
          builtinDeck.push(pairsOrdered[pIdx++]);
        } else if (sIdx < stylesOrdered.length) {
          builtinDeck.push(stylesOrdered[sIdx++]);
        }
      }
    }

    // 4. 登录状态下，收集当前用户私有灵感库中的有效非平面图图片卡
    const mineDeck = [];
    const st = targetState !== undefined ? targetState : (!isGuest() ? state : null);
    if (st && st === state && !isGuest() && Array.isArray(st.inspirations)) {
      st.inspirations.forEach(item => {
        if (!item || item.sourceType === '平面图纸' || !item.imageDataUrl) return;
        const matchedId = (item.matchedStyles && item.matchedStyles[0]) ? item.matchedStyles[0].id : null;
        mineDeck.push({
          cardId: 'insp_' + item.id,
          kind: 'img',
          deckGroup: 'mine',
          framing: 'wide',
          img: item.imageDataUrl,
          title: item.title || '我的灵感图',
          subtitle: item.sourceType || '灵感参考',
          desc: item.notes || ((item.elements && item.elements.color && item.elements.color.value) || '来自我的灵感库'),
          traits: deriveInspirationSwipeTraits(item),
          tags: (item.mixTags && item.mixTags.length) ? item.mixTags.slice() : ['灵感库'],
          styleId: matchedId,
          grayTileFit: 80,
          sourceLabel: '我的灵感'
        });
      });
    }

    // 5. 私有小红书实景训练牌堆（仅在内存已加载 privateDeckCatalog 时加入）
    const xhsDeck = (privateDeckCatalog && Array.isArray(privateDeckCatalog.cards) && privateDeckCatalog.cards.length)
      ? privateDeckCatalog.cards.map(c => ({
        cardId: c.cardId,
        kind: 'gh_private_img',
        imgPath: c.imgPath,
        deckGroup: 'xhs',
        framing: c.framing === 'detail' ? 'detail' : 'wide',
        title: c.title || '小红书实景',
        subtitle: c.sourceLabel || '小红书实景',
        desc: c.author ? '小红书实景 · ' + c.author : (c.sourceLabel || '小红书实景'),
        traits: c.traits || {},
        tags: Array.isArray(c.tags) ? c.tags.slice() : [],
        grayTileFit: typeof c.grayTileFit === 'number' ? c.grayTileFit : 82,
        styleId: c.styleId || null,
        sourceLabel: c.sourceLabel || '小红书实景',
        noteUrl: c.noteUrl || ''
      }))
      : [];

    const activeFilter = (opts && opts.ignoreFilter)
      ? 'all'
      : ((opts && opts.forceFilter) ? opts.forceFilter : getEffectiveSwipeDeckFilter());
    let fullDeck;
    if (activeFilter === 'tqh_r3') {
      fullDeck = tqhR3Deck;
    } else if (activeFilter === 'builtin') {
      fullDeck = builtinDeck.concat(mineDeck);
    } else if (activeFilter === 'xhs') {
      fullDeck = xhsDeck.length ? xhsDeck : builtinDeck.concat(mineDeck);
    } else if (!xhsDeck.length) {
      // 'all' 且无私有小红书牌堆：合并天琴海 28F 定制 12 张 + 内置 56 张 + 个人灵感卡
      fullDeck = tqhR3Deck.concat(builtinDeck, mineDeck);
    } else {
      // 全部牌堆：天琴海 28F 定制 12 张 + 每 2 张小红书实景卡交错 1 张内置精选卡，末尾追加个人灵感卡
      const interleaved = [];
      let xIdx = 0;
      let bIdx = 0;
      while (xIdx < xhsDeck.length || bIdx < builtinDeck.length) {
        if (xIdx < xhsDeck.length) interleaved.push(xhsDeck[xIdx++]);
        if (xIdx < xhsDeck.length) interleaved.push(xhsDeck[xIdx++]);
        if (bIdx < builtinDeck.length) interleaved.push(builtinDeck[bIdx++]);
      }
      fullDeck = tqhR3Deck.concat(interleaved, mineDeck);
    }

    if (opts && opts.ignoreFraming) {
      return fullDeck;
    }
    const targetFraming = (opts && opts.forceFraming) ? opts.forceFraming : swipeFramingQueue;
    return fullDeck.filter(c => (c.framing || 'wide') === targetFraming);
  }

  function buildSwipeCardMap(st) {
    const map = {};
    buildSwipeDeckCards(st, { ignoreFilter: true, ignoreFraming: true }).forEach(c => { map[c.cardId] = c; });
    if (st && Array.isArray(st.inspirations)) {
      st.inspirations.forEach(item => {
        if (!item || item.sourceType === '平面图纸' || !item.imageDataUrl) return;
        const key = 'insp_' + item.id;
        if (!map[key]) {
          map[key] = {
            cardId: key,
            kind: 'img',
            framing: 'wide',
            img: item.imageDataUrl,
            title: item.title || '灵感图',
            subtitle: item.sourceType || '灵感参考',
            desc: item.notes || '',
            traits: deriveInspirationSwipeTraits(item),
            tags: (item.mixTags && item.mixTags.length) ? item.mixTags.slice() : ['灵感库'],
            styleId: (item.matchedStyles && item.matchedStyles[0]) ? item.matchedStyles[0].id : null,
            grayTileFit: 80,
            sourceLabel: '灵感库'
          };
        }
      });
    }
    return map;
  }

  function extractUserPref(st) {
    const pref = {
      warmth: { warm: 0, neutral: 0, cool: 0 },
      wood:   { dark: 0, light: 0, none: 0 },
      sofa:   { fabric_round: 0, leather_straight: 0, minimal_low: 0 },
      decor:  { minimal: 0, moderate: 0, rich: 0 },
      light:  { warm: 0, neutral: 0 },
      likedStyleBoost: {},
      dislikedStylePenalty: {},
      trace: []
    };

    // 1. 来自灵感库逐元素投票（仅非平面图）
    (st.inspirations || []).forEach(item => {
      if (item.sourceType === '平面图纸') return; // 硬规则：绝不纳入审美偏好打分
      if (!item.elements) return;
      Object.entries(item.elements).forEach(([k, el]) => {
        if (!el || !el.vote || el.vote === 'ignore') return;
        const sign = el.vote === 'like' ? 1 : -1;
        const verb = sign > 0 ? '喜欢' : '不喜欢';
        const tags = el.tags || [];
        if (k === 'color') {
          if (tags.includes('warm') || /暖|奶|棕|焦糖/.test(el.value)) pref.warmth.warm += 12 * sign;
          else pref.warmth.neutral += 10 * sign;
          pref.trace.push({ dim: 'warmth', sign, text: `灵感《${item.title}》${verb}「配色：${el.value.slice(0, 14)}」` });
        }
        if (k === 'wood') {
          if (tags.includes('dark_wood') || /胡桃|深木|柚木/.test(el.value)) {
            pref.wood.dark += 15 * sign;
            pref.trace.push({ dim: 'wood_dark', sign, text: `灵感《${item.title}》${verb}「胡桃/深木色」` });
          } else if (tags.includes('light_wood') || /浅橡|原木|白蜡/.test(el.value)) {
            pref.wood.light += 15 * sign;
            pref.trace.push({ dim: 'wood_light', sign, text: `灵感《${item.title}》${verb}「浅橡木/原木色」` });
          } else {
            pref.wood.none += 10 * sign;
          }
        }
        if (k === 'furniture') {
          if (tags.includes('fabric_round') || /圆润|布艺|弧/.test(el.value)) {
            pref.sofa.fabric_round += 12 * sign;
            pref.trace.push({ dim: 'sofa_round', sign, text: `灵感《${item.title}》${verb}「圆润/布艺家具」` });
          }
          if (tags.includes('leather_straight') || /皮|细腿|中古/.test(el.value)) {
            pref.sofa.leather_straight += 12 * sign;
            pref.trace.push({ dim: 'sofa_leather', sign, text: `灵感《${item.title}》${verb}「皮质/中古家具」` });
          }
        }
        if (k === 'lighting') {
          if (tags.includes('warm_light') || /暖|2700|3000|3200/.test(el.value)) {
            pref.light.warm += 12 * sign;
            pref.trace.push({ dim: 'light_warm', sign, text: `灵感《${item.title}》${verb}「暖色温灯光」` });
          } else {
            pref.light.neutral += 10 * sign;
          }
        }
        if (item.matchedStyles && item.matchedStyles.length) {
          const topId = item.matchedStyles[0].id;
          if (sign > 0) pref.likedStyleBoost[topId] = (pref.likedStyleBoost[topId] || 0) + 5;
          else pref.dislikedStylePenalty[topId] = (pref.dislikedStylePenalty[topId] || 0) + 4;
        }
      });
    });

    // 2. 来自单变量同场景对比测试
    ((st.abTest && st.abTest.answers) || []).forEach(ans => {
      if (ans.choice === 'skip') return;
      const q = AB_QUESTIONS.find(x => x.id === ans.qId);
      if (!q) return;
      const applySide = (sideObj, sign, label) => {
        const t = sideObj.traits || {};
        if (t.wood === 'dark')  pref.wood.dark += 16 * sign;
        if (t.wood === 'light') pref.wood.light += 16 * sign;
        if (t.warmth === 'warm') pref.warmth.warm += 10 * sign;
        if (t.warmth === 'neutral') pref.warmth.neutral += 10 * sign;
        if (t.sofa === 'fabric_round') pref.sofa.fabric_round += 14 * sign;
        if (t.sofa === 'leather_straight') pref.sofa.leather_straight += 14 * sign;
        if (t.sofa === 'minimal_low') pref.sofa.minimal_low += 14 * sign;
        if (t.decor === 'minimal') pref.decor.minimal += 14 * sign;
        if (t.decor === 'moderate') pref.decor.moderate += 12 * sign;
        if (t.decor === 'rich') pref.decor.rich += 14 * sign;
        if (t.lightTemp === 'warm') pref.light.warm += 14 * sign;
        if (t.lightTemp === 'neutral') pref.light.neutral += 14 * sign;
        pref.trace.push({ dim: ans.qId, sign, text: `同场景对比${sign > 0 ? '偏好' : '排除'}「${label}」` });
      };
      if (ans.choice === 'left') {
        applySide(q.left, 1, q.left.label);
        applySide(q.right, -0.5, q.right.label);
      } else if (ans.choice === 'right') {
        applySide(q.right, 1, q.right.label);
        applySide(q.left, -0.5, q.left.label);
      } else if (ans.choice === 'both') {
        applySide(q.left, 0.7, q.left.label);
        applySide(q.right, 0.7, q.right.label);
      } else if (ans.choice === 'neither') {
        applySide(q.left, -0.7, q.left.label);
        applySide(q.right, -0.7, q.right.label);
      }
    });

    // 3. 来自冲突追问（明确区分要“木质家具/暖氛围”还是“木地板脚感”）
    const cAns = (st.abTest && st.abTest.conflictAnswers) || [];
    if (cAns.includes('wood_furniture')) {
      pref.wood.dark += 10;
      pref.trace.push({ dim: 'conflict', sign: 1, text: '冲突追问确认：偏好暖木家具色泽（保留灰砖）' });
    }
    if (cAns.includes('warm_atmosphere')) {
      pref.warmth.warm += 10;
      pref.light.warm += 8;
      pref.trace.push({ dim: 'conflict', sign: 1, text: '冲突追问确认：偏好整体温暖松弛氛围（靠软装与暖光实现）' });
    }
    if (cAns.includes('wood_floor_feel')) {
      pref.warmth.warm += 6;
      pref.trace.push({ dim: 'conflict', sign: 1, text: '冲突追问记录：偏好木地板脚感（锁定灰砖时改用低绒大毯+暖木家具补偿）' });
    }

    // 4. 来自左滑/右滑快刷训练
    const swipeHistory = (st.swipeDeck && Array.isArray(st.swipeDeck.history)) ? st.swipeDeck.history : [];
    if (swipeHistory.length) {
      const cardMap = buildSwipeCardMap(st);
      let likeCnt = 0, superCnt = 0, styleOkCnt = 0, dislikeCnt = 0;
      swipeHistory.forEach(entry => {
        if (!entry) return;
        const act = entry.action || entry.decision;
        if (!act || act === 'skip') return;
        const isStyleOk = act === 'style_ok';
        const w = act === 'superlike' ? 2 : act === 'like' ? 1 : isStyleOk ? 0.5 : act === 'dislike' ? -1 : 0;
        if (!w) return;
        if (act === 'superlike') superCnt++;
        else if (act === 'like') likeCnt++;
        else if (isStyleOk) styleOkCnt++;
        else if (act === 'dislike') dislikeCnt++;

        const card = cardMap[entry.cardId];
        const framing = getEntryFraming(entry, cardMap);
        const fw = FRAMING_WEIGHTS[framing] || FRAMING_WEIGHTS.wide;
        const styleId = entry.styleId || (card && card.styleId) || null;
        const t = (entry.traits && Object.keys(entry.traits).length ? entry.traits : (card && card.traits)) ||
          (styleId && STYLE_TRAITS[styleId]) || {};
        const isPairCard = String(entry.cardId || '').startsWith('pair_');
        const traitDelta = (act === 'dislike' && !isPairCard) ? (4 * w * 0.35) : (4 * w);

        if (t.warmth === 'warm') pref.warmth.warm += traitDelta * fw.warmth;
        else if (t.warmth === 'neutral') pref.warmth.neutral += traitDelta * fw.warmth;
        else if (t.warmth === 'cool') pref.warmth.cool += traitDelta * fw.warmth;

        if (t.wood === 'dark') pref.wood.dark += traitDelta * fw.wood;
        else if (t.wood === 'light') pref.wood.light += traitDelta * fw.wood;
        else if (t.wood === 'none') pref.wood.none += traitDelta * fw.wood;

        if (!isStyleOk) {
          if (t.sofa === 'fabric_round') pref.sofa.fabric_round += traitDelta * fw.sofa;
          else if (t.sofa === 'leather_straight') pref.sofa.leather_straight += traitDelta * fw.sofa;
          else if (t.sofa === 'minimal_low') pref.sofa.minimal_low += traitDelta * fw.sofa;

          if (t.decor === 'minimal') pref.decor.minimal += traitDelta * fw.decor;
          else if (t.decor === 'moderate') pref.decor.moderate += traitDelta * fw.decor;
          else if (t.decor === 'rich') pref.decor.rich += traitDelta * fw.decor;
        }

        if (t.lightTemp === 'warm') pref.light.warm += traitDelta * fw.lightTemp;
        else if (t.lightTemp === 'neutral') pref.light.neutral += traitDelta * fw.lightTemp;

        if (styleId) {
          if (isStyleOk) pref.likedStyleBoost[styleId] = (pref.likedStyleBoost[styleId] || 0) + 1 * fw.style;
          else if (w > 0) pref.likedStyleBoost[styleId] = (pref.likedStyleBoost[styleId] || 0) + 4 * w * fw.style;
          else pref.dislikedStylePenalty[styleId] = (pref.dislikedStylePenalty[styleId] || 0) + 4 * Math.abs(w) * fw.style;
        }
      });

      const validTotal = likeCnt + superCnt + styleOkCnt + dislikeCnt;
      if (validTotal > 0) {
        pref.trace.push({
          dim: 'swipe',
          sign: 1,
          text: `快刷训练已完成 ${validTotal} 张（喜欢 ${likeCnt} / 超喜欢 ${superCnt}${styleOkCnt ? ` / 方向对·搭配差 ${styleOkCnt}` : ''} / 不喜欢 ${dislikeCnt}）`
        });
      }
    }

    return pref;
  }

  function computeSwipeProfile(targetState) {
    const st = targetState || state;
    const deck = buildSwipeDeckCards(st, { ignoreFraming: true });
    const cardMap = buildSwipeCardMap(st);
    const history = (st && st.swipeDeck && Array.isArray(st.swipeDeck.history)) ? st.swipeDeck.history : [];
    const swipedSet = new Set(history.map(h => h.cardId));

    let liked = 0, superliked = 0, styleOk = 0, disliked = 0, skipped = 0;
    let wideCount = 0, detailCount = 0;
    const scores = {
      warm: 0, neutralCool: 0,
      darkWood: 0, lightNoWood: 0,
      fabricRound: 0, leatherLow: 0,
      decorMin: 0, decorRich: 0,
      lightWarm: 0, lightNeutral: 0
    };
    const tagScores = {};

    history.forEach(entry => {
      if (!entry) return;
      const act = entry.action || entry.decision;
      if (act === 'skip') {
        skipped++;
        return;
      }
      const isStyleOk = act === 'style_ok';
      const w = act === 'superlike' ? 2 : act === 'like' ? 1 : isStyleOk ? 0.5 : act === 'dislike' ? -1 : 0;
      if (!w) return;
      if (act === 'superlike') superliked++;
      else if (act === 'like') liked++;
      else if (isStyleOk) styleOk++;
      else if (act === 'dislike') disliked++;

      const card = cardMap[entry.cardId];
      const framing = getEntryFraming(entry, cardMap);
      const fw = FRAMING_WEIGHTS[framing] || FRAMING_WEIGHTS.wide;
      if (framing === 'detail') detailCount++;
      else wideCount++;

      const styleId = entry.styleId || (card && card.styleId) || null;
      const t = (entry.traits && Object.keys(entry.traits).length ? entry.traits : (card && card.traits)) ||
        (styleId && STYLE_TRAITS[styleId]) || {};
      const isPairCard = String(entry.cardId || '').startsWith('pair_');
      const tw = (act === 'dislike' && !isPairCard) ? (w * 0.35) : w;

      if (t.warmth === 'warm') scores.warm += tw * fw.warmth;
      else if (t.warmth === 'neutral' || t.warmth === 'cool') scores.neutralCool += tw * fw.warmth;

      if (t.wood === 'dark') scores.darkWood += tw * fw.wood;
      else if (t.wood === 'light' || t.wood === 'none') scores.lightNoWood += tw * fw.wood;

      if (!isStyleOk) {
        if (t.sofa === 'fabric_round') scores.fabricRound += tw * fw.sofa;
        else if (t.sofa === 'leather_straight' || t.sofa === 'minimal_low') scores.leatherLow += tw * fw.sofa;

        if (t.decor === 'minimal') scores.decorMin += tw * fw.decor;
        else if (t.decor === 'rich') scores.decorRich += tw * fw.decor;
        else if (t.decor === 'moderate') {
          scores.decorMin += 0.25 * tw * fw.decor;
          scores.decorRich += 0.25 * tw * fw.decor;
        }
      }

      if (t.lightTemp === 'warm') scores.lightWarm += tw * fw.lightTemp;
      else if (t.lightTemp === 'neutral') scores.lightNeutral += tw * fw.lightTemp;

      const tags = (Array.isArray(entry.tags) && entry.tags.length ? entry.tags : (card && card.tags)) || [];
      tags.forEach(tag => {
        if (!tag) return;
        tagScores[tag] = (tagScores[tag] || 0) + w;
      });
    });

    const total = liked + superliked + styleOk + disliked;
    const remaining = deck.filter(c => !swipedSet.has(c.cardId)).length;
    const confidencePct = Math.min(100, Math.round((total / 30) * 100));

    const makeAxis = (key, title, leftLabel, rightLabel, leftVal, rightVal) => {
      if (total === 0 || (leftVal === 0 && rightVal === 0)) {
        return { key, title, leftLabel, rightLabel, pct: 50, verdict: '待快刷采样' };
      }
      const diff = rightVal - leftVal;
      const scale = Math.max(4, Math.abs(leftVal) + Math.abs(rightVal));
      const pct = Math.max(8, Math.min(92, Math.round(50 + (diff / scale) * 42)));
      let verdict = '均衡过渡';
      if (diff <= -1.2) verdict = `偏向「${leftLabel}」`;
      else if (diff >= 1.2) verdict = `偏向「${rightLabel}」`;
      return { key, title, leftLabel, rightLabel, pct, verdict };
    };

    const axes = [
      makeAxis('warmth', '色调冷暖', '暖调', '中性/清冷', scores.warm, scores.neutralCool),
      makeAxis('wood', '木色倾向', '深胡桃木', '浅橡木/少木', scores.darkWood, scores.lightNoWood),
      makeAxis('sofa', '沙发轮廓', '圆润布艺', '利落皮质/低背', scores.fabricRound, scores.leatherLow),
      makeAxis('decor', '陈设密度', '极简留白', '复古丰富', scores.decorMin, scores.decorRich),
      makeAxis('light', '灯光氛围', '2700–3000K 暖柔', '3500K 明亮中性', scores.lightWarm, scores.lightNeutral)
    ];

    const tagEntries = Object.entries(tagScores);
    const topLikedTags = tagEntries
      .filter(([, sc]) => sc > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([tag, score]) => ({ tag, score }));
    const topDislikedTags = tagEntries
      .filter(([, sc]) => sc < 0)
      .sort((a, b) => a[1] - b[1])
      .slice(0, 5)
      .map(([tag, score]) => ({ tag, score }));

    const top3Styles = computeRecommendations(st, { builtinOnly: true }).top5.slice(0, 3);

    return {
      total,
      deckTotal: deck.length,
      wideCount,
      detailCount,
      liked,
      superliked,
      styleOk,
      disliked,
      skipped,
      remaining,
      confidencePct,
      axes,
      topLikedTags,
      topDislikedTags,
      top3Styles
    };
  }

  function computeRecommendations(targetState, opts) {
    const isSelf = !targetState || targetState === state;
    const st = targetState || state;
    if (isSelf) syncCustomStylesToAtlas();

    const lockGrayTile = st.constraints.grayTile.status === 'lock';
    const lockWall = st.constraints.wallStructure.status === 'lock';
    const lockNoCold = st.constraints.noColdGlare.status === 'lock';
    const lockCeiling = st.constraints.ceilingMEP.status === 'lock';
    const conflict = detectWoodFloorConflict(st);
    const pref = extractUserPref(st);

    const builtinOnly = !isSelf || (opts && opts.builtinOnly);
    const candidateIds = builtinOnly
      ? Array.from({ length: BUILTIN_COUNT }, (_, idx) => idx + 1)
      : ids.slice();

    // 计算所有风格（20 个内置 + 用户新建自定义风格）
    const candidates = candidateIds.map(id => {
      const isCustom = id > BUILTIN_COUNT;
      const customObj = isCustom ? st.customStyles.find(c => c.atlasId === id) : null;
      const tr = isCustom
        ? ((customObj && customObj.traits) || { warmth: 'warm', wood: 'dark', sofa: 'fabric_round', decor: 'moderate', lightTemp: 'warm', grayTileFit: 92, effort: '极低', needsWoodFloor: false })
        : STYLE_TRAITS[id];

      let aes = isCustom ? 66 : 52;
      const reasons = [];

      if (tr.warmth === 'warm' && pref.warmth.warm > 0) { aes += Math.min(18, pref.warmth.warm * 0.7); reasons.push('符合偏暖配色与柔和氛围偏好'); }
      if (tr.warmth === 'neutral' && pref.warmth.neutral > 0) { aes += Math.min(16, pref.warmth.neutral * 0.7); reasons.push('符合清爽中性色调偏好'); }
      if (tr.wood === 'dark' && pref.wood.dark > 0) { aes += Math.min(20, pref.wood.dark * 0.8); reasons.push('契合胡桃/暖深木色偏好'); }
      if (tr.wood === 'light' && pref.wood.light > 0) { aes += Math.min(20, pref.wood.light * 0.8); reasons.push('契合浅橡木/原木色偏好'); }
      if (tr.wood === 'dark' && pref.wood.dark < 0) aes -= 10;
      if (tr.wood === 'light' && pref.wood.light < 0) aes -= 10;

      if (tr.sofa === 'fabric_round' && pref.sofa.fabric_round > 0) { aes += Math.min(14, pref.sofa.fabric_round * 0.65); reasons.push('匹配奶油/圆润布艺沙发偏好'); }
      if (tr.sofa === 'leather_straight' && pref.sofa.leather_straight > 0) { aes += Math.min(14, pref.sofa.leather_straight * 0.65); reasons.push('匹配焦糖皮/中古利落轮廓偏好'); }
      if (tr.sofa === 'minimal_low' && pref.sofa.minimal_low > 0) { aes += Math.min(14, pref.sofa.minimal_low * 0.65); reasons.push('匹配意式/低背利落沙发轮廓偏好'); }

      if (tr.decor === 'minimal' && pref.decor.minimal > 0) { aes += Math.min(12, pref.decor.minimal * 0.65); reasons.push('符合克制留白、易打理的陈设密度'); }
      if (tr.decor === 'rich' && pref.decor.rich > 0) { aes += Math.min(12, pref.decor.rich * 0.65); reasons.push('符合复古混搭、有生活气息的陈设密度'); }

      if (tr.lightTemp === 'warm' && pref.light.warm > 0) { aes += Math.min(10, pref.light.warm * 0.55); reasons.push('契合 2700–3200K 暖光观影氛围'); }
      if (tr.lightTemp === 'neutral' && pref.light.neutral > 0) { aes += Math.min(10, pref.light.neutral * 0.55); reasons.push('契合 3500K 中性通透照明'); }

      const netStyleBoost = (pref.likedStyleBoost[id] || 0) - (pref.dislikedStylePenalty[id] || 0);
      if (netStyleBoost > 0) { aes += Math.min(22, netStyleBoost); reasons.push('与已点赞灵感/快刷案例高度重合'); }
      else if (netStyleBoost < 0) { aes -= Math.min(22, Math.abs(netStyleBoost)); }
      if (isCustom) reasons.unshift('你亲手创建的个人定制风格');

      // 现状适配度
      let fit = tr.grayTileFit || 75;
      const replaceItems = [];

      if (lockGrayTile) {
        if (tr.needsWoodFloor) {
          fit -= 18;
          replaceItems.push('不砸砖换木地板：保留浅灰亮面地砖，用暖木家具 + 浅色低绒地毯 + 暖光替代木地板暖感');
        } else {
          replaceItems.push('保留现状浅灰亮面地砖，通过地毯或暖木家具中和亮面冷感');
        }
      }
      if (lockNoCold) {
        if (tr.warmth === 'cool') {
          fit -= 12;
          replaceItems.push('替换冷白光/冷灰照明为 3000–3500K 防眩光暖中性灯具');
        } else {
          replaceItems.push('全屋避开 5000K+ 冷白光，采用 3000–3500K 漫反射主灯 + 2700K 观影背光');
        }
      }
      if (lockWall && (id === 16 || id === 17 || id === 18)) {
        fit -= 15;
        replaceItems.push('跳过砌拱洞/拆墙/厚重石膏造型，保留既有 200mm 剪力墙与 100mm 轻质墙');
      }
      if (lockCeiling && (id === 16 || id === 15)) {
        fit -= 10;
        replaceItems.push('不重做复杂吊顶与水晶主灯，沿用现有顶面点位');
      }

      aes = Math.max(25, Math.min(99, Math.round(aes)));
      fit = Math.max(25, Math.min(99, Math.round(fit)));

      // 综合分：在满足少改动前提下平衡审美与现状
      const effortBonus = tr.effort === '极低' ? 6 : tr.effort === '低' ? 4 : tr.effort === '中' ? 0 : -6;
      const total = Math.round(aes * 0.56 + fit * 0.44 + effortBonus);

      if (!reasons.length) {
        reasons.push(fit >= 85 ? '与天琴海现有浅灰亮面地砖天然契合，改动量低' : '基础风格特征候选，可继续在灵感库或偏好测试中校准');
      }

      return {
        id,
        name: S[id][0],
        isCustom,
        aestheticScore: aes,
        realityFit: fit,
        effort: tr.effort || '低',
        total,
        reasons: reasons.slice(0, 3),
        replaceItems: replaceItems.slice(0, 2),
        needsWoodFloor: !!tr.needsWoodFloor
      };
    });

    const byId = {};
    candidates.forEach(c => { byId[c.id] = c; });
    candidates.sort((a, b) => b.total - a.total);

    // 被约束拦截的做法列表
    const excludedPractices = [];
    if (lockGrayTile) {
      excludedPractices.push('已拦截「砸掉原有浅灰亮面地砖 / 全屋重铺木地板」进入必做项（改为暖木家具 + 浅色低绒地毯 + 暖光补暖）。');
    }
    if (lockNoCold) {
      excludedPractices.push('已拦截「5000K+ 冷白主灯与裸露直射筒灯」（强制客厅 3000–3500K、书房先试 3500K、卧室 2700–3000K）。');
    }
    if (lockWall) {
      excludedPractices.push('已拦截「拆改 200mm 剪力墙 / 重砌拱门或厚重隔墙造型」。');
    }
    if (lockCeiling) {
      excludedPractices.push('已拦截「大面积拆除既有吊顶与全屋重新开槽走水电」。');
    }

    return {
      top5: candidates.slice(0, 5),
      all: candidates,
      byId,
      pref,
      primary: candidates[0],
      secondary: candidates[1],
      excludedPractices,
      conflict,
      traceCount: pref.trace.length,
      recentTrace: pref.trace.slice(-6)
    };
  }

  // ==================== 双人对比数据获取与 CXY × CJJ 折中计算 ====================
  function getUserStateForCompare(userId) {
    if (userId === currentUser) {
      return {
        state,
        source: getPAT() && syncStatus.state === 'synced' ? '当前账号 · 云端已同步' : '当前账号 · 本机',
        hasData: hasMeaningfulData(state)
      };
    }

    // 另一位用户：同时读取同设备本地与云端只读缓存，取 updatedAt 较新且有数据的一份
    const localSt = loadUserStateFromLocal(userId);
    let remoteSt = remotePeerStates[userId] || null;
    if (!remoteSt) {
      try {
        const cached = localStorage.getItem(REMOTE_PEER_PREFIX + userId);
        if (cached) remoteSt = normalizeStateObject(JSON.parse(cached), userId);
      } catch (e) { /* ignore */ }
    }

    const localHas = hasMeaningfulData(localSt);
    const remoteHas = hasMeaningfulData(remoteSt);
    const localTs = localSt && localSt.updatedAt ? Date.parse(localSt.updatedAt) : 0;
    const remoteTs = remoteSt && remoteSt.updatedAt ? Date.parse(remoteSt.updatedAt) : 0;

    if (remoteHas && (!localHas || remoteTs >= localTs)) {
      return { state: remoteSt, source: '云端同步数据', hasData: true };
    }
    if (localHas) {
      return { state: localSt, source: '同设备本地账号数据', hasData: true };
    }
    return { state: defaultState(userId), source: '尚无记录', hasData: false };
  }

  const AB_COMPROMISE_MAP = {
    wood: {
      dim: '木色基调',
      compromise: '大件主体（电视柜/定制柜门或主体布艺）采用浅暖木/奶油色显通透，单椅、茶几或中古边柜用胡桃深木点缀提质感，在浅灰亮面地砖上实现轻重平衡。',
      agreeLeft: '双方一致偏好浅橡木清爽原木系，建议茶几/边柜统一选白蜡木或浅橡木，搭配暖白墙面更显开阔。',
      agreeRight: '双方一致偏好胡桃深木温润中古系，建议用胡桃木茶几与边柜压住浅灰亮面地砖，搭配 3000K 暖光。'
    },
    sofa: {
      dim: '主沙发材质与轮廓',
      compromise: '主沙发选耐看松弛的奶油/燕麦圆润布艺保证日常坐感与柔和度，搭配一把焦糖皮中古单椅（或焦糖皮脚凳与抱枕）满足皮质复古质感。',
      agreeLeft: '双方一致偏好奶油布艺圆润沙发，可直接作为客厅核心大件柔化灰砖利落感。',
      agreeRight: '双方一致偏好焦糖皮直排沙发，可直接提暖浅灰地砖，再配米白织物抱枕与低绒地毯平衡。'
    },
    tvwall: {
      dim: '2.64m 电视墙做法',
      compromise: '西墙保持大面积暖白留白 + 一字型悬空低柜（不压空间），仅在 85″ 电视一侧做 45–60cm 窄幅胡桃木装饰侧板配柔和洗墙灯带，兼顾极简与层次。',
      agreeLeft: '双方一致偏好简洁悬空电视柜，西墙最大留白、改动极低且最省预算。',
      agreeRight: '双方一致偏好悬空柜 + 暖木装饰侧板，可结合右墙理线顺势隐藏线路并加暗藏洗墙灯带。'
    },
    warmth: {
      dim: '浅灰亮面地砖暖化策略',
      compromise: '沙发与茶几核心区铺设薄款可机洗低绒浅米地毯（厚度 ≤8mm、预留扫地机越障与阳台动线不铺毯），同时在侧角配中古单椅与落地灯提暖。',
      agreeLeft: '双方一致倾向铺浅色低绒地毯 + 暖光漫反射，可显著柔化 28F 亮面灰砖反光。',
      agreeRight: '双方一致倾向不铺大毯以利扫地机通行，重点靠胡桃木/焦糖单椅与暖光落地灯提暖。'
    },
    lighting: {
      dim: '灯光色温与观影氛围',
      compromise: '主照明选可调色温防眩光灯具（日常 3500K 通透明亮，晚间观影一键切换 3000K + 2700K 电视背光/落地灯），一套灯具兼顾两人习惯。',
      agreeLeft: '双方一致偏好 3200K 暖中性 + 2700K 观影背光，晚间松弛氛围极佳且完全避开冷白眩光。',
      agreeRight: '双方一致偏好 3500K 偏中性日常照明，通透明亮且不发冷，晚间按需辅以局部暖光落地灯。'
    },
    density: {
      dim: '软装陈设密度',
      compromise: '采用「主视野留白 + 角落混搭」策略：电视墙与动线区保持克制清爽易打理，将挂画、绿植、落地灯与中古摆件集中在沙发侧角与边柜区。',
      agreeLeft: '双方一致偏好极简克制留白（少而精），单幅大画 + 少量绿植最耐看且易打理。',
      agreeRight: '双方一致偏好复古混搭松弛陈设，可大胆叠加挂画、落地灯、绿植与中古摆件营造生活气息。'
    },
    table: {
      dim: '茶几形态与材质',
      compromise: '采用「大小子母组合茶几」：主几选圆润奶白洞石/哑光岩板低圆几保安全通透，副几/沙发边几用胡桃木外撇细腿中古小几呼应木色秩序。',
      agreeLeft: '双方一致偏好圆润奶白洞石/岩板低矮圆几，圆弧防磕碰且与奶油沙发柔和呼应。',
      agreeRight: '双方一致偏好胡桃木外撇细腿中古长几，造型利落、下方留空利于扫地机清扫。'
    },
    curtain: {
      dim: '南向阳台窗帘质感与色系',
      compromise: '采用「双轨双层方案」：内层挂暖白/燕麦棉麻柔光纱保白天采光通透，外层选浅咖/燕麦深一度的哑光垂坠遮光帘，拉上即有傍晚包裹暖感。',
      agreeLeft: '双方一致偏好暖白/燕麦棉麻柔光纱 + 哑光米灰遮光帘，白天清爽透气且与浅灰砖自然衔接。',
      agreeRight: '双方一致偏好浅咖/焦糖哑光厚绒垂坠窗帘，垂感与傍晚暖度更出彩，建议配轻透白纱平衡白天光线。'
    },
    tqh_wood_tone: {
      dim: '天琴海灰砖上的精准木色',
      compromise: '大面积定制柜/电视柜采用中性灰棕橡木（栖月橡木调）确保白天清爽不发红黄，局部茶几或边柜点缀深胡桃木压住亮面灰砖冷感。',
      agreeLeft: '双方一致偏好中性灰棕木（栖月橡木调），白天干净、晚间开暖光不发红发黄，与天琴海浅灰亮面砖高度协调。',
      agreeRight: '双方一致偏好深胡桃木温润深褐中古调，色彩对比沉稳高级，直接压住亮面灰砖冷感。'
    },
    tqh_tvwall_layout: {
      dim: '右侧 2.64m 西墙剪力墙轻改（全悬空利好扫地机）',
      compromise: '西墙剪力墙绝不开槽，主体做离地 ≥20cm 一字悬空电视柜（扫地机畅通）：靠阳台侧用窄幅竖向胡桃木格栅顺势隐藏接线面板并加洗墙灯带，靠餐区侧按需留 35–45cm 极简悬空深木开放展示格 + 暖灯，兼顾理线、收纳与通透留白。',
      agreeLeft: '双方一致偏好电视墙靠餐区侧 45cm 悬空深木开放展示格 + 暖灯，既补收纳与氛围光，又保持底部全悬空方便扫地机通行。',
      agreeRight: '双方一致偏好电视墙靠阳台侧 55cm 竖向胡桃木格栅 + 洗墙灯带，顺势隐藏接线面板并拉高层高视觉。'
    },
    tqh_sofa_style: {
      dim: '左侧 2.35m 东墙高脚沙发与单椅（离地 ≥13cm）',
      compromise: '东墙主沙发严选高细脚（离地 ≥13–15cm）低背浅灰米/燕麦布艺兼顾耐脏、通透与扫地机畅通，阳台侧再配一把高脚焦糖棕中古皮单椅作为视觉暖点。',
      agreeLeft: '双方一致偏好奶白/燕麦高脚极简低背布艺沙发 + 高脚轻盈茶几，底部全通透方便扫地机直进直出。',
      agreeRight: '双方一致偏好浅灰米高脚低背布艺 + 阳台侧高脚焦糖中古皮单椅，兼顾耐脏、中古质感与扫地机全屋通行。'
    },
    tqh_rug_ratio: {
      dim: '保留灰砖的超薄平织地毯比例（扫地机友好）',
      compromise: '仅选厚度 ≤6–8mm、无流苏防卷边的超薄燕麦/米灰平织毯，沙发茶几区适度铺设并四周留出扫地机顺畅通道，兼顾脚感柔化与日常免维护。',
      agreeLeft: '双方一致偏好大面积超薄燕麦平织毯（覆盖约 70% 核心区），最大化柔化亮面灰砖反光与冰凉感，同时薄边不卡扫地机。',
      agreeRight: '双方一致偏好紧凑尺寸超薄米灰平织毯，保留亮面砖通透显大优势，扫地机日常巡航与回洗基站零阻碍。'
    },
    tqh_wall_color: {
      dim: '客厅墙面调色与亮面砖反光控制',
      compromise: '大面墙与顶面刷珍珠暖白低光泽哑光漆保 3.175m 开间通透明亮，仅在沙发背景墙或电视墙局部试刷浅一度的暖灰咖（可可蛋奶调）柔化亮面砖反光。',
      agreeLeft: '双方一致偏好珍珠暖白低光泽哑光漆，白天采光清透、显大百搭，适配多种木色家具。',
      agreeRight: '双方一致偏好浅暖咖/可可蛋奶哑光漆，有效压低亮面砖反光，营造温润包裹的意式静奢感。'
    },
    tqh_ceiling_light: {
      dim: '保留原装弧角灯槽吊顶的夜景灯光方案',
      compromise: '完整保留天琴海 28F 原装弧角回字形灯槽吊顶与空调出风口，优先以 3000K 灯槽 + 悬空柜底灯 + 落地钓鱼灯营造无眩光夜景，顶部按需保留超薄低眩光主灯或改为极简防眩筒灯。',
      agreeLeft: '双方一致偏好取消中心吸顶灯、保留原装弧角灯槽 + 防眩筒灯/柜底灯/钓鱼灯，彻底消除亮面地砖眩光。',
      agreeRight: '双方一致偏好保留原装弧角灯槽与原位极简超薄低眩光主灯（3500K），几乎零电工改位且基础照明均匀。'
    }
  };

  function getEffectiveAbChoiceMap(st) {
    const map = {};
    const sources = {};
    const swipePairStatus = {};
    const rawAnswers = (st && st.abTest && Array.isArray(st.abTest.answers)) ? st.abTest.answers : [];
    rawAnswers.forEach(a => {
      if (a && a.qId && a.choice && a.choice !== 'skip') {
        map[a.qId] = a.choice;
        sources[a.qId] = 'ab';
      }
    });

    const hist = (st && st.swipeDeck && Array.isArray(st.swipeDeck.history)) ? st.swipeDeck.history : [];
    hist.forEach(entry => {
      if (!entry || !entry.action || entry.action === 'skip') return;
      const m = String(entry.cardId || '').match(/^pair_([a-z0-9_]+)_(left|right)$/i);
      if (!m) return;
      const qId = m[1];
      const side = m[2].toLowerCase();
      if (!swipePairStatus[qId]) swipePairStatus[qId] = {};
      swipePairStatus[qId][side] = entry.action;
    });

    const rankOf = act => (act === 'superlike' ? 3 : act === 'like' ? 2 : act === 'style_ok' ? 1 : act === 'dislike' ? -1 : 0);
    AB_QUESTIONS.forEach(q => {
      if (map[q.id]) return;
      const ps = swipePairStatus[q.id];
      if (!ps) return;
      const lRank = rankOf(ps.left);
      const rRank = rankOf(ps.right);
      if (lRank === 0 && rRank === 0) return;
      if (lRank >= 2 && rRank >= 2) {
        map[q.id] = 'both';
        sources[q.id] = 'swipe';
      } else if (lRank === 1 && rRank === 1) {
        map[q.id] = 'both';
        sources[q.id] = 'swipe';
      } else if (lRank === -1 && rRank === -1) {
        map[q.id] = 'neither';
        sources[q.id] = 'swipe';
      } else if (lRank >= 1 && lRank > rRank && (lRank >= 2 || rRank <= 0)) {
        map[q.id] = 'left';
        sources[q.id] = 'swipe';
      } else if (rRank >= 1 && rRank > lRank && (rRank >= 2 || lRank <= 0)) {
        map[q.id] = 'right';
        sources[q.id] = 'swipe';
      }
    });

    return { map, sources, swipePairStatus };
  }

  function computeCoupleComparison() {
    const cxyWrap = getUserStateForCompare('CXY');
    const cjjWrap = getUserStateForCompare('CJJ');
    const cxySt = cxyWrap.state;
    const cjjSt = cjjWrap.state;

    const cxyRec = computeRecommendations(cxySt, { builtinOnly: true });
    const cjjRec = computeRecommendations(cjjSt, { builtinOnly: true });

    // 1. 严格取双方 🔒 必须保留约束的并集底线
    const unionConstraints = {};
    const unionLockedList = [];
    const baseKeys = Object.keys(defaultState().constraints);
    baseKeys.forEach(k => {
      const c1 = cxySt.constraints[k] || defaultState().constraints[k];
      const c2 = cjjSt.constraints[k] || defaultState().constraints[k];
      const isLocked = c1.status === 'lock' || c2.status === 'lock';
      const lockedBy = [];
      if (c1.status === 'lock') lockedBy.push('CXY');
      if (c2.status === 'lock') lockedBy.push('CJJ');
      unionConstraints[k] = {
        ...c1,
        status: isLocked ? 'lock' : (c1.status === 'adjust' && c2.status === 'adjust' ? 'adjust' : 'unsure'),
        lockedBy
      };
      if (isLocked) {
        unionLockedList.push({ key: k, label: c1.label, lockedBy });
      }
    });

    const lockGrayTile = unionConstraints.grayTile.status === 'lock';
    const lockNoCold = unionConstraints.noColdGlare.status === 'lock';
    const lockWall = unionConstraints.wallStructure.status === 'lock';
    const lockCeiling = unionConstraints.ceilingMEP.status === 'lock';

    // 2. 分析写实单变量对比 + 快刷同场景成对卡的共识与分歧
    const consensus = [];
    const conflicts = [];

    const cxyEff = getEffectiveAbChoiceMap(cxySt);
    const cjjEff = getEffectiveAbChoiceMap(cjjSt);
    const cxyAbMap = cxyEff.map;
    const cjjAbMap = cjjEff.map;

    AB_QUESTIONS.forEach(q => {
      const a1 = cxyAbMap[q.id];
      const a2 = cjjAbMap[q.id];
      const meta = AB_COMPROMISE_MAP[q.id];
      if (!a1 || !a2 || a1 === 'skip' || a2 === 'skip' || !meta) return;

      const labelOf = ch => ch === 'left' ? q.left.label : ch === 'right' ? q.right.label : ch === 'both' ? '两者都喜欢/可接受' : '两者都不喜欢';

      if (a1 === a2) {
        if (a1 === 'left') {
          consensus.push({ qId: q.id, dim: meta.dim, choice: q.left.label, tip: meta.agreeLeft });
        } else if (a1 === 'right') {
          consensus.push({ qId: q.id, dim: meta.dim, choice: q.right.label, tip: meta.agreeRight });
        } else if (a1 === 'both') {
          consensus.push({ qId: q.id, dim: meta.dim, choice: `均接受「${q.left.label}」与「${q.right.label}」`, tip: meta.compromise });
        } else if (a1 === 'neither') {
          consensus.push({ qId: q.id, dim: meta.dim, choice: '双方均排除当前两个选项', tip: '建议在「我的灵感」补充双方共同认可的替代参考图，或直接由设计师给出第 3 种折中样本。' });
        }
      } else if ((a1 === 'left' && a2 === 'right') || (a1 === 'right' && a2 === 'left')) {
        conflicts.push({
          qId: q.id,
          dim: meta.dim,
          cxyChoice: labelOf(a1),
          cjjChoice: labelOf(a2),
          compromise: meta.compromise
        });
      } else if (a1 === 'both' || a2 === 'both') {
        const picked = a1 === 'both' ? a2 : a1;
        if (picked === 'left' || picked === 'right') {
          consensus.push({
            qId: q.id,
            dim: meta.dim,
            choice: `可优先采纳「${picked === 'left' ? q.left.label : q.right.label}」（另一方两者皆可）`,
            tip: picked === 'left' ? meta.agreeLeft : meta.agreeRight
          });
        }
      }
    });

    // 额外检查偏好积累中的共同倾向（仅作未覆盖维度补充）
    const p1 = cxyRec.pref;
    const p2 = cjjRec.pref;
    const hasWoodCovered = consensus.some(c => c.qId === 'wood' || c.qId === 'tqh_wood_tone') || conflicts.some(c => c.qId === 'wood' || c.qId === 'tqh_wood_tone');
    const hasSofaCovered = consensus.some(c => c.qId === 'sofa' || c.qId === 'tqh_sofa_style') || conflicts.some(c => c.qId === 'sofa' || c.qId === 'tqh_sofa_style');
    if (p1.warmth.warm > 0 && p2.warmth.warm > 0 && !consensus.some(c => /暖|灯/.test(c.dim + c.choice))) {
      consensus.push({ dim: '整体色温与暖感', choice: '双方在偏好记录（灵感/快刷）中均倾向暖色调', tip: '全屋以暖白墙面 + 暖木家具 + 3000–3500K 暖光统一基调。' });
    }
    if (!hasWoodCovered) {
      if (p1.wood.dark > 0 && p2.wood.dark > 0) {
        consensus.push({ dim: '木色倾向补充', choice: '双方偏好记录中均含胡桃/暖深木色倾向', tip: AB_COMPROMISE_MAP.wood.agreeRight });
      } else if (p1.wood.light > 0 && p2.wood.light > 0) {
        consensus.push({ dim: '木色倾向补充', choice: '双方偏好记录中均含浅橡木/原木色倾向', tip: AB_COMPROMISE_MAP.wood.agreeLeft });
      }
    }
    if (!hasSofaCovered && p1.sofa.fabric_round > 0 && p2.sofa.fabric_round > 0) {
      consensus.push({ dim: '沙发倾向补充', choice: '双方偏好记录中均倾向奶油/圆润布艺沙发', tip: AB_COMPROMISE_MAP.sofa.agreeLeft });
    }

    // 3. 双人综合推荐风格 Top-4 评分表（基于 20 种公共风格 + 双方并集约束）
    const rows = [];
    for (let id = 1; id <= BUILTIN_COUNT; id++) {
      const r1 = cxyRec.byId[id];
      const r2 = cjjRec.byId[id];
      const tr = STYLE_TRAITS[id];
      let unionFit = tr.grayTileFit || 75;
      if (lockGrayTile && tr.needsWoodFloor) unionFit -= 18;
      if (lockNoCold && tr.warmth === 'cool') unionFit -= 12;
      if (lockWall && (id === 16 || id === 17 || id === 18)) unionFit -= 15;
      if (lockCeiling && (id === 16 || id === 15)) unionFit -= 10;
      unionFit = Math.max(25, Math.min(99, Math.round(unionFit)));

      const avgAes = (r1.aestheticScore + r2.aestheticScore) / 2;
      const gapPenalty = Math.abs(r1.aestheticScore - r2.aestheticScore) * 0.16;
      const effortBonus = tr.effort === '极低' ? 5 : tr.effort === '低' ? 3 : tr.effort === '中' ? 0 : -5;
      const coupleScore = Math.max(25, Math.min(99, Math.round(avgAes * 0.56 + unionFit * 0.44 - gapPenalty + effortBonus)));

      rows.push({
        id,
        name: S[id][0],
        cxyScore: r1.aestheticScore,
        cjjScore: r2.aestheticScore,
        coupleScore,
        realityFit: unionFit,
        effort: tr.effort || '低',
        needsWoodFloor: !!tr.needsWoodFloor
      });
    }
    rows.sort((a, b) => b.coupleScore - a.coupleScore);

    return {
      cxy: { wrap: cxyWrap, rec: cxyRec, state: cxySt },
      cjj: { wrap: cjjWrap, rec: cjjRec, state: cjjSt },
      unionConstraints,
      unionLockedList,
      lockGrayTile,
      lockNoCold,
      consensus,
      conflicts,
      top4: rows.slice(0, 4)
    };
  }

  // ==================== 链接归一化与平台限制识别 ====================
  function normalizeUrl(raw) {
    try {
      const u = new URL(raw.trim());
      ['xsec_token', 'xsec_source', 'utm_source', 'utm_medium', 'utm_campaign', 'spm', 'share_from_user_hidden'].forEach(p => u.searchParams.delete(p));
      return (u.origin + u.pathname.replace(/\/+$/, '') + (u.search ? u.search : '')).toLowerCase();
    } catch (e) {
      return raw.trim().toLowerCase();
    }
  }

  function detectLinkRestriction(rawUrl) {
    const u = rawUrl.toLowerCase();
    if (/xiaohongshu\.com|xhslink\.com/.test(u)) return { status: 'login_blocked', platform: '小红书' };
    if (/douyin\.com|iesdouyin\.com/.test(u)) return { status: 'login_blocked', platform: '抖音' };
    if (/mp\.weixin\.qq\.com/.test(u)) return { status: 'static_cors', platform: '微信公众号' };
    if (/pinterest\.|instagram\.|zhihu\./.test(u)) return { status: 'login_blocked', platform: '受限平台' };
    return { status: 'static_cors', platform: '外部网页' };
  }

  // ==================== 图片压缩导入 & 补图 ====================
  function processImageFile(file, callback) {
    const reader = new FileReader();
    reader.onload = function (ev) {
      const img = new Image();
      img.onload = function () {
        const maxSide = 720;
        const longest = Math.max(img.width, img.height);
        const scale = longest > maxSide ? maxSide / longest : 1;
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.width * scale));
        c.height = Math.max(1, Math.round(img.height * scale));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        const dataUrl = c.toDataURL('image/jpeg', 0.72);
        const px = analyzeCanvasPixels(c);
        callback({ dataUrl, px, fileName: file.name });
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  function addUploadedFiles(fileList) {
    if (!requireLoginForEdit('上传图片')) return;
    const files = Array.from(fileList || []).filter(f => f.type.startsWith('image/'));
    if (!files.length) { toast('请选择图片文件（JPG / PNG / WebP）'); return; }
    let added = 0, dupes = 0, done = 0;

    files.forEach(file => {
      processImageFile(file, ({ dataUrl, px, fileName }) => {
        done++;
        const isDup = state.inspirations.some(x =>
          (x.fingerprint && x.fingerprint === px.fingerprint) ||
          (x.fileName && x.fileName === fileName && x.sourceType === uploadSourceType)
        );
        if (isDup) {
          dupes++;
        } else {
          const item = {
            id: uid('insp'),
            createdAt: new Date().toISOString(),
            title: fileName.replace(/\.[^.]+$/, ''),
            sourceType: uploadSourceType,
            originKind: 'upload',
            url: '',
            normalizedUrl: '',
            fetchStatus: 'ok',
            imageDataUrl: dataUrl,
            fingerprint: px.fingerprint,
            fileName,
            palette: px.palette,
            warmth: px.warmth,
            isFloorplan: uploadSourceType === '平面图纸',
            elements: {},
            matchedStyles: [],
            mixTags: [],
            notes: px.looksLikeFloorplan && uploadSourceType !== '平面图纸'
              ? '提示：该图呈高对比黑白线条特征，若是户型平面图请将来源类型切换为「平面图纸」。'
              : ''
          };
          buildElementsAndMatches(item, px);
          state.inspirations.unshift(item);
          expandedIds.add(`${currentUser}:${item.id}`);
          added++;
        }
        if (done === files.length) {
          saveState();
          render();
          toast(`已导入 ${added} 张${dupes ? `，自动跳过 ${dupes} 张重复图` : ''}`);
        }
      });
    });
  }

  function deriveLinkTitle(url, platform) {
    const raw = String(url || '').trim();
    const xhsMatch = raw.match(/\/(?:explore|discovery\/item)\/([0-9a-zA-Z]{16,32})/i);
    if (xhsMatch) return `${platform}笔记 · ${xhsMatch[1].slice(0, 10)}…`;
    try {
      const u = new URL(raw);
      const seg = u.pathname.replace(/\/+$/, '').split('/').filter(Boolean).pop() || u.hostname;
      return `${platform}案例 · ${seg.slice(0, 18)}`;
    } catch (e) {
      return `${platform}案例 · ${raw.replace(/[?#].*$/, '').slice(-14)}`;
    }
  }

  function addLinksFromText(rawText) {
    if (!requireLoginForEdit('添加链接')) return;
    const lines = String(rawText || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    if (!lines.length) { toast('请先粘贴 1 条或多条链接（每行一条）'); return; }
    let added = 0, dupes = 0;

    lines.forEach(line => {
      const urlMatch = line.match(/https?:\/\/[^\s]+/i);
      const url = urlMatch ? urlMatch[0] : (/^[\w.-]+\.[a-z]{2,}/i.test(line) ? 'https://' + line : '');
      if (!url) return;
      const norm = normalizeUrl(url);
      if (state.inspirations.some(x => x.normalizedUrl === norm)) {
        dupes++;
        return;
      }
      const rest = detectLinkRestriction(url);
      const item = {
        id: uid('insp'),
        createdAt: new Date().toISOString(),
        title: deriveLinkTitle(url, rest.platform),
        sourceType: linkSourceType,
        originKind: 'link',
        url,
        normalizedUrl: norm,
        fetchStatus: rest.status,
        imageDataUrl: '',
        fingerprint: '',
        fileName: '',
        palette: [],
        warmth: 'unknown',
        isFloorplan: linkSourceType === '平面图纸',
        elements: {},
        matchedStyles: [],
        mixTags: [],
        notes: ''
      };
      buildElementsAndMatches(item, null);
      state.inspirations.unshift(item);
      expandedIds.add(`${currentUser}:${item.id}`);
      added++;
    });

    saveState();
    render();
    toast(added ? `已收录 ${added} 条链接${dupes ? `，去重跳过 ${dupes} 条` : ''}（请按提示补传截图）` : (dupes ? `全部 ${dupes} 条链接均已存在，已自动去重` : '未识别到有效 http(s) 链接'));
  }

  function attachScreenshotToItem(itemId, file) {
    if (!requireLoginForEdit('补传截图')) return;
    const item = state.inspirations.find(x => x.id === itemId);
    if (!item || !file) return;
    processImageFile(file, ({ dataUrl, px, fileName }) => {
      item.imageDataUrl = dataUrl;
      item.fingerprint = px.fingerprint;
      item.fileName = fileName;
      item.fetchStatus = 'ok';
      buildElementsAndMatches(item, px);
      expandedIds.add(`${currentUser}:${item.id}`);
      saveState();
      render();
      toast(`已为「${item.title}」补传截图并完成本地解析`);
    });
  }

  // ==================== Canvas 合成公开测试素材 ====================
  function makeSampleWarmRoomCanvas() {
    const c = document.createElement('canvas');
    c.width = 560; c.height = 360;
    const ctx = c.getContext('2d');
    // 暖白墙
    ctx.fillStyle = '#f3eadc'; ctx.fillRect(0, 0, 560, 230);
    // 暖木地板（测试样本故意使用暖木地板以触发灰砖对比与冲突追问）
    ctx.fillStyle = '#b47a4c'; ctx.fillRect(0, 230, 560, 130);
    ctx.strokeStyle = '#925e36'; ctx.lineWidth = 1.5;
    for (let y = 248; y < 360; y += 22) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(560, y); ctx.stroke();
    }
    // 胡桃木中古高脚边柜
    ctx.fillStyle = '#6c422a'; ctx.fillRect(350, 155, 165, 65);
    ctx.fillStyle = '#4e2e1c';
    ctx.fillRect(365, 220, 8, 28); ctx.fillRect(495, 220, 8, 28);
    // 挂画
    ctx.fillStyle = '#5c3924'; ctx.fillRect(110, 48, 120, 82);
    ctx.fillStyle = '#e7dac4'; ctx.fillRect(118, 56, 104, 66);
    ctx.fillStyle = '#737655'; ctx.beginPath(); ctx.arc(170, 89, 24, 0, Math.PI * 2); ctx.fill();
    // 奶油圆润沙发
    ctx.fillStyle = '#efe5d3';
    roundRect(ctx, 50, 152, 265, 86, 22); ctx.fill();
    ctx.fillStyle = '#e3d5be';
    roundRect(ctx, 64, 188, 238, 48, 14); ctx.fill();
    // 橄榄绿与焦糖抱枕
    ctx.fillStyle = '#6d7252'; roundRect(ctx, 82, 168, 42, 34, 8); ctx.fill();
    ctx.fillStyle = '#b56a38'; roundRect(ctx, 242, 168, 42, 34, 8); ctx.fill();
    // 暖光落地灯光晕 (3000K)
    const grd = ctx.createRadialGradient(465, 110, 10, 465, 110, 110);
    grd.addColorStop(0, 'rgba(255, 214, 140, 0.72)');
    grd.addColorStop(1, 'rgba(255, 214, 140, 0)');
    ctx.fillStyle = grd; ctx.fillRect(350, 0, 210, 220);
    ctx.fillStyle = '#d9b578'; ctx.beginPath(); ctx.arc(465, 108, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#44362a'; ctx.fillRect(463, 124, 4, 118);
    // 胡桃木圆几
    ctx.fillStyle = '#784a2f'; ctx.beginPath(); ctx.ellipse(185, 272, 68, 22, 0, 0, Math.PI * 2); ctx.fill();
    return c;
  }

  function makeSampleFloorplanCanvas() {
    const c = document.createElement('canvas');
    c.width = 560; c.height = 360;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 560, 360);
    ctx.strokeStyle = '#1d1d1d'; ctx.lineWidth = 4;
    // 外墙框
    ctx.strokeRect(50, 40, 460, 280);
    // 内墙分割
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(260, 40); ctx.lineTo(260, 210);
    ctx.moveTo(260, 255); ctx.lineTo(260, 320);
    ctx.moveTo(50, 195); ctx.lineTo(190, 195);
    ctx.moveTo(260, 180); ctx.lineTo(510, 180);
    ctx.stroke();
    // 门扇弧线
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(260, 210, 42, 0, Math.PI / 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(190, 195, 36, 0, Math.PI / 2); ctx.stroke();
    // 尺寸与标注
    ctx.fillStyle = '#222222'; ctx.font = '14px sans-serif';
    ctx.fillText('客厅 3.8m × 4.6m (南向采光)', 75, 115);
    ctx.fillText('卧室 A', 340, 110);
    ctx.fillText('卧室 B / 书房', 330, 255);
    ctx.fillText('封闭阳台', 95, 270);
    ctx.font = '11px monospace';
    ctx.fillText('N ↑  仅建筑平面尺寸示意（无色彩材质信息）', 150, 344);
    return c;
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function loadPublicSamples() {
    if (!requireLoginForEdit('载入测试素材')) return;
    let added = 0;

    // 样本 1：暖木地板中古风客厅参考图
    const norm1 = 'sample://warm-mcm-living-room';
    if (!state.inspirations.some(x => x.normalizedUrl === norm1)) {
      const c1 = makeSampleWarmRoomCanvas();
      const px1 = analyzeCanvasPixels(c1);
      const item1 = {
        id: uid('insp'),
        createdAt: new Date().toISOString(),
        title: '暖木地板中古风客厅参考（公开测试样本）',
        sourceType: '灵感参考',
        originKind: 'sample',
        url: '',
        normalizedUrl: norm1,
        fetchStatus: 'ok',
        imageDataUrl: c1.toDataURL('image/jpeg', 0.72),
        fingerprint: px1.fingerprint,
        fileName: 'sample-warm-mcm.jpg',
        palette: px1.palette,
        warmth: px1.warmth,
        isFloorplan: false,
        elements: {},
        matchedStyles: [],
        mixTags: ['中古风', '奶油风'],
        notes: '公开合成测试图：含胡桃木家具、暖木地板、奶油沙发与 3000K 暖光特征。'
      };
      buildElementsAndMatches(item1, px1);
      state.inspirations.unshift(item1);
      expandedIds.add(`${currentUser}:${item1.id}`);
      added++;
    }

    // 样本 2：纯黑白建筑平面图（验证只判布局不猜风格）
    const norm2 = 'sample://pure-bw-floorplan';
    if (!state.inspirations.some(x => x.normalizedUrl === norm2)) {
      const c2 = makeSampleFloorplanCanvas();
      const px2 = analyzeCanvasPixels(c2);
      const item2 = {
        id: uid('insp'),
        createdAt: new Date().toISOString(),
        title: '黑白建筑平面图（公开测试样本）',
        sourceType: '平面图纸',
        originKind: 'sample',
        url: '',
        normalizedUrl: norm2,
        fetchStatus: 'ok',
        imageDataUrl: c2.toDataURL('image/png'),
        fingerprint: px2.fingerprint,
        fileName: 'sample-floorplan.png',
        palette: [],
        warmth: 'unknown',
        isFloorplan: true,
        elements: {},
        matchedStyles: [],
        mixTags: [],
        notes: '公开合成测试图：验证纯平面图只提取布局条件，绝不凭空归入装修风格或纳入偏好打分。'
      };
      buildElementsAndMatches(item2, px2);
      state.inspirations.unshift(item2);
      expandedIds.add(`${currentUser}:${item2.id}`);
      added++;
    }

    // 样本 3：模拟小红书登录受限链接（验证失败提示与补图入口）
    const xhsUrl = 'https://www.xiaohongshu.com/explore/sample-tqh-mcm-demo';
    const norm3 = normalizeUrl(xhsUrl);
    if (!state.inspirations.some(x => x.normalizedUrl === norm3)) {
      const item3 = {
        id: uid('insp'),
        createdAt: new Date().toISOString(),
        title: '小红书中古客厅案例链接（公开测试样本）',
        sourceType: '灵感参考',
        originKind: 'link',
        url: xhsUrl,
        normalizedUrl: norm3,
        fetchStatus: 'login_blocked',
        imageDataUrl: '',
        fingerprint: '',
        fileName: '',
        palette: [],
        warmth: 'unknown',
        isFloorplan: false,
        elements: {},
        matchedStyles: [],
        mixTags: [],
        notes: '用于验证小红书/静态页跨域受限提示与就地「补传截图」功能。'
      };
      buildElementsAndMatches(item3, null);
      state.inspirations.unshift(item3);
      expandedIds.add(`${currentUser}:${item3.id}`);
      added++;
    }

    saveState();
    render();
    toast(added ? `已载入 ${added} 条公开测试素材` : '3 条公开测试素材已在灵感库中（自动去重）');
  }

  // ==================== 单变量同场景 Canvas 绘图 ====================
  function drawABScene(canvas, qId, side) {
    if (!canvas) return;
    const w = 480, h = 300;
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d');

    const isLeft = side === 'left';
    const isWarmLight = qId === 'lighting' ? isLeft : true;
    const wallColor = qId === 'lighting' && !isLeft ? '#f5f4f0' : '#f4eee2';

    // 1. 墙面
    ctx.fillStyle = wallColor;
    ctx.fillRect(0, 0, w, 195);

    // 2. 左侧窗与薄纱帘（固定采光条件）
    ctx.fillStyle = qId === 'lighting' && !isLeft ? '#eef4f8' : '#faf3e4';
    ctx.fillRect(14, 24, 62, 165);
    ctx.strokeStyle = '#c8c3b8'; ctx.lineWidth = 2;
    ctx.strokeRect(14, 24, 62, 165);

    // 3. 固定浅灰亮面地砖（天琴海 28F 现状核心不变量！）
    ctx.fillStyle = '#d3d5d2';
    ctx.fillRect(0, 195, w, 105);
    ctx.strokeStyle = '#bfc2be'; ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 68) {
      ctx.beginPath(); ctx.moveTo(x, 195); ctx.lineTo(x - 24, 300); ctx.stroke();
    }
    for (let y = 225; y < 300; y += 34) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
    // 亮面微弱反光带
    const sheen = ctx.createLinearGradient(0, 195, w, 290);
    sheen.addColorStop(0, 'rgba(255,255,255,0.28)');
    sheen.addColorStop(0.5, 'rgba(255,255,255,0.04)');
    sheen.addColorStop(1, 'rgba(255,255,255,0.18)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 195, w, 105);

    // 4. 根据单变量绘制变化项
    const woodFill = (qId === 'wood' && isLeft) ? '#d5b084' : '#6c432b';
    const woodDark = (qId === 'wood' && isLeft) ? '#b88f5e' : '#4a2c1b';

    if (qId === 'tvwall') {
      // 电视墙视角：固定灰砖 + 85寸电视
      if (!isLeft) {
        // 暖木装饰侧板 + 暗藏灯带
        ctx.fillStyle = '#73482e';
        ctx.fillRect(328, 34, 96, 160);
        const glow = ctx.createLinearGradient(320, 34, 336, 34);
        glow.addColorStop(0, 'rgba(255,205,130,0)');
        glow.addColorStop(1, 'rgba(255,205,130,0.65)');
        ctx.fillStyle = glow; ctx.fillRect(316, 34, 14, 160);
      }
      // 85" 电视屏幕
      ctx.fillStyle = '#252725';
      ctx.fillRect(145, 52, 195, 108);
      ctx.fillStyle = '#363b38';
      ctx.fillRect(150, 57, 185, 98);
      // 悬空电视柜
      ctx.fillStyle = isLeft ? '#e7e2d7' : '#6f462d';
      ctx.fillRect(110, 170, 275, 22);
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      ctx.fillRect(116, 192, 263, 6);
    } else {
      // 客厅沙发+茶几标准视角
      // 浅色低绒地毯（warmth 题右侧故意不铺地毯）
      const showRug = !(qId === 'warmth' && !isLeft);
      if (showRug) {
        ctx.fillStyle = '#ebe3d5';
        roundRect(ctx, 92, 214, 296, 70, 10); ctx.fill();
        ctx.strokeStyle = '#d9cfbe'; ctx.stroke();
      }

      // 装饰画（density 题区分密度）
      if (qId === 'density' && !isLeft) {
        // 复古混搭多画框 + 绿植
        ctx.fillStyle = '#5c3924'; ctx.fillRect(130, 42, 74, 58);
        ctx.fillStyle = '#e8dcc7'; ctx.fillRect(135, 47, 64, 48);
        ctx.fillStyle = '#8b5734'; ctx.fillRect(216, 36, 90, 68);
        ctx.fillStyle = '#ebe1d0'; ctx.fillRect(222, 42, 78, 56);
        ctx.fillStyle = '#6c7350'; ctx.beginPath(); ctx.arc(261, 70, 18, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#4f6248'; ctx.beginPath(); ctx.arc(412, 142, 26, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#b47d58'; ctx.fillRect(402, 168, 20, 32);
      } else {
        // 克制单幅大画
        ctx.fillStyle = woodDark; ctx.fillRect(172, 42, 136, 72);
        ctx.fillStyle = '#ebe3d4'; ctx.fillRect(178, 48, 124, 60);
        ctx.fillStyle = '#b58d67'; ctx.beginPath(); ctx.arc(240, 78, 18, 0, Math.PI * 2); ctx.fill();
      }

      // 主沙发（sofa 题区分奶油圆润 vs 焦糖皮直排）
      const isLeather = qId === 'sofa' && !isLeft;
      if (isLeather) {
        ctx.fillStyle = '#a86035';
        roundRect(ctx, 112, 136, 232, 72, 8); ctx.fill();
        ctx.fillStyle = '#8f4d27';
        ctx.fillRect(122, 174, 212, 32);
        ctx.fillStyle = '#3c2a1e';
        ctx.fillRect(124, 208, 6, 12); ctx.fillRect(326, 208, 6, 12);
      } else {
        ctx.fillStyle = '#efe7d8';
        roundRect(ctx, 108, 134, 240, 76, 22); ctx.fill();
        ctx.fillStyle = '#e3d7c2';
        roundRect(ctx, 122, 170, 212, 38, 14); ctx.fill();
      }

      // 右侧中古单椅（warmth 题右侧突出展示）
      if (qId === 'warmth' && !isLeft) {
        ctx.fillStyle = '#9c572e';
        roundRect(ctx, 368, 162, 62, 54, 10); ctx.fill();
        ctx.fillStyle = '#53321e';
        ctx.fillRect(374, 216, 5, 18); ctx.fillRect(418, 216, 5, 18);
      }

      // 木茶几（wood 题重点对比浅橡木 vs 胡桃深木）
      ctx.fillStyle = woodFill;
      roundRect(ctx, 170, 226, 120, 34, 8); ctx.fill();
      ctx.fillStyle = woodDark;
      ctx.fillRect(182, 260, 6, 14); ctx.fillRect(272, 260, 6, 14);
    }

    // 5. 灯光氛围叠加
    if (qId === 'lighting') {
      const grd = ctx.createRadialGradient(240, 120, 20, 240, 140, 220);
      if (isLeft) {
        grd.addColorStop(0, 'rgba(255, 198, 115, 0.30)');
        grd.addColorStop(1, 'rgba(255, 182, 95, 0.04)');
      } else {
        grd.addColorStop(0, 'rgba(255, 250, 238, 0.25)');
        grd.addColorStop(1, 'rgba(220, 230, 240, 0.03)');
      }
      ctx.fillStyle = grd;
      ctx.fillRect(0, 0, w, h);
    } else if (isWarmLight) {
      const grd = ctx.createRadialGradient(395, 100, 8, 395, 100, 95);
      grd.addColorStop(0, 'rgba(255, 212, 138, 0.45)');
      grd.addColorStop(1, 'rgba(255, 212, 138, 0)');
      ctx.fillStyle = grd; ctx.fillRect(280, 0, 200, 200);
    }

    // 角标：标注不变量
    ctx.fillStyle = 'rgba(41, 44, 37, 0.72)';
    roundRect(ctx, 12, 266, 154, 22, 11); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.font = '11px sans-serif';
    ctx.fillText('固定基线：浅灰亮面地砖', 22, 281);
  }

  // 自定义风格封面 Canvas 渲染
  function drawCustomStyleCanvas(canvas, styleId) {
    const cs = state.customStyles.find(c => c.atlasId === styleId);
    canvas.width = 373; canvas.height = 204;
    const ctx = canvas.getContext('2d');
    if (cs && cs.coverDataUrl) {
      const im = new Image();
      im.onload = () => {
        ctx.drawImage(im, 0, 0, canvas.width, canvas.height);
      };
      im.src = cs.coverDataUrl;
      return;
    }
    const pal = (cs && cs.paletteHex && cs.paletteHex.length ? cs.paletteHex : ['e6e1d9', 'bd773e', '69402c']).map(h => '#' + h.replace(/^#/, ''));
    ctx.fillStyle = pal[0] || '#f0ebe1';
    ctx.fillRect(0, 0, 373, 132);
    ctx.fillStyle = '#d3d5d2'; // 浅灰地砖基线
    ctx.fillRect(0, 132, 373, 72);
    ctx.fillStyle = pal[1] || '#bd773e';
    roundRect(ctx, 56, 86, 170, 56, 14); ctx.fill();
    ctx.fillStyle = pal[2] || '#69402c';
    roundRect(ctx, 244, 98, 86, 44, 8); ctx.fill();
    ctx.fillStyle = 'rgba(41,44,37,0.72)';
    roundRect(ctx, 14, 166, 120, 24, 12); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '12px sans-serif';
    ctx.fillText('个人定制风格', 32, 182);
  }

  // ==================== 视图渲染：模块 1 & 2 我的灵感 ====================
  function renderPrivacyBanner() {
    if (isGuest()) return renderReadonlyBanner();
    const syncInfo = getSyncBadgeInfo();
    const curKey = currentUser ? userStorageKey(currentUser) : LEGACY_STORAGE_KEY;
    const syncClickAction = syncStatus.state === 'error'
      ? `RoomAdvisor.syncNow()`
      : `RoomAdvisor.openAccountModal()`;
    return `
      <div class="adv-banner">
        <div class="adv-banner-top">
          <div class="adv-banner-title">
            <span class="pill pill-green">${esc(USERS[currentUser].displayName)} · 隔离存储</span>
            <button class="pill ${syncInfo.pillCls}" style="cursor:pointer" onclick="${syncClickAction}">${esc(syncInfo.fullText)}</button>
            <span>数据独立存于 <code>${esc(curKey)}</code>，绝不写入公开图鉴仓库。</span>
          </div>
          <div class="adv-banner-actions">
            <button class="btn-xs" onclick="RoomAdvisor.openAccountModal()">账号与云同步</button>
            <button class="btn-xs" onclick="RoomAdvisor.exportBackup()">导出私有备份 JSON</button>
            <button class="btn-xs" onclick="document.getElementById('adv-import-json').click()">导入备份</button>
            <input id="adv-import-json" type="file" accept="application/json" hidden onchange="RoomAdvisor.importBackup(this.files[0])">
            <button class="btn-xs btn-danger" onclick="RoomAdvisor.clearAllData()">清空当前账号数据</button>
          </div>
        </div>
        <details>
          <summary>查看本地解析与私有云同步说明（本地像素采样 + 人工/助手拆解 + 私有云同步）</summary>
          <p>1. <code>CXY</code> 与 <code>CJJ</code> 两套账号数据在浏览器本地完全隔离存储；若你在「账号与云同步」填入私有仓库 Fine-grained PAT，数据将自动双向同步至私有仓库 <code>${GH_CONFIG.owner}/${GH_CONFIG.repo}</code> 的 <code>users/${currentUser || 'CXY'}.json</code>。</p>
          <p>2. 前端代码不包含任何 Token/PAT，密钥仅保存在你当前浏览器的 <code>localStorage</code>（<code>${GH_PAT_KEY}</code>），支持随时一键清除；上传图片自动压缩至最大边 ≤720px、JPEG 0.72 质量以控制体积。</p>
          <p>3. 图片主色采样与初步拆解在浏览器本地完成，并可随时结合人工确认或助手拆解记录进行修正，不向任何第三方公开接口外传数据。</p>
        </details>
      </div>`;
  }

  function renderInspireView() {
    const { selfId, peerId } = getScopeMeta();
    const cxyWrap = getUserStateForCompare('CXY');
    const cjjWrap = getUserStateForCompare('CJJ');

    const cxyEntries = (cxyWrap.state.inspirations || []).map(item => ({
      item,
      owner: 'CXY',
      editable: Boolean(currentUser && currentUser === 'CXY')
    }));
    const cjjEntries = (cjjWrap.state.inspirations || []).map(item => ({
      item,
      owner: 'CJJ',
      editable: Boolean(currentUser && currentUser === 'CJJ')
    }));
    const bothEntries = cxyEntries.concat(cjjEntries).sort((a, b) => {
      const ta = a.item.createdAt ? Date.parse(a.item.createdAt) : 0;
      const tb = b.item.createdAt ? Date.parse(b.item.createdAt) : 0;
      return tb - ta;
    });
    const selfEntries = selfId === 'CXY' ? cxyEntries : cjjEntries;
    const peerEntries = peerId === 'CXY' ? cxyEntries : cjjEntries;

    const scopedEntries = inspireScope === 'both'
      ? bothEntries
      : inspireScope === 'mine'
        ? selfEntries
        : peerEntries;
    const filtered = scopedEntries.filter(entry => inspFilter === '全部' || entry.item.sourceType === inspFilter);
    const canWriteHere = !isGuest() && inspireScope !== 'peer';

    const scopeTabsHtml = renderScopeTabs(inspireScope, 'setInspireScope', [
      { key: 'both', label: `👥 两人合并 (${bothEntries.length})` },
      { key: 'mine', label: `${isGuest() ? `👤 仅看 ${selfId}` : `👤 我的灵感（${selfId}）`} (${selfEntries.length})` },
      { key: 'peer', label: `👀 对方灵感（${peerId}） (${peerEntries.length})` }
    ]);

    return `
      <section class="adv-section">
        <div class="adv-head">
          <div class="eyebrow">INSPIRATION &amp; BREAKDOWN &nbsp; / &nbsp; MODULE 01–02</div>
          <div class="row">
            <h1>我的灵感库</h1>
            ${canWriteHere ? `
              <div class="adv-inline">
                <button class="btn-sm btn-primary" onclick="RoomAdvisor.loadSamples()">一键载入公开测试素材</button>
                <button class="btn-sm" onclick="RoomAdvisor.openCustomStyleModal()">＋ 新建个人风格</button>
              </div>` : ''}
          </div>
          <p>批量收集效果图、平面图纸与小红书/网页链接，拆解 6 维设计元素并逐项评价（喜欢 / 不喜欢 / 忽略），支持合并查看 CXY 与 CJJ 双方灵感。</p>
          <div class="insp-rule-note" style="margin:10px 0 12px;padding:10px 14px;border-radius:10px;background:rgba(196,112,75,.08);border:1px solid rgba(196,112,75,.25);font-size:13px;color:var(--adv-ink);line-height:1.55">📌 规则说明：导入小红书链接或图片仅作素材归档，不会默认视为您喜欢；仅在您主动点选 6 维「👍 喜欢 / 👎 不喜欢」后才计入偏好打分。</div>
          ${scopeTabsHtml}
        </div>

        ${renderPrivacyBanner()}

        ${canWriteHere ? `
          <div class="adv-grid-2">
            <div class="adv-box">
              <h3>批量上传本地图片 / 平面图纸</h3>
              <p class="adv-box-sub">支持多选或拖拽，自动 Canvas 压缩并按像素指纹 + 文件名去重。</p>
              <div class="adv-inline" style="margin-bottom:10px">
                <span style="font-size:13px;color:var(--adv-muted)">来源类型：</span>
                <select class="adv-select" onchange="RoomAdvisor.setUploadSourceType(this.value)">
                  ${SOURCE_TYPES.map(t => `<option value="${t}" ${t === uploadSourceType ? 'selected' : ''}>${t}</option>`).join('')}
                </select>
              </div>
              <div class="insp-dropzone" id="insp-dropzone"
                onclick="document.getElementById('insp-file-input').click()"
                ondragover="event.preventDefault();this.classList.add('dragover')"
                ondragleave="this.classList.remove('dragover')"
                ondrop="event.preventDefault();this.classList.remove('dragover');RoomAdvisor.handleFiles(event.dataTransfer.files)">
                <strong>点击选择或拖拽图片到此处</strong>
                <p>选择「平面图纸」时，系统将严格仅提取布局条件，绝不凭空猜测装修风格</p>
                <input id="insp-file-input" type="file" accept="image/*" multiple hidden onchange="RoomAdvisor.handleFiles(this.files);this.value=''">
              </div>
            </div>

            <div class="adv-box">
              <h3>批量添加链接（小红书 / 网页案例）</h3>
              <p class="adv-box-sub">每行粘贴 1 条链接，自动 URL 归一化去重并保留原链接追溯；受限页面提供就地补传截图。</p>
              <div class="adv-inline" style="margin-bottom:10px">
                <span style="font-size:13px;color:var(--adv-muted)">来源类型：</span>
                <select class="adv-select" onchange="RoomAdvisor.setLinkSourceType(this.value)">
                  ${SOURCE_TYPES.map(t => `<option value="${t}" ${t === linkSourceType ? 'selected' : ''}>${t}</option>`).join('')}
                </select>
              </div>
              <textarea id="insp-link-input" class="adv-textarea" placeholder="粘贴小红书或网页链接，每行一条&#10;例如：https://www.xiaohongshu.com/explore/..."></textarea>
              <div class="adv-inline" style="margin-top:10px;justify-content:space-between">
                <span style="font-size:12px;color:var(--adv-muted)">支持多行批量导入与自动去重</span>
                <button class="btn-sm btn-primary" onclick="RoomAdvisor.handleLinks()">批量收录链接</button>
              </div>
            </div>
          </div>` : ''}

        <div class="insp-toolbar">
          <div class="filters" style="padding:0">
            ${['全部'].concat(SOURCE_TYPES).map(t => {
              const cnt = t === '全部' ? scopedEntries.length : scopedEntries.filter(e => e.item.sourceType === t).length;
              return `<button class="${inspFilter === t ? 'on' : ''}" onclick="RoomAdvisor.setInspFilter('${t}')">${t} (${cnt})</button>`;
            }).join('')}
          </div>
          <div class="adv-inline">
            <span style="font-size:13px;color:var(--adv-muted)">当前视图共 ${scopedEntries.length} 条灵感</span>
            ${scopedEntries.length ? `<button class="btn-xs" onclick="go('quiz')">下一步：偏好测试 →</button>` : ''}
          </div>
        </div>

        ${filtered.length ? `<div class="insp-list">${filtered.map(renderInspCard).join('')}</div>` : `
          <div class="adv-box" style="text-align:center;padding:34px 20px">
            <h3>${inspireScope === 'peer' ? `暂无 ${peerId} 的灵感素材` : '暂无灵感素材'}</h3>
            <p style="margin:8px 0 16px">${canWriteHere
              ? '你可以上传本地效果图/平面图、粘贴小红书链接，或先点击下方按钮一键体验 3 条公开测试素材。'
              : (isGuest() ? '当前设备暂未缓存该视图的灵感记录，登录 CXY / CJJ 并配置云同步后可拉取全部灵感。' : `待 ${peerId} 上传灵感并同步后，可在此只读查看对方的拆解与评价。`)}</p>
            ${canWriteHere ? `<button class="solid" onclick="RoomAdvisor.loadSamples()">一键载入公开测试素材</button>` : ''}
          </div>`}
      </section>`;
  }

  function renderInspCard(entry) {
    const item = entry.item;
    const owner = entry.owner;
    const editable = !!entry.editable;
    const expandKey = `${owner}:${item.id}`;
    const isExp = expandedIds.has(expandKey);
    const isBlockedLink = (item.fetchStatus === 'login_blocked' || item.fetchStatus === 'static_cors') && !item.imageDataUrl;
    const isFP = item.sourceType === '平面图纸';
    const likeCount = Object.values(item.elements || {}).filter(e => e && e.vote === 'like').length;
    const dislikeCount = Object.values(item.elements || {}).filter(e => e && e.vote === 'dislike').length;

    return `
      <article class="insp-card">
        <div class="insp-card-main">
          <div class="insp-thumb">
            ${item.imageDataUrl
              ? `<img src="${item.imageDataUrl}" alt="${esc(item.title)}">`
              : `<div class="insp-thumb-empty">暂无预览截图<br>${editable ? '请补传案例截图以解析' : '尚未补传案例截图'}</div>`}
          </div>
          <div>
            <div class="insp-meta-top">
              <div>
                <h3>${esc(item.title)}</h3>
                <div class="insp-tags">
                  <span class="pill ${owner === 'CJJ' ? 'pill-terra' : 'pill-green'}">${esc(owner)} 收集</span>
                  ${!editable ? `<span class="pill pill-muted">只读</span>` : ''}
                  ${editable ? `
                    <select class="adv-select" style="padding:2px 8px;font-size:12px" onchange="RoomAdvisor.changeItemSourceType('${esc(item.id)}', this.value)">
                      ${SOURCE_TYPES.map(t => `<option value="${t}" ${t === item.sourceType ? 'selected' : ''}>${t}</option>`).join('')}
                    </select>` : `<span class="pill">${esc(item.sourceType)}</span>`}
                  ${isFP ? `<span class="pill pill-warn">仅平面图 · 不猜风格</span>` : ''}
                  ${likeCount ? `<span class="pill pill-green">👍 ${likeCount} 项喜欢</span>` : ''}
                  ${dislikeCount ? `<span class="pill pill-danger">👎 ${dislikeCount} 项不喜欢</span>` : ''}
                  ${(item.mixTags || []).map(tag => `<span class="pill pill-terra">混搭：${esc(tag)}</span>`).join('')}
                </div>
              </div>
              <div class="adv-inline">
                <button class="btn-xs" onclick="RoomAdvisor.toggleExpand('${esc(expandKey)}')">${isExp ? '收起拆解 ▲' : '展开拆解与评价 ▼'}</button>
                ${editable ? `<button class="btn-xs btn-danger" onclick="RoomAdvisor.deleteInspiration('${esc(item.id)}')">删除</button>` : ''}
              </div>
            </div>

            ${item.url ? `<div style="font-size:12px;margin:4px 0"><span style="color:var(--adv-muted)">来源追溯：</span><a href="${esc(item.url)}" target="_blank" rel="noopener noreferrer">${esc(item.url)} ↗</a></div>` : ''}

            ${isBlockedLink ? `
              <div class="insp-alert">
                <span>检测到平台登录限制或静态页无法直接抓取${editable ? '，请直接补传该案例截图以继续解析。' : '，尚未补传案例截图。'}</span>
                ${editable ? `
                  <label class="btn-xs btn-accent" style="cursor:pointer">
                    补传截图
                    <input type="file" accept="image/*" hidden onchange="RoomAdvisor.attachScreenshot('${esc(item.id)}', this.files[0]);this.value=''">
                  </label>` : ''}
              </div>` : ''}

            ${item.notes ? `<p style="font-size:13px;margin:6px 0">${esc(item.notes)}</p>` : ''}

            ${!isFP && item.palette && item.palette.length ? `
              <div class="insp-palette-row">
                <span style="color:var(--adv-muted)">采样主色：</span>
                ${item.palette.map(hex => `<span class="swatch"><i style="background:${hex}"></i>${hex}</span>`).join('')}
                <span class="pill">${item.warmth === 'warm' ? '偏暖调' : item.warmth === 'cool' ? '偏冷调' : '中性调'}</span>
              </div>` : ''}

            ${isFP ? `<div class="insp-alert"><span>纯平面图防误判保护已生效：仅记录布局条件，色彩/木色/材质/家具/灯光均标为「未知（仅平面图，不凭空认定装修风格）」，且不纳入装修风格归类与审美打分。</span></div>` : ''}
          </div>
        </div>

        ${isExp ? renderInspDetail(item, owner, editable) : ''}
      </article>`;
  }

  function renderReadonlyVotePill(vote, owner) {
    if (vote === 'like') return `<div class="vote-readonly"><span class="pill pill-green">👍 ${esc(owner)} 喜欢</span></div>`;
    if (vote === 'dislike') return `<div class="vote-readonly"><span class="pill pill-danger">👎 ${esc(owner)} 不喜欢</span></div>`;
    if (vote === 'ignore') return `<div class="vote-readonly"><span class="pill pill-muted">➖ ${esc(owner)} 忽略</span></div>`;
    return `<div class="vote-readonly"><span class="pill pill-muted">未评价</span></div>`;
  }

  function renderInspDetail(item, owner, editable) {
    const isFP = item.sourceType === '平面图纸';
    const elems = item.elements || {};
    const keys = ['color', 'wood', 'material', 'furniture', 'lighting', 'space'];
    const matched = Array.isArray(item.matchedStyles) ? item.matchedStyles : [];

    return `
      <div class="insp-detail">
        <div class="row" style="flex-wrap:wrap;gap:8px;margin-bottom:8px">
          <div>
            <strong>6 维设计元素拆解与逐项评价</strong>
            <span style="font-size:12px;color:var(--adv-muted);margin-left:8px">${editable ? '点击文本可人工修正，对单个元素独立打分（绝不把整张图粗暴算成偏好）' : `当前为 ${esc(owner)} 的只读拆解与评价视图`}</span>
          </div>
          ${editable && !isFP ? `
            <div class="adv-inline">
              <button class="btn-xs btn-primary" onclick="RoomAdvisor.openCustomStyleModal('${esc(item.id)}')">基于此案例新建个人风格</button>
            </div>` : ''}
        </div>

        <div class="elem-grid">
          ${keys.map(k => {
            const el = elems[k] || { label: k, value: '待补充', basis: '人工确认', vote: null };
            const isUnknownFP = isFP && k !== 'space';
            return `
              <div class="elem-card">
                <div class="elem-card-head">
                  <strong>${esc(el.label)}</strong>
                  <span class="pill ${el.basis === '平面图未知' ? 'pill-warn' : el.basis === 'AI 视觉解析' ? 'pill-green' : 'pill-muted'}">${esc(el.basis || '人工确认')}</span>
                </div>
                <div class="elem-val">
                  ${isUnknownFP
                    ? `<span style="color:var(--adv-warn-ink)">${esc(el.value)}</span>`
                    : (editable
                      ? `<input class="elem-val-input" value="${esc(el.value)}" onchange="RoomAdvisor.editElement('${esc(item.id)}','${k}',this.value)" title="点击可手动修正该元素描述">`
                      : `<span>${esc(el.value)}</span>`)}
                </div>
                ${isUnknownFP
                  ? `<div style="font-size:12px;color:var(--adv-muted)">平面图不参与审美风格打分</div>`
                  : (editable
                    ? `<div class="vote-bar">
                        <button class="vote-btn ${el.vote === 'like' ? 'on-like' : ''}" onclick="RoomAdvisor.voteElement('${esc(item.id)}','${k}','like')">👍 喜欢</button>
                        <button class="vote-btn ${el.vote === 'dislike' ? 'on-dislike' : ''}" onclick="RoomAdvisor.voteElement('${esc(item.id)}','${k}','dislike')">👎 不喜欢</button>
                        <button class="vote-btn ${el.vote === 'ignore' ? 'on-ignore' : ''}" onclick="RoomAdvisor.voteElement('${esc(item.id)}','${k}','ignore')">➖ 忽略</button>
                      </div>`
                    : renderReadonlyVotePill(el.vote, owner))}
              </div>`;
          }).join('')}
        </div>

        ${isFP ? '' : `
          <div class="match-box">
            <div class="row" style="margin-bottom:8px;flex-wrap:wrap;gap:8px">
              <strong>最接近的已有风格（Top-3）与现状差异</strong>
              <div class="adv-inline">
                <span style="font-size:12px;color:var(--adv-muted)">混搭多标签：</span>
                ${editable
                  ? matched.map(m => {
                      const nm = (S[m.id] && S[m.id][0]) || m.name || '未知风格';
                      const on = (item.mixTags || []).includes(nm);
                      return `<button class="btn-xs ${on ? 'btn-accent' : ''}" onclick="RoomAdvisor.toggleMixTag('${esc(item.id)}','${esc(nm)}')">${on ? '✓ ' : '+ '}${esc(nm)}</button>`;
                    }).join('')
                  : ((item.mixTags && item.mixTags.length)
                    ? item.mixTags.map(tag => `<span class="pill pill-terra">${esc(tag)}</span>`).join('')
                    : `<span class="pill pill-muted">未标记</span>`)}
              </div>
            </div>
            ${matched.length ? matched.map(m => {
              const styleRow = S[m.id];
              const styleName = (styleRow && styleRow[0]) || m.name || '未知风格';
              const overlaps = Array.isArray(m.overlaps) && m.overlaps.length ? m.overlaps : [];
              const diffs = Array.isArray(m.diffs) && m.diffs.length ? m.diffs : (m.diff ? [m.diff] : []);
              return `
                <div class="match-row">
                  <div>
                    <strong>${esc(styleName)}</strong> <span class="pill pill-terra">相似度 ${esc(m.score)}%</span>
                    ${overlaps.length ? `<div style="color:#4a483f;margin-top:3px">重合：${esc(overlaps.join('；'))}</div>` : ''}
                    ${diffs.length ? `<div style="color:var(--adv-warn-ink);margin-top:2px">差异：${esc(diffs.join('；'))}</div>` : ''}
                  </div>
                  ${styleRow ? `
                    <div class="adv-inline" style="flex-shrink:0">
                      <button class="btn-xs" onclick="detail(${m.id})">看详情</button>
                      <button class="btn-xs" onclick="compare(${m.id}, ${m.id === 1 ? 5 : 1})">去对比</button>
                    </div>` : ''}
                </div>`;
            }).join('') : '<p style="font-size:13px">补传截图后将自动匹配原有 20 种风格并列出差异点。</p>'}
          </div>`}
      </div>`;
  }

  // ==================== 逐步收敛仪表盘 (Convergence Meter 0% → 100%) ====================
  function getValidSwipeCount(st) {
    const hist = (st && st.swipeDeck && Array.isArray(st.swipeDeck.history)) ? st.swipeDeck.history : [];
    return hist.filter(h => h && (h.action || h.decision) && (h.action || h.decision) !== 'skip').length;
  }

  function computeConvergence() {
    const totalAB = AB_QUESTIONS.length;
    const cxyWrap = getUserStateForCompare('CXY');
    const cjjWrap = getUserStateForCompare('CJJ');

    if (isGuest()) {
      const primarySt = cxyWrap.hasData ? cxyWrap.state : cjjWrap.state;
      const cEntries = Object.entries(primarySt.constraints || {});
      const coreKeys = ['grayTile', 'wallStructure', 'noColdGlare'];
      const coreDecided = coreKeys.filter(k => primarySt.constraints[k] && primarySt.constraints[k].status !== 'unsure').length;
      const allDecided = cEntries.filter(([, c]) => c && c.status !== 'unsure').length;
      const dim1 = Math.min(20, Math.round((coreDecided / 3) * 12 + (allDecided / Math.max(1, cEntries.length)) * 8));

      const allInsps = (cxyWrap.state.inspirations || []).concat(cjjWrap.state.inspirations || []);
      const validInsps = allInsps.filter(x => x.sourceType !== '平面图纸' && x.imageDataUrl);
      const votedInsps = validInsps.filter(x => Object.values(x.elements || {}).some(e => e && (e.vote === 'like' || e.vote === 'dislike')));
      const inspBase = Math.min(3, validInsps.length) * 4;
      const inspVote = Math.min(3, votedInsps.length) * 4.34;
      const dim2 = Math.min(25, Math.round(inspBase + inspVote));

      const cxyAB = Math.min(totalAB, ((cxyWrap.state.abTest && cxyWrap.state.abTest.answers) || []).length);
      const cjjAB = Math.min(totalAB, ((cjjWrap.state.abTest && cjjWrap.state.abTest.answers) || []).length);
      const maxAB = Math.max(cxyAB, cjjAB);
      const minAB = Math.min(cxyAB, cjjAB);
      const cxySwipe = getValidSwipeCount(cxyWrap.state);
      const cjjSwipe = getValidSwipeCount(cjjWrap.state);
      const maxSwipe = Math.max(cxySwipe, cjjSwipe);
      const minSwipe = Math.min(cxySwipe, cjjSwipe);
      const cf1 = detectWoodFloorConflict(cxyWrap.state);
      const cf2 = detectWoodFloorConflict(cjjWrap.state);
      const unresolvedCf = (cf1 && !cf1.resolved) || (cf2 && !cf2.resolved);
      const anyCf = !!(cf1 || cf2);
      const abPart = Math.round((maxAB / totalAB) * 30);
      const swipeBridge = Math.round(((totalAB - maxAB) / totalAB) * Math.min(22, Math.round((maxSwipe / 40) * 22)));
      const conflictPart = anyCf ? (unresolvedCf ? 0 : 5) : (maxAB >= 4 ? 5 : Math.round((maxAB / 4) * 5));
      const dim3 = Math.min(35, abPart + swipeBridge + conflictPart);

      let dim4 = 0;
      if (cxyWrap.hasData && cjjWrap.hasData) {
        dim4 = minAB >= totalAB ? 20 : (minAB >= 4 || minSwipe >= 30) ? 15 : 10;
      }

      const allBlocked = allInsps.filter(x => (x.fetchStatus === 'login_blocked' || x.fetchStatus === 'static_cors') && !x.imageDataUrl).length;
      const allUnvoted = validInsps.filter(x => !Object.values(x.elements || {}).some(e => e && (e.vote === 'like' || e.vote === 'dislike'))).length;

      const total = Math.max(0, Math.min(100, dim1 + dim2 + dim3 + dim4));
      const nextActions = [
        {
          text: '当前为访客只读浏览模式，登录 CXY 或 CJJ 后可继续上传灵感、参与 8 组写实测试并同步云端',
          action: `RoomAdvisor.openLoginModal()`,
          btn: '登录 CXY / CJJ'
        }
      ];
      if (allBlocked > 0) {
        nextActions.push({
          text: `有 ${allBlocked} 条受限灵感链接尚未补传截图，登录后补传即可完成 6 维拆解`,
          action: `go('inspire')`,
          btn: '去查看灵感'
        });
      } else if (allUnvoted > 0) {
        nextActions.push({
          text: `有 ${allUnvoted} 张已解析实景图尚未对 6 维元素评价（喜欢/不喜欢），评价后可进一步精准收窄风格`,
          action: `go('inspire')`,
          btn: '去查看灵感'
        });
      }
      if (total >= 80) {
        nextActions.push({
          text: '双方收敛度较高，可直接预览或复制《人工设计师移交简报》',
          action: `RoomAdvisor.openDesignerBriefModal('balanced')`,
          btn: '查看移交简报'
        });
      }

      const soloReady = (cxyWrap.hasData !== cjjWrap.hasData) && (maxAB >= 8 || maxSwipe >= 30);

      return {
        total,
        soloReady,
        dims: [
          { title: '① 现状底线锁定', score: dim1, max: 20, sub: `核心 3 项已确认 ${coreDecided}/3` },
          { title: '② 有效灵感与元素评价', score: dim2, max: 25, sub: `双方已评价实景图 ${votedInsps.length}/3 张` },
          { title: '③ 写实对比与快刷校准', score: dim3, max: 35, sub: `CXY ${cxyAB}/${totalAB} (刷${cxySwipe}) · CJJ ${cjjAB}/${totalAB}${cjjSwipe ? ` (刷${cjjSwipe})` : ''}` },
          { title: '④ CXY × CJJ 双人共识核对', score: dim4, max: 20, sub: cxyWrap.hasData && cjjWrap.hasData ? `双方均有记录` : (cxyWrap.hasData ? '待 CJJ 加入（单人侧可先出方案）' : '待 CXY / CJJ 加入') }
        ],
        nextActions: nextActions.slice(0, 3)
      };
    }

    // ① 现状底线锁定（20%）
    const cEntries = Object.entries(state.constraints || {});
    const coreKeys = ['grayTile', 'wallStructure', 'noColdGlare'];
    const coreDecided = coreKeys.filter(k => state.constraints[k] && state.constraints[k].status !== 'unsure').length;
    const allDecided = cEntries.filter(([, c]) => c && c.status !== 'unsure').length;
    const dim1 = Math.min(20, Math.round((coreDecided / 3) * 12 + (allDecided / Math.max(1, cEntries.length)) * 8));

    // ② 有效灵感参考与元素拆解（25%，≥3 条非平面图且有元素评价达满）
    const validInsps = (state.inspirations || []).filter(x => x.sourceType !== '平面图纸' && x.imageDataUrl);
    const votedInsps = validInsps.filter(x => Object.values(x.elements || {}).some(e => e && (e.vote === 'like' || e.vote === 'dislike')));
    const inspBase = Math.min(3, validInsps.length) * 4; // 最多 12
    const inspVote = Math.min(3, votedInsps.length) * 4.34; // 最多 13
    const dim2 = Math.min(25, Math.round(inspBase + inspVote));

    // ③ 8 组写实单变量测试、快刷校准与冲突消解（35%）
    const abDone = Math.min(totalAB, ((state.abTest && state.abTest.answers) || []).length);
    const validSwipes = getValidSwipeCount(state);
    const conflict = detectWoodFloorConflict(state);
    const abPart = Math.round((abDone / totalAB) * 30);
    const swipeBridge = Math.round(((totalAB - abDone) / totalAB) * Math.min(22, Math.round((validSwipes / 40) * 22)));
    const conflictPart = conflict ? (conflict.resolved ? 5 : 0) : (abDone >= 4 ? 5 : Math.round((abDone / 4) * 5));
    const dim3 = Math.min(35, abPart + swipeBridge + conflictPart);

    // ④ CXY × CJJ 双人共识核对（20%）
    const peerId = otherUserId(currentUser || 'CXY');
    const peerWrap = getUserStateForCompare(peerId);
    const peerAB = ((peerWrap.state && peerWrap.state.abTest && peerWrap.state.abTest.answers) || []).length;
    const peerSwipes = getValidSwipeCount(peerWrap.state);
    const selfHas = hasMeaningfulData(state);
    let dim4 = 0;
    if (peerWrap.hasData && selfHas) {
      dim4 = peerAB >= totalAB ? 20 : (peerAB >= 4 || peerSwipes >= 30) ? 15 : 10;
    } else if (peerWrap.hasData) {
      dim4 = 8;
    }

    const total = Math.max(0, Math.min(100, dim1 + dim2 + dim3 + dim4));

    // 生成下一轮最值得收敛的 1–3 个具体动作
    const blockedCount = (state.inspirations || []).filter(x => (x.fetchStatus === 'login_blocked' || x.fetchStatus === 'static_cors') && !x.imageDataUrl).length;
    const unvotedCount = validInsps.length - votedInsps.length;
    const redlineUnlocked = !state.constraints.wallStructure || state.constraints.wallStructure.status !== 'lock' || !state.constraints.noColdGlare || state.constraints.noColdGlare.status !== 'lock';
    const nextActions = [];
    if (abDone < totalAB) {
      nextActions.push({
        text: validSwipes > 0
          ? `已完成 ${validSwipes} 张快刷校准，还差 ${totalAB - abDone} 组天琴海同场景单变量对比（锁定木色/西墙/高脚沙发/地毯/墙漆/弧角吊顶细节）`
          : `还差 ${totalAB - abDone} 组写实单变量对比测试（完成全部 ${totalAB} 组可精准锁定软硬装细节）`,
        action: `RoomAdvisor.setQuizScope('mine');go('quiz')`,
        btn: '去完成对比'
      });
    }
    if (conflict && !conflict.resolved) {
      nextActions.push({
        text: '已检测到「保留灰砖 × 暖木偏好」冲突，请勾选真实喜欢原因以消解方案矛盾',
        action: `RoomAdvisor.setQuizScope('mine');go('quiz')`,
        btn: '去确认冲突'
      });
    }
    if (blockedCount > 0) {
      nextActions.push({
        text: `有 ${blockedCount} 条受限小红书/网页链接待补传截图，补图后即可自动完成 6 维拆解`,
        action: `go('inspire')`,
        btn: '去补传截图'
      });
    }
    if (unvotedCount > 0) {
      nextActions.push({
        text: `有 ${unvotedCount} 张已解析实景图尚未对 6 维元素投票（👍喜欢/👎不喜欢），评价后推荐更精准`,
        action: `go('inspire')`,
        btn: '去评价元素'
      });
    } else if (votedInsps.length < 3) {
      const lack = 3 - votedInsps.length;
      nextActions.push({
        text: `建议再补充或逐项评价 ${lack} 张客厅实景参考图（当前已完成元素评价 ${votedInsps.length}/3）`,
        action: `go('inspire')`,
        btn: '去灵感库评价'
      });
    }
    if (redlineUnlocked) {
      nextActions.push({
        text: '建议将「200mm 剪力墙」与「拒绝冷白光与直射眩光」设为 🔒 必须保留，与项目硬性底线对齐',
        action: `RoomAdvisor.setQuizScope('mine');go('quiz')`,
        btn: '核对约束底线'
      });
    }
    if (!peerWrap.hasData || (peerAB < totalAB && peerSwipes < 30)) {
      nextActions.push({
        text: !peerWrap.hasData
          ? `${peerId} 尚未加入（不阻塞您当前单独出方案）；后续 ${peerId} 完成后将自动解锁双人折中`
          : `${peerId} 已完成 ${peerAB}/${totalAB} 组对比（快刷 ${peerSwipes} 张），完成后双人共识核对即可达满`,
        action: `RoomAdvisor.openAccountModal()`,
        btn: `切换 ${peerId} / 同步`
      });
    }
    if (!nextActions.length) {
      nextActions.push({
        text: '当前收敛度已达 100%，可直接生成《人工设计师移交简报》进入深化出图与现场复尺阶段！',
        action: `RoomAdvisor.openDesignerBriefModal('balanced')`,
        btn: '生成移交简报'
      });
    }

    const soloReady = !peerWrap.hasData && (abDone >= 8 || validSwipes >= 30);

    return {
      total,
      soloReady,
      dims: [
        { title: '① 现状底线锁定', score: dim1, max: 20, sub: `核心 3 项已确认 ${coreDecided}/3` },
        { title: '② 有效灵感与元素评价', score: dim2, max: 25, sub: `已评价实景图 ${votedInsps.length}/3 张` },
        { title: '③ 写实对比与快刷校准', score: dim3, max: 35, sub: `写实对比 ${abDone}/${totalAB}${validSwipes ? ` · 快刷 ${validSwipes} 张` : ''}${conflict ? (conflict.resolved ? ' · 冲突已解' : ' · 冲突待解') : ''}` },
        { title: '④ CXY × CJJ 双人共识核对', score: dim4, max: 20, sub: peerWrap.hasData ? `${peerId} 对比 ${peerAB}/${totalAB} · 快刷 ${peerSwipes} 张` : `待 ${peerId} 加入（不阻塞单人出方案）` }
      ],
      nextActions: nextActions.slice(0, 3)
    };
  }

  function renderConvergenceMeter() {
    const cv = computeConvergence();
    const stageText = cv.total >= 85 ? '高收敛 · 可移交深化' : cv.total >= 55 ? '中度收敛 · 方向已明' : '初步探索 · 建议继续收窄';
    return `
      <div class="conv-card" id="adv-convergence-meter">
        <div class="conv-head">
          <div>
            <span class="pill ${cv.total >= 80 ? 'pill-green' : 'pill-terra'}">风格收敛仪表盘 · ${stageText}</span>
            <strong style="margin-left:8px;font-size:15px">多轮传图与写实问答逐步收窄进度</strong>
          </div>
          <div class="adv-inline">
            <span class="conv-score-big" id="adv-conv-pct">${cv.total}%</span>
            <span style="font-size:12px;color:var(--adv-muted)">/ 100%</span>
          </div>
        </div>
        <div class="conv-track"><i style="width:${cv.total}%"></i></div>
        <div class="conv-dims">
          ${cv.dims.map(d => `
            <div class="conv-dim">
              <div class="conv-dim-top">
                <strong>${esc(d.title)}</strong>
                <span class="pill ${d.score >= d.max ? 'pill-green' : 'pill-muted'}">${d.score}/${d.max}%</span>
              </div>
              <div class="conv-dim-sub">${esc(d.sub)}</div>
            </div>`).join('')}
        </div>
        <div class="conv-next">
          <div class="conv-next-title">下一轮最值得收敛的动作：</div>
          <div class="conv-actions">
            ${cv.soloReady ? `
              <button class="conv-action-chip" style="border-color:rgba(63,115,82,.45);background:rgba(63,115,82,.08)" onclick="RoomAdvisor.openDesignerBriefModal('balanced')">
                <span>• ✅ 当前单人侧已就绪，可直接导出《人工设计师移交简报》（不等待另一位）</span>
                <strong style="color:#2f6844">导出移交简报 →</strong>
              </button>` : ''}
            ${cv.nextActions.map(a => `
              <button class="conv-action-chip" onclick="${a.action}">
                <span>• ${esc(a.text)}</span>
                <strong style="color:var(--adv-terra)">${esc(a.btn)} →</strong>
              </button>`).join('')}
          </div>
        </div>
      </div>`;
  }

  // ==================== 写实 A/B 大图对比弹窗 ====================
  function openABZoomModal(qIndex, layout) {
    const idx = typeof qIndex === 'number' ? qIndex : Math.min(state.abTest.step, AB_QUESTIONS.length - 1);
    const q = AB_QUESTIONS[idx];
    if (!q) return;
    const isStack = layout === 'stack';
    dlg.classList.add('adv-dialog-wide');
    modal(`大图对比 · ${q.title}`, `
      <div class="adv-modal-body">
        <div class="row" style="flex-wrap:wrap;gap:8px;margin-bottom:8px">
          <span style="font-size:13px;color:var(--adv-muted)">${esc(q.fixedDesc)}</span>
          <div class="adv-inline">
            <button class="btn-xs ${!isStack ? 'btn-primary' : ''}" onclick="RoomAdvisor.openABZoomModal(${idx},'side')">左右并排对比</button>
            <button class="btn-xs ${isStack ? 'btn-primary' : ''}" onclick="RoomAdvisor.openABZoomModal(${idx},'stack')">上下全宽放大</button>
          </div>
        </div>
        <div class="ab-zoom-grid ${isStack ? 'stack' : ''}">
          <div class="ab-zoom-card">
            <img src="${q.left.img}" alt="${esc(q.left.label)}">
            <div class="ab-zoom-cap">
              <strong>A（左）· ${esc(q.left.label)}</strong>
              <p>${esc(q.left.desc)}</p>
            </div>
          </div>
          <div class="ab-zoom-card">
            <img src="${q.right.img}" alt="${esc(q.right.label)}">
            <div class="ab-zoom-cap">
              <strong>B（右）· ${esc(q.right.label)}</strong>
              <p>${esc(q.right.desc)}</p>
            </div>
          </div>
        </div>
        ${!isGuest() && quizScope === 'mine' && idx === state.abTest.step ? `
          <div class="ab-actions" style="margin-top:16px">
            <button class="ab-pick" onclick="dlg.close();RoomAdvisor.answerAB('left')">← 选左（A）</button>
            <button class="ab-pick" onclick="dlg.close();RoomAdvisor.answerAB('right')">选右（B）→</button>
            <button onclick="dlg.close();RoomAdvisor.answerAB('both')">都喜欢</button>
            <button onclick="dlg.close();RoomAdvisor.answerAB('neither')">都不喜欢</button>
          </div>` : ''}
      </div>`);
  }

  // ==================== 视图渲染：模块 3 偏好测试 ====================
  const CONFLICT_OPT_LABELS = {
    wood_furniture: '① 胡桃木 / 暖木家具的色泽与质感',
    warm_atmosphere: '② 整体温暖松弛的氛围感',
    wood_floor_feel: '③ 木地板本身的脚感与铺装效果'
  };

  function constraintStatusPill(status) {
    if (status === 'lock') return '<span class="pill pill-green">🔒 必须保留</span>';
    if (status === 'adjust') return '<span class="pill pill-terra">🔧 可以调整</span>';
    return '<span class="pill pill-muted">❓ 暂不确定</span>';
  }

  function abChoiceText(q, choice) {
    if (!choice) return '待作答';
    if (choice === 'left') return 'A（左）· ' + q.left.label;
    if (choice === 'right') return 'B（右）· ' + q.right.label;
    if (choice === 'both') return '两者都喜欢';
    if (choice === 'neither') return '两者都不喜欢';
    if (choice === 'skip') return '已跳过';
    return String(choice);
  }

  function renderQuizBothView() {
    const cxyWrap = getUserStateForCompare('CXY');
    const cjjWrap = getUserStateForCompare('CJJ');
    const cxySt = cxyWrap.state;
    const cjjSt = cjjWrap.state;

    const baseConstraints = defaultState().constraints;
    const cKeys = Object.keys(baseConstraints);

    const cxyEff = getEffectiveAbChoiceMap(cxySt);
    const cjjEff = getEffectiveAbChoiceMap(cjjSt);
    const cxyAbMap = cxyEff.map;
    const cjjAbMap = cjjEff.map;

    const cxyConflict = detectWoodFloorConflict(cxySt);
    const cjjConflict = detectWoodFloorConflict(cjjSt);
    const cxyCAns = (cxySt.abTest && cxySt.abTest.conflictAnswers) || [];
    const cjjCAns = (cjjSt.abTest && cjjSt.abTest.conflictAnswers) || [];

    return `
      ${!isGuest() ? `
        <div class="adv-box" style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:16px">
          <div>
            <strong>当前为「两人合并对比」视图</strong>
            <div style="font-size:13px;color:var(--adv-muted);margin-top:2px">随时可切换至「我的测试（${esc(currentUser)}）」继续答题、修改约束或调整冲突原因。</div>
          </div>
          <button class="solid" onclick="RoomAdvisor.setQuizScope('mine')">✍️ 进入「我的测试」答题 / 修改</button>
        </div>` : ''}

      <h2>步骤 1 · 现状约束对比（CXY vs CJJ）</h2>
      <div class="constraint-compare-grid">
        ${cKeys.map(key => {
          const c1 = (cxySt.constraints && cxySt.constraints[key]) || baseConstraints[key];
          const c2 = (cjjSt.constraints && cjjSt.constraints[key]) || baseConstraints[key];
          const same = c1.status === c2.status;
          return `
            <div class="constraint-compare-card">
              <div class="constraint-top">
                <strong>${esc(c1.label)}</strong>
                <span class="pill ${same ? 'pill-green' : 'pill-warn'}">${same ? '一致' : '有差异'}</span>
              </div>
              <div class="constraint-note">${esc(c1.note)}</div>
              <div class="constraint-compare-badges">
                <span><strong>CXY：</strong>${constraintStatusPill(c1.status)}</span>
                <span><strong>CJJ：</strong>${constraintStatusPill(c2.status)}</span>
              </div>
            </div>`;
        }).join('')}
      </div>

      <h2>步骤 2 · 8 组写实单变量对比（CXY vs CJJ）</h2>
      <p style="font-size:13px;margin-bottom:10px">点击任意缩略图可打开大图并排对比；下方实时汇总双方选择与共识/分歧状态。</p>
      <div class="quiz-compare-grid">
        ${AB_QUESTIONS.map((q, idx) => {
          const a1 = cxyAbMap[q.id];
          const a2 = cjjAbMap[q.id];
          let statusPill = '<span class="pill pill-muted">待补答</span>';
          if (a1 && a2 && a1 !== 'skip' && a2 !== 'skip') {
            if (a1 === a2) statusPill = '<span class="pill pill-green">✓ 共识</span>';
            else if ((a1 === 'left' && a2 === 'right') || (a1 === 'right' && a2 === 'left')) statusPill = '<span class="pill pill-warn">⚖️ 分歧</span>';
            else statusPill = '<span class="pill pill-terra">互补</span>';
          }
          return `
            <div class="quiz-compare-card">
              <div class="row" style="flex-wrap:wrap;gap:6px;margin-bottom:8px">
                <strong style="font-size:14px">${esc(q.title)}</strong>
                ${statusPill}
              </div>
              <div class="quiz-mini-pair">
                <div class="quiz-mini-photo" onclick="RoomAdvisor.openABZoomModal(${idx},'side')" title="点击放大对比">
                  <img src="${q.left.img}" loading="lazy" alt="${esc(q.left.label)}">
                  <span>A · ${esc(q.left.label)}</span>
                </div>
                <div class="quiz-mini-photo" onclick="RoomAdvisor.openABZoomModal(${idx},'side')" title="点击放大对比">
                  <img src="${q.right.img}" loading="lazy" alt="${esc(q.right.label)}">
                  <span>B · ${esc(q.right.label)}</span>
                </div>
              </div>
              <div class="quiz-choice-row">
                <div><span class="pill ${cxyEff.sources[q.id] === 'swipe' ? 'pill-muted' : 'pill-green'}">CXY${cxyEff.sources[q.id] === 'swipe' ? '·快刷' : ''}</span> ${esc(abChoiceText(q, a1))}</div>
                <div><span class="pill ${cjjEff.sources[q.id] === 'swipe' ? 'pill-muted' : 'pill-terra'}">CJJ${cjjEff.sources[q.id] === 'swipe' ? '·快刷' : ''}</span> ${esc(abChoiceText(q, a2))}</div>
              </div>
            </div>`;
        }).join('')}
      </div>

      <h2>步骤 3 · 暖木 × 保留灰砖冲突追问汇总</h2>
      <div class="adv-grid-2">
        <div class="adv-box">
          <div class="row" style="margin-bottom:6px">
            <strong>CXY 冲突追问</strong>
            <span class="pill ${cxyConflict ? (cxyConflict.resolved ? 'pill-green' : 'pill-warn') : 'pill-muted'}">${cxyConflict ? (cxyConflict.resolved ? '已确认' : '待确认') : '未触发'}</span>
          </div>
          <p style="font-size:13px">${cxyCAns.length ? cxyCAns.map(id => esc(CONFLICT_OPT_LABELS[id] || id)).join('；') : (cxyConflict ? '尚未勾选具体偏好原因。' : '当前未触发暖木与保留灰砖冲突。')}</p>
        </div>
        <div class="adv-box">
          <div class="row" style="margin-bottom:6px">
            <strong>CJJ 冲突追问</strong>
            <span class="pill ${cjjConflict ? (cjjConflict.resolved ? 'pill-green' : 'pill-warn') : 'pill-muted'}">${cjjConflict ? (cjjConflict.resolved ? '已确认' : '待确认') : '未触发'}</span>
          </div>
          <p style="font-size:13px">${cjjCAns.length ? cjjCAns.map(id => esc(CONFLICT_OPT_LABELS[id] || id)).join('；') : (cjjConflict ? '尚未勾选具体偏好原因。' : '当前未触发暖木与保留灰砖冲突。')}</p>
        </div>
      </div>`;
  }

  function renderReadonlyQuizForUser(userId) {
    const wrap = getUserStateForCompare(userId);
    const st = wrap.state;
    const abMap = {};
    ((st.abTest && st.abTest.answers) || []).forEach(a => { abMap[a.qId] = a.choice; });
    const abDone = Object.keys(abMap).length;
    const conflict = detectWoodFloorConflict(st);
    const cAns = (st.abTest && st.abTest.conflictAnswers) || [];

    return `
      <div class="adv-box" style="margin-bottom:16px">
        <div class="row" style="flex-wrap:wrap;gap:8px">
          <div>
            <strong>${esc(USERS[userId].displayName)} 的偏好测试记录（只读）</strong>
            <span class="pill pill-muted" style="margin-left:6px">${esc(wrap.source)}</span>
          </div>
          <span class="pill ${abDone === AB_QUESTIONS.length ? 'pill-green' : 'pill-warn'}">写实对比进度 ${abDone} / ${AB_QUESTIONS.length}</span>
        </div>
      </div>

      <h2>步骤 1 · 现状约束态度（${esc(userId)}）</h2>
      <div class="constraint-grid">
        ${Object.entries(st.constraints || defaultState(userId).constraints).map(([, c]) => `
          <div class="constraint-item">
            <div class="constraint-top">
              <strong>${esc(c.label)}</strong>
              ${constraintStatusPill(c.status)}
            </div>
            <div class="constraint-note">${esc(c.note)}</div>
          </div>`).join('')}
      </div>

      <h2>步骤 2 · 8 组写实单变量对比答案（${esc(userId)}）</h2>
      <div class="quiz-compare-grid">
        ${AB_QUESTIONS.map((q, idx) => {
          const ans = abMap[q.id];
          return `
            <div class="quiz-compare-card">
              <div class="row" style="flex-wrap:wrap;gap:6px;margin-bottom:8px">
                <strong style="font-size:14px">${esc(q.title)}</strong>
                <span class="pill ${ans ? 'pill-green' : 'pill-muted'}">${ans ? '已答' : '未答'}</span>
              </div>
              <div class="quiz-mini-pair">
                <div class="quiz-mini-photo" onclick="RoomAdvisor.openABZoomModal(${idx},'side')" title="点击放大对比">
                  <img src="${q.left.img}" loading="lazy" alt="${esc(q.left.label)}">
                  <span>A · ${esc(q.left.label)}</span>
                </div>
                <div class="quiz-mini-photo" onclick="RoomAdvisor.openABZoomModal(${idx},'side')" title="点击放大对比">
                  <img src="${q.right.img}" loading="lazy" alt="${esc(q.right.label)}">
                  <span>B · ${esc(q.right.label)}</span>
                </div>
              </div>
              <div class="quiz-choice-row">
                <div><span class="pill ${userId === 'CJJ' ? 'pill-terra' : 'pill-green'}">${esc(userId)} 选择</span> ${esc(abChoiceText(q, ans))}</div>
              </div>
            </div>`;
        }).join('')}
      </div>

      <h2>步骤 3 · 暖木 × 保留灰砖冲突追问（${esc(userId)}）</h2>
      <div class="adv-box">
        <div class="row" style="margin-bottom:6px">
          <strong>冲突追问记录</strong>
          <span class="pill ${conflict ? (conflict.resolved ? 'pill-green' : 'pill-warn') : 'pill-muted'}">${conflict ? (conflict.resolved ? '已确认' : '待确认') : '未触发'}</span>
        </div>
        <p style="font-size:13px">${cAns.length ? cAns.map(id => esc(CONFLICT_OPT_LABELS[id] || id)).join('；') : (conflict ? '已触发冲突但尚未勾选原因。' : '未触发冲突。')}</p>
      </div>`;
  }

  function renderQuizView() {
    const { selfId, peerId } = getScopeMeta();
    const scopeTabsHtml = renderScopeTabs(quizScope, 'setQuizScope', [
      { key: 'both', label: '👥 两人合并对比' },
      { key: 'mine', label: isGuest() ? `👤 仅看 ${selfId}` : `✍️ 我的测试（${selfId}）` },
      { key: 'peer', label: `👀 查看对方（${peerId}）` }
    ]);

    let bodyHtml = '';
    if (quizScope === 'both') {
      bodyHtml = renderQuizBothView();
    } else if (quizScope === 'peer') {
      bodyHtml = renderReadonlyQuizForUser(peerId);
    } else if (isGuest()) {
      bodyHtml = renderReadonlyQuizForUser(selfId);
    } else {
      const step = state.abTest.step;
      const total = AB_QUESTIONS.length;
      const isDone = step >= total;
      const q = !isDone ? AB_QUESTIONS[step] : null;
      const conflict = detectWoodFloorConflict();

      bodyHtml = `
        <h2>步骤 1 · 天琴海现状约束核对表</h2>
        <p style="font-size:13px;margin-bottom:10px">点击可随时切换每项的保留态度（<code>🔒 必须保留</code> 将在方案中严格拦截冲突做法）。</p>
        <div class="constraint-grid">
          ${Object.entries(state.constraints).map(([key, c]) => `
            <div class="constraint-item">
              <div class="constraint-top">
                <strong>${esc(c.label)}</strong>
              </div>
              <div class="constraint-note">${esc(c.note)}</div>
              <div class="state-seg">
                <button class="${c.status === 'lock' ? 'on-lock' : ''}" onclick="RoomAdvisor.setConstraint('${key}','lock')">🔒 必须保留</button>
                <button class="${c.status === 'adjust' ? 'on-adjust' : ''}" onclick="RoomAdvisor.setConstraint('${key}','adjust')">🔧 可以调整</button>
                <button class="${c.status === 'unsure' ? 'on-unsure' : ''}" onclick="RoomAdvisor.setConstraint('${key}','unsure')">❓ 暂不确定</button>
              </div>
            </div>`).join('')}
        </div>

        <h2>步骤 2 · 8 组写实单变量同场景对比测试</h2>
        <div class="ab-arena">
          <div class="row" style="flex-wrap:wrap;gap:8px">
            <strong>${isDone ? `已完成全部 ${total} 组写实单变量对比` : q.title}</strong>
            <div class="adv-inline">
              <span class="pill">进度 ${Math.min(step, total)} / ${total}</span>
              ${!isDone ? `<button class="btn-xs btn-accent" onclick="RoomAdvisor.openABZoomModal(${step},'side')">🔍 点击大图对比</button>` : ''}
              ${state.abTest.answers.length ? `<button class="btn-xs" onclick="RoomAdvisor.undoAB()">↩ 撤回上一步</button>` : ''}
              ${isDone ? `<button class="btn-xs" onclick="RoomAdvisor.resetAB()">重新测试</button>` : ''}
            </div>
          </div>
          <div class="ab-progress"><i style="width:${Math.round((Math.min(step, total) / total) * 100)}%"></i></div>

          ${isDone ? `
            <div style="text-align:center;padding:18px 8px">
              <h3>单变量偏好画像已生成</h3>
              <p style="margin:8px 0 16px">你的每一步写实对比选择都已精确计入推荐权重与双人折中模型，可随时点击「撤回上一步」修改，或直接查看动态生成的装修方案与设计师移交简报。</p>
              <div class="adv-inline" style="justify-content:center">
                <button class="solid" onclick="go('plan')">进入「我的方案」查看推荐 →</button>
                <button class="soft" onclick="RoomAdvisor.undoAB()">↩ 撤回最后一题</button>
              </div>
            </div>
          ` : `
            <p style="font-size:13px;color:var(--adv-muted)">${esc(q.fixedDesc)}</p>
            <div class="ab-pair">
              <div class="ab-option">
                <div class="ab-photo-wrap" onclick="RoomAdvisor.openABZoomModal(${step},'side')" title="点击放大对比 A / B 细节">
                  <img class="ab-photo" src="${q.left.img}" loading="lazy" alt="${esc(q.left.label)}">
                  <span class="ab-photo-badge">固定基线：浅灰亮面地砖</span>
                  <span class="ab-zoom-hint">🔍 放大对比</span>
                </div>
                <div class="ab-option-cap">
                  <strong>A（左）· ${esc(q.left.label)}</strong>
                  <p>${esc(q.left.desc)}</p>
                </div>
              </div>
              <div class="ab-option">
                <div class="ab-photo-wrap" onclick="RoomAdvisor.openABZoomModal(${step},'side')" title="点击放大对比 A / B 细节">
                  <img class="ab-photo" src="${q.right.img}" loading="lazy" alt="${esc(q.right.label)}">
                  <span class="ab-photo-badge">固定基线：浅灰亮面地砖</span>
                  <span class="ab-zoom-hint">🔍 放大对比</span>
                </div>
                <div class="ab-option-cap">
                  <strong>B（右）· ${esc(q.right.label)}</strong>
                  <p>${esc(q.right.desc)}</p>
                </div>
              </div>
            </div>
            <div class="ab-actions">
              <button class="ab-pick" onclick="RoomAdvisor.answerAB('left')">← 选左（A）</button>
              <button class="ab-pick" onclick="RoomAdvisor.answerAB('right')">选右（B）→</button>
              <button onclick="RoomAdvisor.answerAB('both')">都喜欢</button>
              <button onclick="RoomAdvisor.answerAB('neither')">都不喜欢</button>
              <button onclick="RoomAdvisor.answerAB('skip')">跳过</button>
              <button onclick="RoomAdvisor.openABZoomModal(${step},'side')">🔍 大图对比</button>
              ${state.abTest.answers.length ? `<button onclick="RoomAdvisor.undoAB()">↩ 撤回上一步</button>` : ''}
            </div>
          `}
        </div>

        ${conflict ? renderConflictCard(conflict) : `
          <div class="panel">
            <strong>冲突自动追问机制</strong>
            <p>当你同时点赞了「木地板/暖木」类参考图元素、又锁定了「🔒 必须保留浅灰亮面地砖」时，此处会自动弹出冲突追问卡片，帮你拆清真正喜欢的是木色家具、温暖氛围还是地板脚感。</p>
          </div>`}`;
    }

    return `
      <section class="adv-section">
        <div class="adv-head">
          <div class="eyebrow">PREFERENCE CALIBRATION &nbsp; / &nbsp; MODULE 03</div>
          <div class="row">
            <h1>审美偏好测试</h1>
            <div class="adv-inline">
              <button class="btn-sm" onclick="go('swipe')">⚡ 左滑/右滑快刷训练</button>
              <button class="btn-sm btn-primary" onclick="go('plan')">查看实时推荐方案 →</button>
            </div>
          </div>
          <p>先核对天琴海 28F 现状保留条件，再通过 8 组「固定灰砖、单次只变 1 个变量」的写实摄影对比逐步收敛真实喜好，并可实时对比 CXY 与 CJJ 双方作答。</p>
          ${scopeTabsHtml}
        </div>

        ${renderReadonlyBanner()}
        ${renderConvergenceMeter()}
        ${bodyHtml}
      </section>`;
  }

  function renderConflictCard(conflict) {
    const opts = [
      { id: 'wood_furniture',  title: '① 胡桃木 / 暖木家具的色泽与质感', sub: '方案将保留灰砖，通过胡桃木茶几/边柜/电视柜满足暖木偏好' },
      { id: 'warm_atmosphere', title: '② 整体温暖松弛的氛围感', sub: '方案将保留灰砖，用浅色低绒地毯 + 3000–3500K 暖光营造暖感' },
      { id: 'wood_floor_feel', title: '③ 木地板本身的脚感与铺装效果', sub: '因当前已锁定保留灰砖，绝不列为必做项；仅在理想版注明冲突与代价' }
    ];
    return `
      <div class="conflict-card">
        <div class="row" style="flex-wrap:wrap;gap:8px">
          <h3>步骤 3 · 检测到偏好冲突：暖木元素 × 保留浅灰亮面地砖</h3>
          <span class="pill pill-warn">${conflict.resolved ? '已确认原因' : '请勾选真实原因'}</span>
        </div>
        <p style="font-size:13px;margin-top:4px">
          触发依据：${esc(conflict.reasons.join('；'))}，但你同时锁定了「🔒 必须保留现有浅灰亮面地砖」。你真正喜欢的是哪部分？（可多选）
        </p>
        <div class="conflict-opts">
          ${opts.map(o => {
            const on = conflict.answers.includes(o.id);
            return `
              <button class="conflict-opt ${on ? 'on' : ''}" onclick="RoomAdvisor.toggleConflictAnswer('${o.id}')">
                <strong>${on ? '✓ ' : ''}${o.title}</strong>
                <div style="margin-top:4px"><small>${o.sub}</small></div>
              </button>`;
          }).join('')}
        </div>
        <p style="font-size:12px;color:#7a451a">
          策略保障：只要「现有浅灰亮面地砖」处于 🔒 必须保留状态，系统绝不把「砸砖换木地板」列为必做项，而是优先采用暖木家具 + 浅色低绒地毯 + 暖光过渡。
        </p>
      </div>`;
  }

  // ==================== 视图渲染：模块 3.5 快刷偏好训练器 (Swipe Trainer) ====================
  function getSwipeDeckState(st) {
    if (!st.swipeDeck) st.swipeDeck = { history: [], blindMode: true };
    if (!Array.isArray(st.swipeDeck.history)) st.swipeDeck.history = [];
    if (typeof st.swipeDeck.blindMode !== 'boolean') st.swipeDeck.blindMode = true;
    return st.swipeDeck;
  }

  function swipeCard(decision) {
    if (!requireLoginForEdit('参与快刷训练')) return;
    if (!['like', 'dislike', 'superlike', 'style_ok', 'skip'].includes(decision)) return;
    const sd = getSwipeDeckState(state);
    const deck = buildSwipeDeckCards(state);
    const swipedSet = new Set(sd.history.map(h => h.cardId));
    const nextCard = deck.find(c => !swipedSet.has(c.cardId));
    if (!nextCard) {
      toast('当前卡组已全部刷完，可点击「清空重刷」或前往「我的方案」查看结果');
      return;
    }
    if (decision === 'skip') {
      sd.history.push({
        cardId: nextCard.cardId,
        action: 'skip',
        decision: 'skip',
        framing: nextCard.framing || 'wide',
        ts: new Date().toISOString(),
        traits: {},
        styleId: null,
        tags: []
      });
      saveState();
      render();
      toast('已跳过干扰图（不计入偏好，可按 Z 撤回）');
      return;
    }
    sd.history.push({
      cardId: nextCard.cardId,
      action: decision,
      framing: nextCard.framing || 'wide',
      ts: new Date().toISOString(),
      styleId: nextCard.styleId || null,
      title: nextCard.title,
      sourceLabel: nextCard.sourceLabel,
      traits: nextCard.traits || {},
      tags: Array.isArray(nextCard.tags) ? nextCard.tags.slice(0, 6) : []
    });
    saveState();
    render();
  }

  function undoSwipe() {
    if (!requireLoginForEdit('撤回快刷记录')) return;
    const sd = getSwipeDeckState(state);
    if (!sd.history.length) {
      toast('还没有可撤回的快刷记录');
      return;
    }
    const cardMap = buildSwipeCardMap(state);
    let targetIdx = -1;
    for (let i = sd.history.length - 1; i >= 0; i--) {
      if (getEntryFraming(sd.history[i], cardMap) === swipeFramingQueue) {
        targetIdx = i;
        break;
      }
    }
    if (targetIdx === -1) {
      targetIdx = sd.history.length - 1;
    }
    const removed = sd.history[targetIdx];
    const removedFraming = getEntryFraming(removed, cardMap);
    sd.history.splice(targetIdx, 1);
    saveState();
    render();
    toast(`已撤回上一张${removedFraming === 'detail' ? '局部特写' : '全屋广角'}卡片`);
  }

  function resetSwipe() {
    if (!requireLoginForEdit('清空快刷记录')) return;
    const sd = getSwipeDeckState(state);
    if (!sd.history.length) return;
    const cardMap = buildSwipeCardMap(state);
    const queueLabel = swipeFramingQueue === 'detail' ? '「局部特写专场」' : '「全屋广角主队列」';
    const queueCount = sd.history.filter(h => getEntryFraming(h, cardMap) === swipeFramingQueue).length;
    if (!queueCount) {
      toast(`当前${queueLabel}还没有已刷记录`);
      return;
    }
    if (!confirm(`确认仅清空${queueLabel}的 ${queueCount} 条快刷记录并重新开始吗？（另一队列的记录会完整保留）`)) return;
    sd.history = sd.history.filter(h => getEntryFraming(h, cardMap) !== swipeFramingQueue);
    saveState();
    render();
    toast(`已清空${queueLabel}记录，另一队列已完整保留`);
  }

  function toggleSwipeBlindMode() {
    if (!requireLoginForEdit('切换盲测模式')) return;
    const sd = getSwipeDeckState(state);
    sd.blindMode = !sd.blindMode;
    saveState();
    render();
  }

  function setSwipeScope(scope) {
    swipeScope = ['mine', 'both', 'peer'].includes(scope) ? scope : (isGuest() ? 'both' : 'mine');
    render();
  }

  function setSwipeDeckFilter(filter) {
    swipeDeckFilter = ['auto', 'all', 'xhs', 'builtin', 'tqh_r3'].includes(filter) ? filter : 'auto';
    render();
  }

  function setSwipeFramingQueue(queue) {
    swipeFramingQueue = queue === 'detail' ? 'detail' : 'wide';
    render();
  }

  function renderSwipeCardMedia(card, blindMode) {
    if (card.kind === 'canvas' && card.styleId) {
      return `<canvas data-i="${card.styleId}" data-set="${card.setIdx || 0}"></canvas>`;
    }
    const altText = blindMode ? '盲测卡片' : (card.title || '');
    if (card.kind === 'gh_private_img') {
      const cached = card.imgPath ? privateImgUrlCache.get(card.imgPath) : '';
      if (cached) {
        return `<img src="${cached}" alt="${esc(altText)}" draggable="false">`;
      }
      return `<img data-gh-img="${esc(card.imgPath || '')}" alt="${esc(altText)}" draggable="false" style="background:#eae5da">`;
    }
    return `<img src="${esc(card.img)}" alt="${esc(altText)}" draggable="false">`;
  }

  function renderSwipeAxisList(axes) {
    return axes.map(ax => `
      <div class="swipe-axis-row">
        <div class="swipe-axis-labels">
          <span><strong>${esc(ax.title)}</strong> · ${esc(ax.leftLabel)}</span>
          <span style="color:var(--adv-terra);font-weight:600">${esc(ax.verdict)}</span>
          <span>${esc(ax.rightLabel)}</span>
        </div>
        <div class="swipe-axis-bar"><i style="width:${ax.pct}%"></i></div>
      </div>`).join('');
  }

  function renderSwipeRadarCard(profile, opts) {
    const title = (opts && opts.title) || '实时偏好画像雷达';
    const showPlanBtn = !(opts && opts.hidePlanBtn);
    const blindMode = !!(opts && opts.blindMode);
    const spoilerHtml = `
      <div>
        <div style="font-size:12.5px;font-weight:600;margin-bottom:6px;color:var(--adv-ink)">最常右滑的特征</div>
        <div class="adv-inline">
          ${profile.topLikedTags.length
            ? profile.topLikedTags.map(t => `<span class="pill pill-green">${esc(t.tag)} +${t.score}</span>`).join('')
            : `<span style="font-size:12px;color:var(--adv-muted)">右滑或超喜欢几张卡片后自动提炼</span>`}
        </div>
      </div>

      <div>
        <div style="font-size:12.5px;font-weight:600;margin-bottom:6px;color:var(--adv-ink)">最常左滑的雷区</div>
        <div class="adv-inline">
          ${profile.topDislikedTags.length
            ? profile.topDislikedTags.map(t => `<span class="pill pill-danger">${esc(t.tag)} ${t.score}</span>`).join('')
            : `<span style="font-size:12px;color:var(--adv-muted)">左滑排雷后自动归纳避坑特征</span>`}
        </div>
      </div>

      <div>
        <div style="font-size:12.5px;font-weight:600;margin-bottom:6px;color:var(--adv-ink)">实时 Top-3 命定风格</div>
        <div style="display:flex;flex-direction:column;gap:6px">
          ${profile.top3Styles.map((stRow, idx) => `
            <div class="row" style="font-size:13px;padding:6px 10px;background:#faf8f2;border:1px solid var(--adv-border);border-radius:10px">
              <span><strong>#${idx + 1} ${esc(stRow.name)}</strong></span>
              <span class="adv-inline">
                <span class="pill pill-terra">审美 ${stRow.aestheticScore}%</span>
                <span class="pill pill-green">灰砖适配 ${stRow.realityFit}%</span>
                <button class="btn-xs" onclick="detail(${stRow.id})">看图鉴</button>
              </span>
            </div>`).join('')}
        </div>
      </div>`;

    return `
      <div class="swipe-radar">
        <div class="row" style="flex-wrap:wrap;gap:8px">
          <div>
            <strong style="font-size:16px">${esc(title)}</strong>
            <div style="font-size:12px;color:var(--adv-muted)">已刷 ${profile.total} / ${profile.deckTotal} 张${profile.detailCount ? `（广角 ${profile.wideCount} · 特写 ${profile.detailCount}）` : ''} · 置信度 ${profile.confidencePct}%</div>
          </div>
          <div class="adv-inline">
            <span class="pill pill-green">♡ 喜欢 ${profile.liked}</span>
            <span class="pill pill-terra">⭐ 超喜欢 ${profile.superliked}</span>
            <span class="pill pill-warn">🤔 方向对·搭配差 ${profile.styleOk}</span>
            <span class="pill pill-danger">✕ 不喜欢 ${profile.disliked}</span>
            ${profile.skipped ? `<span class="pill pill-muted">🚫 跳过 ${profile.skipped}</span>` : ''}
          </div>
        </div>

        <div class="ab-progress" style="margin:0"><i style="width:${profile.confidencePct}%"></i></div>

        <div style="display:flex;flex-direction:column;gap:10px">
          ${renderSwipeAxisList(profile.axes)}
        </div>

        ${blindMode ? `
          <details class="swipe-blind-spoiler">
            <summary style="cursor:pointer;font-size:13px;font-weight:600;color:var(--adv-muted);padding:8px 10px;background:#faf8f2;border:1px dashed var(--adv-border);border-radius:10px;user-select:none">🔒 盲测保护中 · 点击展开偷看当前风格画像</summary>
            <div style="display:flex;flex-direction:column;gap:12px;margin-top:10px">
              ${spoilerHtml}
            </div>
          </details>
        ` : spoilerHtml}

        ${showPlanBtn ? `
          <button class="solid" style="width:100%" onclick="go('plan')">进入「我的方案」查看完整推荐 →</button>` : ''}
      </div>`;
  }

  function renderSwipeReviewStrip(items, heading, emptyMsg, opts) {
    const blindMode = !!(opts && opts.blindMode);
    return `
      <div class="adv-box" style="margin-top:16px">
        <div class="row" style="flex-wrap:wrap;gap:8px;margin-bottom:6px">
          <strong>${esc(heading)}</strong>
          <span class="pill pill-muted">共 ${items.length} 张</span>
        </div>
        ${items.length ? `
          <div class="swipe-review-grid">
            ${items.slice(0, 12).map(({ card, entry }, idx) => {
              const act = entry && (entry.action || entry.decision);
              const isSuper = act === 'superlike';
              const num = items.length - idx;
              return `
              <div class="swipe-review-item">
                ${renderSwipeCardMedia(card, blindMode)}
                <div class="swipe-review-cap">
                  ${blindMode ? `
                    <div class="row" style="gap:4px">
                      <strong style="font-size:12.5px">${isSuper ? '超喜欢' : '喜欢'} #${num}</strong>
                      ${isSuper ? '<span class="pill pill-terra">⭐</span>' : '<span class="pill pill-green">♡</span>'}
                    </div>
                  ` : `
                    <div class="row" style="gap:4px">
                      <strong style="font-size:12.5px">${esc(card.title)}</strong>
                      ${isSuper ? '<span class="pill pill-terra">⭐</span>' : '<span class="pill pill-green">♡</span>'}
                    </div>
                    <div style="font-size:11px;color:var(--adv-muted);margin-top:2px">${esc(card.sourceLabel || '')}</div>
                  `}
                </div>
              </div>`;
            }).join('')}
          </div>` : `<p style="font-size:13px;color:var(--adv-muted);margin:6px 0 0">${esc(emptyMsg)}</p>`}
      </div>`;
  }

  function getLikedSwipeItems(st) {
    const cardMap = buildSwipeCardMap(st);
    const history = (st && st.swipeDeck && Array.isArray(st.swipeDeck.history)) ? st.swipeDeck.history : [];
    const out = [];
    for (let i = history.length - 1; i >= 0; i--) {
      const entry = history[i];
      const act = entry && (entry.action || entry.decision);
      if (!entry || (act !== 'like' && act !== 'superlike')) continue;
      const card = cardMap[entry.cardId];
      if (card) out.push({ card, entry });
    }
    return out;
  }

  function renderSwipeBothView() {
    const cxyWrap = getUserStateForCompare('CXY');
    const cjjWrap = getUserStateForCompare('CJJ');
    const cxyProf = computeSwipeProfile(cxyWrap.state);
    const cjjProf = computeSwipeProfile(cjjWrap.state);

    const cxyLikedSet = new Set(
      ((cxyWrap.state.swipeDeck && cxyWrap.state.swipeDeck.history) || [])
        .filter(h => h.action === 'like' || h.action === 'superlike')
        .map(h => h.cardId)
    );
    const publicMap = buildSwipeCardMap(null);
    const sharedLiked = [];
    ((cjjWrap.state.swipeDeck && cjjWrap.state.swipeDeck.history) || []).forEach(h => {
      if ((h.action === 'like' || h.action === 'superlike') && cxyLikedSet.has(h.cardId)) {
        const card = publicMap[h.cardId];
        if (card) sharedLiked.push({ card, entry: h });
      }
    });

    return `
      ${!isGuest() ? `
        <div class="adv-box" style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:16px">
          <div>
            <strong>当前为「两人快刷画像对比」只读视图</strong>
            <div style="font-size:13px;color:var(--adv-muted);margin-top:2px">随时可切回「快刷训练 / 我的画像」继续左右滑刷卡。</div>
          </div>
          <button class="solid" onclick="RoomAdvisor.setSwipeScope('mine')">⚡ 回到我的快刷训练</button>
        </div>` : ''}

      <div class="adv-grid-2">
        ${renderSwipeRadarCard(cxyProf, { title: `CXY 快刷画像（${cxyWrap.source}）`, hidePlanBtn: true })}
        ${renderSwipeRadarCard(cjjProf, { title: `CJJ 快刷画像（${cjjWrap.source}）`, hidePlanBtn: true })}
      </div>

      ${renderSwipeReviewStrip(
        sharedLiked,
        '💚 双方都右滑喜欢的卡片（天然共识）',
        '当 CXY 与 CJJ 都对同一张写实图或图鉴卡片右滑喜欢后，将自动汇总展示在这里。'
      )}`;
  }

  function renderSwipeReadonlyUserView(userId) {
    const wrap = getUserStateForCompare(userId);
    const prof = computeSwipeProfile(wrap.state);
    const likedItems = getLikedSwipeItems(wrap.state);
    return `
      <div class="adv-box" style="margin-bottom:16px">
        <div class="row" style="flex-wrap:wrap;gap:8px">
          <div>
            <strong>${esc(USERS[userId].displayName)} 的快刷偏好画像（只读）</strong>
            <span class="pill pill-muted" style="margin-left:6px">${esc(wrap.source)}</span>
          </div>
          <span class="pill ${prof.total >= 20 ? 'pill-green' : 'pill-warn'}">已刷 ${prof.total} / ${prof.deckTotal} 张</span>
        </div>
      </div>

      ${renderSwipeRadarCard(prof, { title: `${userId} 实时快刷画像`, hidePlanBtn: false })}
      ${renderSwipeReviewStrip(
        likedItems,
        `${userId} 最近右滑喜欢的卡片`,
        `${userId} 暂未有右滑喜欢的快刷卡片记录。`
      )}`;
  }

  function renderSwipeView() {
    const { selfId, peerId } = getScopeMeta();
    const activeScope = swipeScope;
    const scopeTabsHtml = renderScopeTabs(activeScope, 'setSwipeScope', [
      { key: 'mine', label: isGuest() ? `⚡ ${selfId} 快刷画像` : '⚡ 快刷训练 / 我的画像' },
      { key: 'both', label: '👥 两人快刷画像' },
      { key: 'peer', label: `👀 查看对方画像（${peerId}）` }
    ]);

    let bodyHtml = '';
    if (activeScope === 'both') {
      bodyHtml = renderSwipeBothView();
    } else if (activeScope === 'peer') {
      bodyHtml = renderSwipeReadonlyUserView(peerId);
    } else if (isGuest()) {
      bodyHtml = renderSwipeReadonlyUserView(selfId);
    } else {
      const sd = getSwipeDeckState(state);
      const deck = buildSwipeDeckCards(state);
      const wideDeck = buildSwipeDeckCards(state, { forceFraming: 'wide' });
      const detailDeck = buildSwipeDeckCards(state, { forceFraming: 'detail' });
      const swipedSet = new Set(sd.history.map(h => h.cardId));
      const wideTotal = wideDeck.length;
      const wideDone = wideDeck.filter(c => swipedSet.has(c.cardId)).length;
      const detailTotal = detailDeck.length;
      const detailDone = detailDeck.filter(c => swipedSet.has(c.cardId)).length;
      const queueDone = swipeFramingQueue === 'detail' ? detailDone : wideDone;
      const remainingCards = deck.filter(c => !swipedSet.has(c.cardId));
      const topCard = remainingCards[0] || null;
      const nextCard = remainingCards[1] || null;
      const profile = computeSwipeProfile(state);
      const likedItems = getLikedSwipeItems(state);
      const cardNumber = queueDone + 1;

      const renderCardInner = (card, isTop) => {
        const cardIndex = isTop ? cardNumber : cardNumber + 1;
        return `
        <div class="swipe-media">
          ${renderSwipeCardMedia(card, sd.blindMode)}
          ${isTop ? `
            <div class="swipe-stamp like">💚 喜欢</div>
            <div class="swipe-stamp nope">✕ 不喜欢</div>
            <div class="swipe-stamp super">⭐ 超喜欢</div>
            <div class="swipe-stamp styleok">🤔 方向对·搭配差</div>` : ''}
        </div>
        <div class="swipe-card-cap">
          ${sd.blindMode ? `
            <div class="row" style="gap:8px;align-items:center">
              <strong>盲测卡片 #${cardIndex}</strong>
            </div>
            <p>凭第一眼直觉左滑不喜欢 / 右滑喜欢</p>
          ` : `
            <div class="row" style="gap:8px;align-items:center">
              <strong>${esc(card.title)}</strong>
              <span class="pill pill-muted">${esc(card.sourceLabel)}</span>
            </div>
            <p>${esc(card.desc || card.subtitle || '')}</p>
            ${card.tags && card.tags.length ? `
              <div class="adv-inline" style="margin-top:6px">
                ${card.tags.slice(0, 5).map(t => `<span class="pill">${esc(t)}</span>`).join('')}
              </div>` : ''}
          `}
        </div>`;
      };

      const hasPrivateDeck = !!(privateDeckCatalog && Array.isArray(privateDeckCatalog.cards) && privateDeckCatalog.cards.length);
      const effectiveFilter = getEffectiveSwipeDeckFilter();
      const xhsCount = hasPrivateDeck ? privateDeckCatalog.cards.length : 0;
      const tqhR3Count = buildSwipeDeckCards(state, { forceFilter: 'tqh_r3', ignoreFraming: true }).length;
      const allCount = buildSwipeDeckCards(state, { ignoreFilter: true, ignoreFraming: true }).length;
      const builtinCount = buildSwipeDeckCards(state, { forceFilter: 'builtin', ignoreFraming: true }).length;
      const privateHintHtml = !hasPrivateDeck
        ? (!getPAT()
          ? `<button type="button" class="btn-xs" style="color:var(--adv-muted)" onclick="RoomAdvisor.openAccountModal()">💡 配置私有云 PAT 后可解锁 150+ 套小红书全谱系实景训练牌堆</button>`
          : (privateDeckLoading
            ? `<span style="font-size:12px;color:var(--adv-muted)">⏳ 正在从私有云加载小红书全谱系实景训练牌堆…</span>`
            : (privateDeckError
              ? `<button type="button" class="btn-xs" onclick="RoomAdvisor.loadPrivateSwipeDeck(true)">⚠️ 私有实景牌堆加载失败（点击重试）</button>`
              : '')))
        : '';
      const deckFilterRowHtml = `
          <div class="adv-inline" style="margin-top:10px;padding-top:10px;border-top:1px solid var(--adv-border);flex-wrap:wrap;gap:6px">
            <span style="font-size:12px;color:var(--adv-muted)">牌堆来源：</span>
            ${hasPrivateDeck ? `<button class="btn-xs ${effectiveFilter === 'xhs' ? 'btn-primary' : ''}" onclick="RoomAdvisor.setSwipeDeckFilter('xhs')">高清实景牌堆 (${xhsCount})</button>` : ''}
            <button class="btn-xs ${effectiveFilter === 'tqh_r3' ? 'btn-primary' : ''}" onclick="RoomAdvisor.setSwipeDeckFilter('tqh_r3')">🎯 天琴海28F定制题 (${tqhR3Count})</button>
            <button class="btn-xs ${effectiveFilter === 'all' ? 'btn-primary' : ''}" onclick="RoomAdvisor.setSwipeDeckFilter('all')">全部合并 (${allCount})</button>
            <button class="btn-xs ${effectiveFilter === 'builtin' ? 'btn-primary' : ''}" onclick="RoomAdvisor.setSwipeDeckFilter('builtin')">内置基础图 (${builtinCount})</button>
            ${privateHintHtml}
          </div>`;

      const framingQueueTabsHtml = `
        <div class="plan-tabs" role="tablist" style="margin-bottom:14px">
          <button class="${swipeFramingQueue === 'wide' ? 'on' : ''}" role="tab" onclick="RoomAdvisor.setSwipeFramingQueue('wide')">📐 全屋广角主队列 (${wideDone}/${wideTotal})</button>
          <button class="${swipeFramingQueue === 'detail' ? 'on' : ''}" role="tab" onclick="RoomAdvisor.setSwipeFramingQueue('detail')">🔍 局部特写专场 (${detailDone}/${detailTotal})</button>
        </div>`;

      const ruleTipText = swipeFramingQueue === 'detail'
        ? '🔍 局部特写口诀：忽略空间大小，只看「木色、材质、柜体与灯光质感」喜不喜欢（特写队列重点计入木色与灯光权重，不误杀整体风格）。'
        : '💡 全屋广角口诀：只看「愿不愿意每天住进这间客厅」——整体顺眼右滑，风格对但搭配一般点「方向对·搭配差」，整体不喜欢左滑。';

      const otherQueueKey = swipeFramingQueue === 'detail' ? 'wide' : 'detail';
      const otherQueueLabel = swipeFramingQueue === 'detail'
        ? `切换到 📐 全屋广角主队列 (${wideDone}/${wideTotal})`
        : `切换到 🔍 局部特写专场 (${detailDone}/${detailTotal})`;
      const otherQueueHasRemaining = swipeFramingQueue === 'detail'
        ? wideDone < wideTotal
        : detailDone < detailTotal;

      bodyHtml = `
        ${framingQueueTabsHtml}
        <div class="adv-box" style="margin-bottom:14px">
          <div class="row" style="flex-wrap:wrap;gap:10px;align-items:center">
            <label class="adv-inline" style="cursor:pointer;font-size:13.5px;font-weight:600">
              <input type="checkbox" ${sd.blindMode ? 'checked' : ''} onchange="RoomAdvisor.toggleSwipeBlindMode()">
              <span>盲测模式（隐藏风格名，凭第一眼直觉刷）</span>
            </label>
            <div class="adv-inline">
              <span class="pill pill-terra">当前队列 ${queueDone} / ${deck.length}</span>
              <button class="btn-xs" onclick="RoomAdvisor.swipeCard('skip')" title="快捷键 S · 跳过广告/文字多的干扰图，不计入偏好" ${topCard ? '' : 'disabled'}>🚫 干扰图跳过</button>
              <button class="btn-xs" onclick="RoomAdvisor.undoSwipe()" ${sd.history.length ? '' : 'disabled'}>↩ 撤回上一张</button>
              <button class="btn-xs btn-danger" onclick="RoomAdvisor.resetSwipe()" ${queueDone ? '' : 'disabled'}>清空当前队列</button>
            </div>
          </div>
          ${deckFilterRowHtml}
        </div>

        <div class="swipe-layout">
          <div class="swipe-stage">
            <div class="swipe-rule-tip">${ruleTipText}</div>
            ${topCard ? `
              <div class="swipe-card-stack">
                ${nextCard ? `<div class="swipe-card is-next">${renderCardInner(nextCard, false)}</div>` : ''}
                <div class="swipe-card is-top" id="adv-swipe-top-card">${renderCardInner(topCard, true)}</div>
              </div>
              <div class="swipe-controls">
                <button class="swipe-btn is-nope" onclick="RoomAdvisor.swipeCard('dislike')" title="快捷键 ←">✕ 不喜欢</button>
                <button class="swipe-btn is-styleok" onclick="RoomAdvisor.swipeCard('style_ok')" title="快捷键 ↓">🤔 方向对</button>
                <button class="swipe-btn is-undo" onclick="RoomAdvisor.undoSwipe()" title="快捷键 Z" ${sd.history.length ? '' : 'disabled'}>↩ 撤回</button>
                <button class="swipe-btn is-super" onclick="RoomAdvisor.swipeCard('superlike')" title="快捷键 ↑">⭐ 超喜欢</button>
                <button class="swipe-btn is-like" onclick="RoomAdvisor.swipeCard('like')" title="快捷键 →">♡ 喜欢</button>
              </div>
              <div style="font-size:12px;color:var(--adv-muted);text-align:center">
                支持触屏/鼠标拖拽卡片，或按键盘 ← 不喜欢 · → 喜欢 · ↑ 超喜欢 · ↓ 方向对·搭配差 · S 跳过干扰图 · Z 撤回
              </div>
            ` : (deck.length === 0 ? `
              <div style="text-align:center;padding:42px 18px">
                <span class="pill pill-muted" style="margin-bottom:10px">当前牌堆暂无局部特写卡片</span>
                <h3>🔍 当前牌堆来源没有「局部特写」卡片</h3>
                <p style="font-size:13.5px;margin:8px 0 18px">局部特写卡片来自私有小红书高清实景牌堆，可先刷全屋广角主队列，或切换上方牌堆来源为「高清实景牌堆」。</p>
                <div class="adv-inline" style="justify-content:center">
                  <button class="solid" onclick="RoomAdvisor.setSwipeFramingQueue('wide')">📐 返回全屋广角主队列 (${wideDone}/${wideTotal})</button>
                </div>
              </div>
            ` : `
              <div style="text-align:center;padding:42px 18px">
                <span class="pill pill-green" style="margin-bottom:10px">当前队列全部 ${deck.length} 张卡片已完成</span>
                <h3>🎉 ${swipeFramingQueue === 'detail' ? '局部特写专场' : '全屋广角主队列'}已全部刷完</h3>
                <p style="font-size:13.5px;margin:8px 0 18px">你的每一次左滑/右滑/超喜欢均已按构图权重实时写入个人推荐引擎与双人折中模型。</p>
                <div class="adv-inline" style="justify-content:center;flex-wrap:wrap;gap:8px">
                  ${otherQueueHasRemaining ? `<button class="solid" onclick="RoomAdvisor.setSwipeFramingQueue('${otherQueueKey}')">${otherQueueLabel} →</button>` : ''}
                  <button class="${otherQueueHasRemaining ? 'soft' : 'solid'}" onclick="go('plan')">进入「我的方案」查看完整推荐 →</button>
                  <button class="soft" onclick="RoomAdvisor.undoSwipe()">↩ 撤回上一张</button>
                  <button class="soft" onclick="RoomAdvisor.resetSwipe()">清空当前队列</button>
                </div>
              </div>
            `)}
          </div>

          ${renderSwipeRadarCard(profile, { title: `${selfId} 实时偏好画像雷达`, blindMode: sd.blindMode })}
        </div>

        ${renderSwipeReviewStrip(
          likedItems,
          '最近右滑喜欢的卡片',
          '右滑或点击「♡ 喜欢 / ⭐ 超喜欢」后，喜欢的案例会汇总展示在此处方便复盘。',
          { blindMode: sd.blindMode }
        )}`;
    }

    return `
      <section class="adv-section">
        <div class="adv-head">
          <div class="eyebrow">INTUITIVE SWIPE TRAINER &nbsp; / &nbsp; MODULE 03.5</div>
          <div class="row">
            <h1>⚡ 快刷训练 · 左滑不喜欢 / 右滑喜欢</h1>
            <button class="btn-sm btn-primary" onclick="go('plan')">查看实时推荐方案 →</button>
          </div>
          <p>用第一眼直觉快速刷过 56 张天琴海灰砖写实图与 20 种客厅风格示例，实时收敛 5 维审美倾向并联动更新推荐方案。</p>
          ${scopeTabsHtml}
        </div>

        ${renderReadonlyBanner()}
        ${renderSyncNudgeBanner()}
        ${bodyHtml}
      </section>`;
  }

  function bindSwipePointerEvents() {
    const card = document.getElementById('adv-swipe-top-card');
    if (!card || card.dataset.swipeBound === '1') return;
    card.dataset.swipeBound = '1';

    let dragging = false;
    let activePointerId = null;
    let startX = 0;
    let startY = 0;
    let dx = 0;
    let dy = 0;

    const stampLike = card.querySelector('.swipe-stamp.like');
    const stampNope = card.querySelector('.swipe-stamp.nope');
    const stampSuper = card.querySelector('.swipe-stamp.super');
    const stampStyleOk = card.querySelector('.swipe-stamp.styleok');

    const resetVisual = () => {
      card.style.transform = '';
      if (stampLike) stampLike.style.opacity = '0';
      if (stampNope) stampNope.style.opacity = '0';
      if (stampSuper) stampSuper.style.opacity = '0';
      if (stampStyleOk) stampStyleOk.style.opacity = '0';
    };

    card.addEventListener('pointerdown', e => {
      if (e.button && e.button !== 0) return;
      dragging = true;
      activePointerId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      dx = 0;
      dy = 0;
      card.classList.add('dragging');
      try { card.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    });

    card.addEventListener('pointermove', e => {
      if (!dragging || e.pointerId !== activePointerId) return;
      dx = e.clientX - startX;
      dy = e.clientY - startY;
      card.style.transform = `translate(${dx}px, ${dy * 0.25}px) rotate(${dx * 0.04}deg)`;
      if (stampLike) stampLike.style.opacity = dx > 20 ? String(Math.min(1, (dx - 20) / 80)) : '0';
      if (stampNope) stampNope.style.opacity = dx < -20 ? String(Math.min(1, (-dx - 20) / 80)) : '0';
      if (stampSuper) stampSuper.style.opacity = (dy < -30 && Math.abs(dx) < 60) ? String(Math.min(1, (-dy - 30) / 70)) : '0';
      if (stampStyleOk) stampStyleOk.style.opacity = (dy > 25 && Math.abs(dx) < 60) ? String(Math.min(1, (dy - 25) / 70)) : '0';
    });

    const finishDrag = e => {
      if (!dragging || e.pointerId !== activePointerId) return;
      dragging = false;
      activePointerId = null;
      card.classList.remove('dragging');
      try { card.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }

      if (dx > 85) {
        swipeCard('like');
      } else if (dx < -85) {
        swipeCard('dislike');
      } else if (dy < -85 && Math.abs(dx) < 70) {
        swipeCard('superlike');
      } else if (dy > 85 && Math.abs(dx) < 70) {
        swipeCard('style_ok');
      } else {
        resetVisual();
      }
    };

    card.addEventListener('pointerup', finishDrag);
    card.addEventListener('pointercancel', finishDrag);
  }

  function onSwipeKeyDown(e) {
    if (mode !== 'swipe' || isGuest() || swipeScope !== 'mine') return;
    if (typeof dlg !== 'undefined' && dlg && dlg.open) return;
    const tag = document.activeElement && document.activeElement.tagName;
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) return;

    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      swipeCard('dislike');
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      swipeCard('like');
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      swipeCard('superlike');
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      swipeCard('style_ok');
    } else if (e.code === 'KeyS' || e.key === 's' || e.key === 'S') {
      e.preventDefault();
      swipeCard('skip');
    } else if (e.code === 'KeyZ' || e.key === 'z' || e.key === 'Z') {
      e.preventDefault();
      undoSwipe();
    }
  }

  // ==================== 视图渲染：模块 4 我的装修方案 & 双人对比 ====================
  function renderPlanTabs() {
    const { selfId, peerId } = getScopeMeta();
    return renderScopeTabs(planTab, 'setPlanTab', [
      { key: 'couple', label: '💑 两人合并方案' },
      { key: 'mine', label: isGuest() ? `👤 仅看 ${selfId} 方案` : `👤 仅看自己（${selfId}）方案` },
      { key: 'peer', label: `👀 仅看对方（${peerId}）方案` }
    ]);
  }

  function renderCoupleCompareView() {
    const cmp = computeCoupleComparison();
    const top1 = cmp.top4[0];
    const top2 = cmp.top4[1];
    const hasPat = !!getPAT();

    const renderUserCard = (uidKey, pack) => {
      const st = pack.state;
      const rec = pack.rec;
      const inspCount = (st.inspirations || []).length;
      const abDone = ((st.abTest && st.abTest.answers) || []).length;
      const abTotal = AB_QUESTIONS.length;
      const swipeCount = getValidSwipeCount(st);
      const lockedNames = Object.values(st.constraints || {})
        .filter(c => c && c.status === 'lock')
        .map(c => c.label.split('（')[0]);
      return `
        <div class="couple-user-card">
          <div class="couple-user-head">
            <div class="adv-inline">
              <span class="couple-avatar ${uidKey === 'CJJ' ? 'is-cjj' : ''}">${uidKey}</span>
              <div>
                <strong>${esc(USERS[uidKey].displayName)}</strong>
                <div style="font-size:12px;color:var(--adv-muted)">${esc(pack.wrap.source)}</div>
              </div>
            </div>
            <span class="pill ${pack.wrap.hasData ? 'pill-green' : 'pill-muted'}">${pack.wrap.hasData ? '已有记录' : '待完成测试'}</span>
          </div>
          <div class="couple-stat-row">
            <span class="pill">灵感素材 ${inspCount} 条</span>
            <span class="pill ${abDone === abTotal ? 'pill-green' : 'pill-warn'}">单变量对比 ${abDone} / ${abTotal}</span>
            <span class="pill ${swipeCount >= 30 ? 'pill-green' : 'pill-muted'}">快刷 ${swipeCount} 张</span>
            <span class="pill pill-terra">首选风格：${pack.wrap.hasData ? esc(rec.primary.name) : '未测'}</span>
          </div>
          <div style="font-size:12.5px;color:var(--adv-muted)">
            <strong>🔒 锁定约束：</strong>${lockedNames.length ? esc(lockedNames.join('、')) : '无'}
          </div>
        </div>`;
    };

    const woodConflict = cmp.conflicts.find(c => c.qId === 'wood' || c.qId === 'tqh_wood_tone');
    const sofaConflict = cmp.conflicts.find(c => c.qId === 'sofa' || c.qId === 'tqh_sofa_style');
    const lightConflict = cmp.conflicts.find(c => c.qId === 'lighting' || c.qId === 'tqh_ceiling_light');
    const tvConflict = cmp.conflicts.find(c => c.qId === 'tvwall' || c.qId === 'tqh_tvwall_layout');
    const warmthConflict = cmp.conflicts.find(c => c.qId === 'warmth' || c.qId === 'tqh_rug_ratio');

    return `
      <section class="adv-section">
        <div class="adv-head">
          <div class="eyebrow">COUPLE DECISION &amp; COMPROMISE &nbsp; / &nbsp; CXY × CJJ</div>
          <div class="row">
            <h1>CXY × CJJ 双人审美对比与折中方案</h1>
            <div class="adv-inline">
              <button class="btn-sm btn-accent" onclick="RoomAdvisor.openDesignerBriefModal('balanced')">📋 生成人工设计师移交简报</button>
              ${!isGuest() ? (hasPat ? `<button class="btn-sm btn-primary" onclick="RoomAdvisor.syncNow()">🔄 刷新云端双方数据</button>` : `<button class="btn-sm" onclick="RoomAdvisor.openAccountModal()">☁️ 配置云同步</button>`) : ''}
              ${!isGuest() ? `<button class="btn-sm" onclick="RoomAdvisor.openAccountModal()">切换账号测试</button>` : `<button class="btn-sm btn-primary" onclick="RoomAdvisor.openLoginModal()">登录 CXY / CJJ</button>`}
            </div>
          </div>
          <p>同时兼容「GitHub 私有云双人同步」与「同设备双账号本地数据」：自动拆解共识与分歧，严守双方锁定约束并集底线，输出天琴海 28F 专属折中方案。</p>
          ${renderPlanTabs()}
        </div>

        ${renderReadonlyBanner()}
        ${renderSyncNudgeBanner()}
        ${renderConvergenceMeter()}

        ${(!cmp.cxy.wrap.hasData || !cmp.cjj.wrap.hasData) ? `
          <div class="insp-alert" style="margin-bottom:16px">
            <span>提示：${!cmp.cxy.wrap.hasData && !cmp.cjj.wrap.hasData ? 'CXY 与 CJJ 均尚未完成偏好测试' : (!cmp.cxy.wrap.hasData ? '尚未检测到 CXY 的测试数据' : '尚未检测到 CJJ 的测试数据')}。可在右上角切换账号在本机完成测试，或配置 GitHub PAT 拉取另一位的云端记录。</span>
            <button class="btn-xs btn-primary" onclick="RoomAdvisor.openAccountModal()">切换账号 / 配置同步</button>
          </div>` : ''}

        <h2>1. 双方进度与偏好概览</h2>
        <div class="couple-progress-grid">
          ${renderUserCard('CXY', cmp.cxy)}
          ${renderUserCard('CJJ', cmp.cjj)}
        </div>

        <div class="couple-union-bar">
          <strong>🔒 双人共同底线（双方「必须保留」约束的并集，任一方锁定均严格遵守）</strong>
          <div class="adv-inline">
            ${cmp.unionLockedList.length
              ? cmp.unionLockedList.map(item => `<span class="pill pill-green">🔒 ${esc(item.label.split('（')[0])}（${item.lockedBy.join(' + ')}）</span>`).join('')
              : `<span style="font-size:13px;color:#425045">双方当前未锁定硬性保留约束。</span>`}
          </div>
        </div>

        <h2>2. 审美共识区（共同喜欢 · 直接落地）</h2>
        ${cmp.consensus.length ? `
          <div class="couple-consensus-grid">
            ${cmp.consensus.map(item => `
              <div class="couple-consensus-card">
                <div class="adv-inline" style="justify-content:space-between">
                  <strong>✓ ${esc(item.dim)}</strong>
                  <span class="pill pill-green">方向一致</span>
                </div>
                <p><strong>共同倾向：</strong>${esc(item.choice)}</p>
                <p>${esc(item.tip)}</p>
              </div>`).join('')}
          </div>
        ` : `
          <div class="panel">
            <strong>暂无可对齐的共同偏好项</strong>
            <p>当 CXY 与 CJJ 双方均完成单变量对比测试（或对灵感元素点赞）后，所有方向一致的审美维度会自动汇聚于此。</p>
          </div>`}

        <h2>3. 审美分歧与天琴海空间折中建议（冲突区）</h2>
        ${cmp.conflicts.length ? `
          <div class="couple-conflict-list">
            ${cmp.conflicts.map(cf => `
              <div class="couple-conflict-card">
                <div class="adv-inline" style="justify-content:space-between">
                  <strong>⚖️ ${esc(cf.dim)}存在分歧</strong>
                  <span class="pill pill-warn">天琴海 28F 折中建议</span>
                </div>
                <div class="couple-conflict-vs">
                  <div class="couple-side-box">
                    <span class="pill pill-green" style="margin-bottom:4px">CXY 选择</span>
                    <div>${esc(cf.cxyChoice)}</div>
                  </div>
                  <div style="text-align:center;font-weight:700;color:var(--adv-terra)">VS</div>
                  <div class="couple-side-box">
                    <span class="pill pill-terra" style="margin-bottom:4px">CJJ 选择</span>
                    <div>${esc(cf.cjjChoice)}</div>
                  </div>
                </div>
                <div class="couple-compromise-box">
                  <strong>折中落地方案：</strong>${esc(cf.compromise)}
                </div>
              </div>`).join('')}
          </div>
        ` : `
          <div class="panel">
            <strong>当前未检测到明显审美冲突</strong>
            <p>${cmp.cxy.wrap.hasData && cmp.cjj.wrap.hasData ? '双方已完成的测试维度基本一致或互补，可直接按下方 Top-4 综合推荐落地。' : '待双方分别完成 6 组单变量测试后，此处将逐项拆解相反维度并给出针对天琴海 28F 灰砖空间的折中方案。'}</p>
          </div>`}

        <h2>4. 双人综合推荐风格 Top-4 评分表</h2>
        <div class="plan-table-wrap">
          <table class="plan-table">
            <thead>
              <tr>
                <th>排名与风格</th>
                <th>CXY 匹配度 %</th>
                <th>CJJ 匹配度 %</th>
                <th>双人综合分 %</th>
                <th>现状适配度 %</th>
                <th>改造量</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              ${cmp.top4.map((row, idx) => `
                <tr>
                  <td>
                    <strong>#${idx + 1} ${esc(row.name)}</strong>
                    ${idx === 0 ? `<div><span class="pill pill-green" style="margin-top:4px">双人最佳折中</span></div>` : ''}
                  </td>
                  <td>
                    <div class="score-bar">
                      <span class="score-track"><i style="width:${row.cxyScore}%"></i></span>
                      <span>${row.cxyScore}%</span>
                    </div>
                  </td>
                  <td>
                    <div class="score-bar">
                      <span class="score-track"><i style="width:${row.cjjScore}%"></i></span>
                      <span>${row.cjjScore}%</span>
                    </div>
                  </td>
                  <td>
                    <div class="score-bar">
                      <span class="score-track fit"><i style="width:${row.coupleScore}%"></i></span>
                      <strong>${row.coupleScore}%</strong>
                    </div>
                  </td>
                  <td>
                    <div class="score-bar">
                      <span class="score-track fit"><i style="width:${row.realityFit}%"></i></span>
                      <span>${row.realityFit}%</span>
                    </div>
                  </td>
                  <td><span class="pill ${row.effort === '极低' || row.effort === '低' ? 'pill-green' : row.effort === '中' ? 'pill-warn' : 'pill-danger'}">${row.effort}</span></td>
                  <td>
                    <div class="adv-inline">
                      <button class="btn-xs" onclick="detail(${row.id})">详情</button>
                      <button class="btn-xs" onclick="compare(${row.id}, ${idx === 0 && top2 ? top2.id : top1.id})">对比</button>
                    </div>
                  </td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>

        <h2>5. 双人折中落地方案（严格严守双方锁定底线）</h2>
        <div class="couple-tier-grid">
          <div class="tier-card">
            <span class="pill pill-green">双人折中 · 轻改版（100% 可逆纯软装）</span>
            <h3>以「${esc(top1.name)}」为底，零硬装拆改</h3>
            <p style="font-size:13px">严格遵守${cmp.lockGrayTile ? '「保留浅灰亮面地砖、绝不砸砖」' : '结构安全底线'}${cmp.lockNoCold ? '与「拒绝 5000K+ 冷白光」' : ''}，纯靠家具、织物与灯具达成双人共识。</p>
            <ul>
              <li><strong>地面与灰砖过渡：</strong>${cmp.lockGrayTile ? '完整保留天琴海 28F 原有浅灰亮面地砖；' : ''}${warmthConflict ? '沙发核心区铺 ≤8mm 可机洗薄款低绒米白地毯（兼顾柔化反光与扫地机越障），侧角搭复古单椅提暖。' : '采用浅色低绒地毯或暖木家具中和亮面灰砖反光，保持阳台扫地机通道畅通。'}</li>
              <li><strong>木色与沙发组合：</strong>${woodConflict ? '大件柜体/主体走浅暖木与奶油布艺保通透，茶几与单椅用胡桃深木点缀提质感；' : '主家具木色按双方共识统一选材；'}${sofaConflict ? '主沙发选奶油布艺圆润款保证松弛坐感，配一把焦糖皮单椅/脚凳满足复古皮质偏好。' : '主沙发沿用双方认可的材质与轮廓。'}</li>
              <li><strong>双人折中照明：</strong>${lightConflict ? '客厅主灯选 3000–3500K 可调色温防眩光灯（日常 3500K 明亮通透，晚间观影一键切 3000K + 2700K 落地灯/电视背光）。' : '客厅统一 3000–3500K 防眩光漫反射主灯，晚间配合 2700K 氛围落地灯，彻底杜绝冷白眩光。'}</li>
            </ul>
          </div>

          <div class="tier-card recommended">
            <span class="pill pill-terra">双人折中 · 均衡版（推荐主力落地）</span>
            <h3>软装组合 + 2.64m 电视墙与墙面轻升级</h3>
            <p style="font-size:13px">在轻改版基础上叠加低造价、高完成度的局部轻硬装，兼顾双方审美诉求与长期耐看度。</p>
            <ul>
              <li><strong>包含双人轻改版全部可逆软装与约束底线</strong>，${cmp.lockGrayTile ? '严禁砸砖换木地板。' : '控制地面改动成本。'}</li>
              <li><strong>墙面与采光调和：</strong>客厅通刷暖白 / 燕麦浅米哑光漆，降低亮面灰砖反光同时让浅木与胡桃木都显高级。</li>
              <li><strong>2.64m 西墙 85″ 电视折中做法：</strong>${tvConflict ? '采用一字型简洁悬空低柜留足呼吸感，并在电视一侧做 45–60cm 窄幅胡桃木装饰侧板 + 暗藏洗墙灯带，顺势隐藏右墙接线。' : '按双方一致偏好配置一字型悬空电视柜（居中预留 85 英寸电视与右墙理线空间）。'}</li>
              <li><strong>观影/日常双模式灯光：</strong>电视背后预留 2700K 柔和漫反射背光灯带，配合书房 3500K 先试方案与卧室 2700–3000K 暖光。</li>
            </ul>
          </div>
        </div>
      </section>`;
  }

  function renderSingleUserPlanView(targetUserId, editable) {
    const targetWrap = getUserStateForCompare(targetUserId);
    const targetState = targetWrap.state;
    const rec = computeRecommendations(targetState, { builtinOnly: targetUserId !== currentUser });
    const p1 = rec.primary;
    const p2 = rec.secondary;
    const lockGray = targetState.constraints.grayTile.status === 'lock';
    const userLabel = USERS[targetUserId] ? USERS[targetUserId].displayName : targetUserId;

    return `
      <section class="adv-section">
        <div class="adv-head">
          <div class="eyebrow">PERSONALIZED PLAN &nbsp; / &nbsp; MODULE 04</div>
          <div class="row">
            <h1>${editable ? '我的装修方案' : `${esc(targetUserId)} 的装修方案（只读）`}</h1>
            <div class="adv-inline">
              <button class="btn-sm btn-accent" onclick="RoomAdvisor.openDesignerBriefModal('balanced')">📋 生成人工设计师移交简报</button>
              ${editable ? `<button class="btn-sm" onclick="RoomAdvisor.openCustomStyleModal()">基于当前偏好新建个人风格</button>` : ''}
              ${editable ? `<button class="btn-sm" onclick="RoomAdvisor.setQuizScope('mine');go('quiz')">调整约束或重测</button>` : ''}
            </div>
          </div>
          <p>${editable
            ? '严格先排除违反保留条件的做法，再结合你的灵感拆解与 8 组写实单变量测试结果实时重算（全部依据可追溯，优先可逆软装与少改动）。'
            : `当前正在只读查看 ${esc(userLabel)} 的个人方案（数据源：${esc(targetWrap.source)}）。`}</p>
          ${renderPlanTabs()}
        </div>

        ${renderReadonlyBanner()}
        ${renderConvergenceMeter()}

        ${rec.excludedPractices.length ? `
          <div class="excl-strip">
            <strong>已按「🔒 必须保留」条件自动排除的冲突做法</strong>
            <ul>${rec.excludedPractices.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
          </div>` : ''}

        ${(() => {
          const abMapUser = {};
          ((targetState.abTest && targetState.abTest.answers) || []).forEach(a => { abMapUser[a.qId] = a.choice; });
          const cAnsUser = (targetState.abTest && targetState.abTest.conflictAnswers) || [];
          const swipeCountUser = getValidSwipeCount(targetState);
          const followups = [];
          if (lockGray && cAnsUser.includes('wood_floor_feel')) {
            followups.push('<strong>木地板脚感 vs 保留浅灰地砖：</strong>已勾选偏好木地板脚感但锁定灰砖 → 轻改/均衡版已严禁砸砖，改用大块 ≤8mm 低绒地毯（兼容阳台扫地机）+ 胡桃木/暖木家具补偿温润脚感；仅「理想版」单列铺木地板对门底高度与预算的代价。');
          }
          if (abMapUser.wood === 'both') {
            followups.push('<strong>木色仍可进一步收窄（当前选「浅橡木与胡桃深木都喜欢」）：</strong>推荐按「大件柜体/主体走浅暖木或奶油白保通透，茶几与电视墙侧板用胡桃深木压住灰砖」落地。');
          }
          if (abMapUser.density === 'both') {
            followups.push('<strong>陈设密度仍可进一步收窄（当前选「极简留白与复古混搭都喜欢」）：</strong>推荐「电视墙与主通道留白、沙发侧角与边柜集中摆画/落地灯/绿植」折中布局。');
          }
          if (Object.keys(abMapUser).length < AB_QUESTIONS.length && swipeCountUser > 0) {
            followups.push(`<strong>快刷已校准 ${swipeCountUser} 张，建议补答 8 组天琴海单变量精准对比：</strong>尤其建议明确「2.64m 西墙悬空柜 vs 护墙侧板」「奶油布艺圆润沙发 vs 低背意式轮廓」「3000K vs 3500K 傍晚主色温」，避免纯靠多风格混刷留下互斥细节。`);
          }
          if (!targetState.constraints.wallStructure || targetState.constraints.wallStructure.status !== 'lock') {
            followups.push('<strong>结构底线待统一锁定：</strong>建议在「偏好测试」中将「200mm 剪力墙 / 100mm 轻质墙」设为 🔒 必须保留，与项目硬装底线保持一致。');
          }
          return followups.length ? `
            <div class="conv-followup-strip">
              <strong>🧭 当前待收敛细节与折中落地提示</strong>
              <ul>${followups.map(item => `<li>${item}</li>`).join('')}</ul>
            </div>` : '';
        })()}

        ${rec.recentTrace.length ? `
          <div class="panel">
            <strong>可追溯偏好来源（最近 ${rec.recentTrace.length} 条有效交互）</strong>
            <p>${rec.recentTrace.map(t => `<span class="pill" style="margin:3px 4px 3px 0">${esc(t.text)}</span>`).join('')}</p>
          </div>` : `
          <div class="panel">
            <strong>当前为天琴海 28F 现状基线推荐</strong>
            <p>你尚未对灵感元素打分或完成单变量对比，当前按现状适配度与极低改动量排序。前往 <button class="link" style="padding:0" onclick="go('inspire')">我的灵感</button> 或 <button class="link" style="padding:0" onclick="go('quiz')">偏好测试</button> 做任意选择，下方排名与建议将立即动态重算。</p>
          </div>`}

        <h2>动态双维风格推荐表（Top-5 · 含自定义风格）</h2>
        <div class="plan-table-wrap">
          <table class="plan-table">
            <thead>
              <tr>
                <th>排名与风格</th>
                <th>审美匹配度</th>
                <th>现状适配度</th>
                <th>改造量</th>
                <th>可追溯喜欢依据</th>
                <th>需替换或放弃的元素</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              ${rec.top5.map((row, idx) => `
                <tr>
                  <td>
                    <strong>#${idx + 1} ${esc(row.name)}</strong>
                    ${row.isCustom ? `<div><span class="pill pill-terra" style="margin-top:4px">自定义风格</span></div>` : ''}
                  </td>
                  <td>
                    <div class="score-bar">
                      <span class="score-track"><i style="width:${row.aestheticScore}%"></i></span>
                      <span>${row.aestheticScore}%</span>
                    </div>
                  </td>
                  <td>
                    <div class="score-bar">
                      <span class="score-track fit"><i style="width:${row.realityFit}%"></i></span>
                      <span>${row.realityFit}%</span>
                    </div>
                  </td>
                  <td><span class="pill ${row.effort === '极低' || row.effort === '低' ? 'pill-green' : row.effort === '中' ? 'pill-warn' : 'pill-danger'}">${row.effort}</span></td>
                  <td>${row.reasons.map(r => `<div>• ${esc(r)}</div>`).join('')}</td>
                  <td>${row.replaceItems.map(r => `<div>• ${esc(r)}</div>`).join('')}</td>
                  <td>
                    <div class="adv-inline">
                      <button class="btn-xs" onclick="detail(${row.id})">详情</button>
                      <button class="btn-xs" onclick="compare(${row.id}, ${idx === 0 && p2 ? p2.id : p1.id})">对比</button>
                    </div>
                  </td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>

        <div class="adv-grid-2">
          <div class="adv-box">
            <span class="pill pill-green" style="margin-bottom:6px">首选方案 · #1</span>
            <h3>${esc(p1.name)}</h3>
            <p style="font-size:13px;margin:6px 0">${esc(S[p1.id][3])}</p>
            <p style="font-size:13px;margin:6px 0"><strong>喜欢依据：</strong>${esc(p1.reasons.join('；'))}</p>
            <p style="font-size:13px;margin:6px 0"><strong>可保留项：</strong>${lockGray ? '现有浅灰亮面地砖、既有墙体结构与既有水电/吊顶' : '既有墙体结构与主体框架'}</p>
            <p style="font-size:13px;margin:6px 0"><strong>替换/放弃：</strong>${esc(p1.replaceItems.join('；'))}</p>
            <div class="adv-inline" style="margin-top:10px">
              <button class="btn-xs btn-primary" onclick="detail(${p1.id})">查看完整风格图鉴</button>
              ${p2 ? `<button class="btn-xs" onclick="compare(${p1.id},${p2.id})">与备选 #2 两两对比</button>` : ''}
            </div>
          </div>

          ${p2 ? `
            <div class="adv-box">
              <span class="pill pill-terra" style="margin-bottom:6px">备选方案 · #2</span>
              <h3>${esc(p2.name)}</h3>
              <p style="font-size:13px;margin:6px 0">${esc(S[p2.id][3])}</p>
              <p style="font-size:13px;margin:6px 0"><strong>喜欢依据：</strong>${esc(p2.reasons.join('；'))}</p>
              <p style="font-size:13px;margin:6px 0"><strong>与首选互补点：</strong>可在「两两对比」中并排查看配色、木色与家具轮廓差异，或混合提取元素新建个人风格。</p>
              <p style="font-size:13px;margin:6px 0"><strong>替换/放弃：</strong>${esc(p2.replaceItems.join('；'))}</p>
              <div class="adv-inline" style="margin-top:10px">
                <button class="btn-xs" onclick="detail(${p2.id})">查看风格详情</button>
                <button class="btn-xs" onclick="compare(${p1.id},${p2.id})">与首选并排对比</button>
              </div>
            </div>` : ''}
        </div>

        <h2>三套实施方案（按改动量梯度）</h2>
        <div class="tier-grid">
          <div class="tier-card">
            <span class="pill pill-green">轻改版 · 极低改动（100% 可逆）</span>
            <h3>纯软装落地</h3>
            <p style="font-size:13px">不敲砖、不动墙、不动吊顶，仅通过可逆软装与灯具建立「${esc(p1.name)}」氛围。</p>
            <ul>
              <li><strong>地面过渡：</strong>保留原有浅灰亮面地砖，沙发区铺浅米白低绒地毯（预留扫地机越障余量），中和亮面冷感。</li>
              <li><strong>主力家具：</strong>按首选方向配置主沙发、胡桃木/浅橡木茶几与一字型成品低柜。</li>
              <li><strong>窗帘与画：</strong>暖白亚麻透光纱帘 + 低饱和挂画，拉高空间暖度。</li>
              <li><strong>照明优化：</strong>客厅 3000–3500K 防眩光吸顶/落地灯，晚间加 2700K 氛围落地灯。</li>
            </ul>
          </div>

          <div class="tier-card recommended">
            <span class="pill pill-terra">均衡版 · 推荐主力</span>
            <h3>软装 + 局部轻硬装升级</h3>
            <p style="font-size:13px">在保留灰砖与结构墙的前提下，用小范围墙面与电视墙升级大幅提升完成度。</p>
            <ul>
              <li><strong>包含轻改版全部可逆软装与照明策略</strong>，绝不要求砸砖换地板。</li>
              <li><strong>墙面调色：</strong>局部或客厅通刷暖白 / 燕麦浅米灰低光泽哑光漆，柔和亮面砖反射。</li>
              <li><strong>电视墙定制：</strong>2.64m 客厅西墙做简洁悬空电视柜 + 局部暖木装饰侧板，隐藏右墙理线。</li>
              <li><strong>观影/游戏背光：</strong>电视背后加装 2700K 柔和漫反射背光灯带，避免暗环境屏幕眩光。</li>
            </ul>
          </div>

          <div class="tier-card">
            <span class="pill pill-warn">理想版 · 完整风格参考</span>
            <h3>100% 还原参考图所需改动</h3>
            <p style="font-size:13px">列出完全还原参考图所需的额外硬装工程与冲突风险（仅供知情参考，非必做）。</p>
            <ul>
              ${lockGray
                ? `<li style="color:var(--adv-danger-ink)"><strong>⚠ 与当前「保留浅灰地砖」冲突：</strong>若强行追求全屋木地板脚感，需砸砖找平或通铺锁扣地板（影响门底高度与预算，不建议列为必做）。</li>`
                : `<li><strong>地面更换：</strong>可评估通铺温润实木复合地板以强化木感统一性。</li>`}
              <li><strong>吊顶与隐藏灯槽：</strong>若需完全无主灯洗墙与齐平柜门，需局部改造吊顶并重排灯位电路。</li>
              <li><strong>定制整墙木作：</strong>定制满墙木饰面或格栅收纳柜，工期与造价显著高于均衡版。</li>
            </ul>
          </div>
        </div>

        <div class="verify-box">
          <h3>待现场核实项（开工/下单前必查）</h3>
          <ul>
            <li><strong>亮面灰砖反光实测：</strong>晚间在客厅 3000–3500K 灯光下实测浅灰亮面地砖的眩光角度，确认地毯覆盖范围与漫反射灯位。</li>
            <li><strong>2.64m 客厅西墙 75″ / 85″ 电视比例与右墙接线：</strong>现场贴美纹纸复核 85 英寸电视上墙高度、观影视距及右墙弱电/电源预埋位置。</li>
            <li><strong>自然采光对木色显色影响：</strong>将胡桃木与浅橡木小样平放于客厅灰砖旁，分别在白天自然光与晚间 3200K 灯光下核对冷暖平衡。</li>
            <li><strong>其他硬装可改范围与预算上限：</strong>待确认墙面改色、悬空柜定做与封闭阳台水电/门轨余量的最终预算边界。</li>
          </ul>
        </div>
      </section>`;
  }

  function renderPlanView() {
    if (planTab === 'couple') {
      return renderCoupleCompareView();
    }
    const { selfId, peerId } = getScopeMeta();
    if (planTab === 'peer') {
      return renderSingleUserPlanView(peerId, false);
    }
    return renderSingleUserPlanView(selfId, !isGuest());
  }

  // ==================== 新建个人风格弹窗 ====================
  function openCustomStyleModal(fromItemId) {
    if (!requireLoginForEdit('新建个人风格')) return;
    const item = fromItemId ? state.inspirations.find(x => x.id === fromItemId) : null;
    const rec = computeRecommendations();
    const baseStyle = item && item.matchedStyles && item.matchedStyles[0]
      ? S[item.matchedStyles[0].id]
      : S[rec.primary.id];
    const baseIds = item && item.matchedStyles && item.matchedStyles.length
      ? item.matchedStyles.map(m => m.id)
      : [rec.primary.id, rec.secondary ? rec.secondary.id : 1];

    const defaultName = item ? `${baseStyle[0].replace(/风$/, '')}灰砖混搭` : '现代中古灰砖混搭';
    const defaultPal = (item && item.palette && item.palette.length >= 3)
      ? item.palette.slice(0, 3).map(h => h.replace(/^#/, '')).join(' ')
      : baseStyle[8];
    const defaultColors = item && item.elements.color ? item.elements.color.value : baseStyle[4];
    const defaultMats = item && item.elements.material ? item.elements.material.value : baseStyle[5];
    const defaultFurn = item && item.elements.furniture ? item.elements.furniture.value : baseStyle[6];

    modal('新建可命名的个人风格', `
      <div class="adv-modal-body">
        <p style="font-size:13px;margin-bottom:12px">保存后将立即进入「风格图鉴 · 自定义」分组，并可在「两两对比」中与原有 20 种风格并排比较（仅存本地私有存储）。</p>
        <div class="adv-field">
          <label>个人风格名称</label>
          <input id="cs-name" class="adv-input" value="${esc(defaultName)}" placeholder="如：现代中古灰砖混搭">
        </div>
        <div class="adv-field">
          <label>一句话定位</label>
          <input id="cs-tagline" class="adv-input" value="保留浅灰亮面地砖，用胡桃木家具与暖光柔化空间">
        </div>
        <div class="adv-field">
          <label>核心配色</label>
          <input id="cs-colors" class="adv-input" value="${esc(defaultColors)}">
        </div>
        <div class="adv-field">
          <label>常用材质</label>
          <input id="cs-materials" class="adv-input" value="${esc(defaultMats)}">
        </div>
        <div class="adv-field">
          <label>家具形态</label>
          <input id="cs-furniture" class="adv-input" value="${esc(defaultFurn)}">
        </div>
        <div class="adv-field">
          <label>看图识别 / 落地重点</label>
          <input id="cs-lookfor" class="adv-input" value="以现有浅灰亮面地砖为底，靠胡桃木茶几/边柜、浅色低绒地毯与 3000–3500K 暖光建立温润松弛感。">
        </div>
        <div class="adv-field">
          <label>代表色卡（3 个十六进制色值，空格分隔）</label>
          <input id="cs-pal" class="adv-input" value="${esc(defaultPal)}">
        </div>
        <div class="adv-inline" style="justify-content:flex-end;margin-top:14px">
          <button class="soft" onclick="dlg.close()">取消</button>
          <button class="solid" onclick="RoomAdvisor.saveCustomStyle('${fromItemId || ''}', '${baseIds.join(',')}')">保存个人风格并并入图鉴</button>
        </div>
      </div>`);
  }

  function saveCustomStyle(fromItemId, baseIdsStr) {
    if (!requireLoginForEdit('保存个人风格')) return;
    const name = (document.getElementById('cs-name').value || '').trim();
    if (!name) { toast('请填写个人风格名称'); return; }
    const item = fromItemId ? state.inspirations.find(x => x.id === fromItemId) : null;
    const palRaw = (document.getElementById('cs-pal').value || 'e6e1d9 bd773e 69402c').trim().split(/\s+/).map(s => s.replace(/^#/, '')).filter(s => /^[0-9a-fA-F]{3,6}$/.test(s));
    const cs = {
      id: uid('cs'),
      name,
      group: '混搭',
      tagline: (document.getElementById('cs-tagline').value || '').trim(),
      colorsText: (document.getElementById('cs-colors').value || '').trim(),
      materialsText: (document.getElementById('cs-materials').value || '').trim(),
      furnitureText: (document.getElementById('cs-furniture').value || '').trim(),
      lookForText: (document.getElementById('cs-lookfor').value || '').trim(),
      paletteHex: palRaw.length >= 3 ? palRaw.slice(0, 3) : ['e6e1d9', 'bd773e', '69402c'],
      baseStyleIds: (baseIdsStr || '5,1,3').split(',').map(Number).filter(n => n >= 1 && n <= BUILTIN_COUNT),
      coverDataUrl: item && item.imageDataUrl ? item.imageDataUrl : '',
      traits: { warmth: 'warm', wood: 'dark', sofa: 'fabric_round', decor: 'moderate', lightTemp: 'warm', grayTileFit: 94, effort: '极低', needsWoodFloor: false }
    };
    state.customStyles.push(cs);
    const origDlgClose = dlg.onclose;
    dlg.onclose = () => {
      dlg.classList.remove('adv-dialog-wide');
      if (origDlgClose) origDlgClose();
    };
    syncCustomStylesToAtlas();
    saveState();
    dlg.close();
    toast(`已创建个人风格「${name}」，已同步至风格图鉴与两两对比`);
    group = '自定义';
    go('home');
  }

  function deleteCustomStyle(atlasId) {
    if (!requireLoginForEdit('删除自定义风格')) return;
    const idx = state.customStyles.findIndex(c => c.atlasId === atlasId);
    if (idx < 0) return;
    const nm = state.customStyles[idx].name;
    if (!confirm(`确定删除自定义风格「${nm}」吗？`)) return;
    state.customStyles.splice(idx, 1);
    const origDlgClose = dlg.onclose;
    dlg.onclose = () => {
      dlg.classList.remove('adv-dialog-wide');
      if (origDlgClose) origDlgClose();
    };
    syncCustomStylesToAtlas();
    saveState();
    toast(`已删除自定义风格「${nm}」`);
    group = '全部';
    go('home');
  }

  // ==================== 登录 / 账号与云同步弹窗 ====================
  function renderAuthGate(targetMode) {
    const modeLabel = targetMode === 'inspire' ? '我的灵感' : targetMode === 'quiz' ? '偏好测试' : targetMode === 'swipe' ? '快刷训练' : '我的方案';
    return `
      <section class="adv-section">
        <div class="adv-gate-box">
          <div class="eyebrow">PRIVATE WORKSPACE &nbsp; / &nbsp; CXY · CJJ</div>
          <h2>请先登录以进入「${esc(modeLabel)}」</h2>
          <p>公开的 20 种客厅风格图鉴与两两对比无需登录即可自由浏览；进入个人灵感、偏好测试与双人对比方案前，请先选择 <strong>CXY</strong> 或 <strong>CJJ</strong> 账号登录（两套数据严格隔离，支持跨设备私有云同步）。</p>
          <div class="adv-inline" style="justify-content:center">
            <button class="solid" onclick="RoomAdvisor.openLoginModal('${esc(targetMode)}')">选择 CXY / CJJ 立即登录</button>
            <button class="soft" onclick="go('home')">继续浏览 20 种公开图鉴</button>
          </div>
        </div>
      </section>`;
  }

  function getLocalSummary(userId) {
    const st = userId === currentUser ? state : loadUserStateFromLocal(userId);
    const insp = (st.inspirations || []).length;
    const ab = ((st.abTest && st.abTest.answers) || []).length;
    return `灵感 ${insp} 条 · 测试 ${ab}/${AB_QUESTIONS.length}`;
  }

  function openLoginModal(targetMode, errMsg) {
    if (targetMode) pendingTargetMode = targetMode;
    const picked = USERS[modalSelectedUser] ? modalSelectedUser : 'CXY';
    modalSelectedUser = picked;

    modal('登录居间 · 选择个人账号', `
      <div class="adv-modal-body">
        <p style="font-size:13px;margin-bottom:8px">点击选择 <strong>CXY</strong> 或 <strong>CJJ</strong>，并输入对应访问密码登录。</p>
        <div class="auth-user-cards">
          ${USER_IDS.map(u => `
            <button type="button" class="auth-user-card ${picked === u ? 'selected' : ''}" data-auth-user="${u}" onclick="RoomAdvisor.selectModalUser('${u}', 'login')">
              <strong>${esc(USERS[u].displayName)} ${picked === u ? '<span class="pill pill-green">已选</span>' : ''}</strong>
              <small>账号：${u} · ${esc(getLocalSummary(u))}</small>
            </button>`).join('')}
        </div>
        <div class="adv-field">
          <label for="auth-pwd-input">输入 ${esc(picked)} 的密码</label>
          <input id="auth-pwd-input" class="adv-input" type="password" placeholder="请输入访问密码" onkeydown="if(event.key==='Enter'){event.preventDefault();RoomAdvisor.submitLogin('login');}">
        </div>
        ${errMsg ? `<div id="auth-err-box" class="auth-error">${esc(errMsg)}</div>` : `<div id="auth-err-box" class="auth-error" style="display:none"></div>`}
        <div class="adv-inline" style="justify-content:flex-end;margin-top:14px">
          <button class="soft" onclick="dlg.close()">暂不登录（继续浏览图鉴）</button>
          <button class="solid" id="auth-submit-btn" onclick="RoomAdvisor.submitLogin('login')">确认登录 ${esc(picked)}</button>
        </div>
      </div>`);
    setTimeout(() => {
      const inp = document.getElementById('auth-pwd-input');
      if (inp) inp.focus();
    }, 30);
  }

  function openAccountModal(errMsg) {
    const picked = USERS[modalSelectedUser] ? modalSelectedUser : (currentUser || 'CXY');
    modalSelectedUser = picked;
    const pat = getPAT();
    const syncInfo = getSyncBadgeInfo();

    modal('账号切换与 GitHub 私有云同步', `
      <div class="adv-modal-body">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px">
          <span style="font-size:13px;color:var(--adv-muted)">
            当前登录：${currentUser ? `<strong>${esc(USERS[currentUser].displayName)}</strong>` : '<strong>未登录（访客）</strong>'}
          </span>
          ${currentUser ? `<button class="btn-xs btn-danger" onclick="RoomAdvisor.logout()">退出登录</button>` : ''}
        </div>

        <div class="auth-user-cards">
          ${USER_IDS.map(u => `
            <button type="button" class="auth-user-card ${picked === u ? 'selected' : ''}" data-auth-user="${u}" onclick="RoomAdvisor.selectModalUser('${u}', 'account')">
              <strong>
                ${esc(USERS[u].displayName)}
                ${currentUser === u ? '<span class="pill pill-green">当前</span>' : (picked === u ? '<span class="pill pill-terra">将切换</span>' : '')}
              </strong>
              <small>本地：${esc(getLocalSummary(u))}</small>
            </button>`).join('')}
        </div>

        ${picked !== currentUser ? `
          <div class="adv-field">
            <label for="auth-pwd-input">输入 ${esc(picked)} 的密码以登录 / 切换</label>
            <div class="adv-inline" style="flex-wrap:nowrap">
              <input id="auth-pwd-input" class="adv-input" type="password" placeholder="请输入访问密码" onkeydown="if(event.key==='Enter'){event.preventDefault();RoomAdvisor.submitLogin('account');}">
              <button class="solid" id="auth-submit-btn" style="flex-shrink:0" onclick="RoomAdvisor.submitLogin('account')">登录 ${esc(picked)}</button>
            </div>
          </div>
          ${errMsg ? `<div id="auth-err-box" class="auth-error">${esc(errMsg)}</div>` : `<div id="auth-err-box" class="auth-error" style="display:none"></div>`}
        ` : ''}

        <div class="sync-card">
          <h4>☁️ GitHub 私有仓库双向云同步</h4>
          <div class="sync-status-bar">
            <span>状态：<strong id="sync-modal-status">${esc(syncInfo.fullText)}</strong></span>
            <span class="pill pill-muted">${GH_CONFIG.owner}/${GH_CONFIG.repo} (${GH_CONFIG.branch})</span>
          </div>
          <div style="font-size:12px;color:var(--adv-muted);margin-bottom:10px">
            云端路径：<code>users/CXY.json</code> 与 <code>users/CJJ.json</code>（登录或切换时自动拉取本人并只读拉取另一位数据；任意变更后 1.8 秒防抖自动回写）
          </div>
          <div class="adv-field">
            <label for="gh-pat-input">Fine-grained PAT（仅存于当前浏览器 localStorage，绝不写入代码）</label>
            <input id="gh-pat-input" class="adv-input" type="password" value="${esc(pat)}" placeholder="github_pat_...（新设备首次粘贴一次即可）">
          </div>
          <div class="adv-inline" style="margin-bottom:10px">
            <button class="btn-sm btn-primary" onclick="RoomAdvisor.savePATAndSync()">保存密钥并立即同步</button>
            ${pat ? `<button class="btn-sm" onclick="RoomAdvisor.syncNow()">⬇ 立即拉取</button>` : ''}
            ${pat && currentUser ? `<button class="btn-sm" onclick="RoomAdvisor.pushNow()">⬆ 立即推送</button>` : ''}
            ${pat ? `<button class="btn-sm btn-danger" onclick="RoomAdvisor.clearPAT()">一键清除本机密钥</button>` : ''}
          </div>
          <details ${!pat ? 'open' : ''}>
            <summary style="font-size:13px;font-weight:600;color:var(--adv-ink)">3 步获取专用同步密钥（Fine-grained PAT）</summary>
            <ol class="sync-steps">
              <li>打开 GitHub 创建页：<a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener noreferrer">https://github.com/settings/personal-access-tokens/new ↗</a></li>
              <li>在 <strong>Repository access</strong> 选择 <code>Only select repositories</code> → 仅勾选 <code>${GH_CONFIG.repo}</code>。</li>
              <li>展开 <strong>Permissions → Repository permissions</strong>，将 <code>Contents</code> 设为 <code>Read and write</code>，点击 Generate token 后粘贴到上方输入框即可。</li>
            </ol>
          </details>
        </div>
      </div>`);
  }

  function selectModalUser(userId, modalType) {
    if (!USERS[userId]) return;
    modalSelectedUser = userId;
    if (modalType === 'login') openLoginModal(pendingTargetMode);
    else openAccountModal();
  }

  function loginAsUser(userId, rawPwd, modalType) {
    const uidUpper = String(userId || '').trim().toUpperCase();
    const pwdUpper = String(rawPwd || '').trim().toUpperCase();
    if (!USERS[uidUpper] || !pwdUpper || pwdUpper !== uidUpper) {
      const err = `密码错误：账号 ${uidUpper || '未选择'} 校验未通过，请重新输入访问密码。`;
      const errBox = document.getElementById('auth-err-box');
      if (errBox) {
        errBox.textContent = err;
        errBox.style.display = 'block';
      } else if (modalType === 'login') {
        openLoginModal(pendingTargetMode, err);
      } else {
        openAccountModal(err);
      }
      return false;
    }

    clearTimeout(syncDebounceTimer);
    currentUser = uidUpper;
    modalSelectedUser = uidUpper;
    swipeScope = 'mine';
    localStorage.setItem(CURRENT_USER_KEY, currentUser);
    state = loadUserStateFromLocal(currentUser);
    planTab = getUserStateForCompare(otherUserId(currentUser)).hasData ? 'couple' : 'mine';
    expandedIds.clear();
    const origDlgClose = dlg.onclose;
    dlg.onclose = () => {
      dlg.classList.remove('adv-dialog-wide');
      if (origDlgClose) origDlgClose();
    };
    syncCustomStylesToAtlas();
    updateHeaderUserPill();
    dlg.close();

    if (pendingTargetMode) {
      mode = pendingTargetMode;
      pendingTargetMode = '';
    }
    render();
    toast(`已登录 ${USERS[currentUser].displayName}`);

    // 若已配置 PAT，登录后自动从云端拉取本人最新数据 + 只读拉取对方数据
    if (getPAT()) {
      syncFromCloud(currentUser, { notify: false });
    }
    return true;
  }

  function logoutUser() {
    clearTimeout(syncDebounceTimer);
    currentUser = '';
    swipeScope = 'both';
    planTab = 'couple';
    localStorage.removeItem(CURRENT_USER_KEY);
    state = defaultState('');
    expandedIds.clear();
    const origDlgClose = dlg.onclose;
    dlg.onclose = () => {
      dlg.classList.remove('adv-dialog-wide');
      if (origDlgClose) origDlgClose();
    };
    syncCustomStylesToAtlas();
    updateHeaderUserPill();
    dlg.close();
    render();
    toast('已退出登录，当前为访客只读浏览模式');
  }

  // ==================== 一键生成《人工设计师移交简报》 ====================
  let briefTier = 'balanced'; // light | balanced | ideal
  let lastBriefMarkdown = '';

  function buildDesignerBriefMarkdown(tierKey) {
    const tier = tierKey || briefTier || 'balanced';
    const tierLabel = tier === 'light' ? '轻改版（100% 可逆纯软装）' : tier === 'ideal' ? '理想版（完整风格参考，含硬装评估）' : '均衡版（推荐主力：软装 + 局部轻硬装）';
    const cmp = computeCoupleComparison();
    const activeSt = isGuest() ? (cmp.cxy.wrap.hasData ? cmp.cxy.state : cmp.cjj.state) : state;
    const rec = computeRecommendations(activeSt, { builtinOnly: isGuest() });
    const cv = computeConvergence();
    const p1 = rec.primary;
    const p2 = rec.secondary;
    const bothHaveData = cmp.cxy.wrap.hasData && cmp.cjj.wrap.hasData;
    const today = new Date().toISOString().slice(0, 10);
    const curName = currentUser ? USERS[currentUser].displayName : '访客只读视图';

    // 整理 Do / Don't 清单（可追溯至灵感投票 + 8 组写实单变量测试 + 快刷训练）
    const doList = [];
    const dontList = [];

    (activeSt.inspirations || []).forEach(item => {
      if (item.sourceType === '平面图纸' || !item.elements) return;
      Object.values(item.elements).forEach(el => {
        if (!el || !el.vote || el.vote === 'ignore') return;
        const line = `${el.label}：${el.value}（来源：灵感《${item.title}》）`;
        if (el.vote === 'like') doList.push(line);
        else if (el.vote === 'dislike') dontList.push(line);
      });
    });

    const abEffActive = getEffectiveAbChoiceMap(activeSt);
    const abMap = { ...abEffActive.map };
    const swipePairStatus = abEffActive.swipePairStatus;
    const peerIdActive = isGuest() ? 'CJJ' : otherUserId(currentUser || 'CXY');
    const peerAbMap = bothHaveData ? getEffectiveAbChoiceMap(cmp[peerIdActive.toLowerCase()].state).map : {};

    ((activeSt.abTest && activeSt.abTest.answers) || []).forEach(ans => {
      if (ans.choice === 'skip') return;
      const q = AB_QUESTIONS.find(x => x.id === ans.qId);
      if (!q) return;
      const ps = swipePairStatus[q.id] || {};
      const peerCh = peerAbMap[q.id];
      const skipLeftAvoid = ps.left === 'like' || ps.left === 'superlike' || peerCh === 'left';
      const skipRightAvoid = ps.right === 'like' || ps.right === 'superlike' || peerCh === 'right';
      if (ans.choice === 'left') {
        doList.push(`${q.left.label}（来源：写实对比「${q.title.split('·')[1]?.trim() || q.id}」）`);
        if (!skipRightAvoid) dontList.push(`尽量避免：${q.right.label}`);
      } else if (ans.choice === 'right') {
        doList.push(`${q.right.label}（来源：写实对比「${q.title.split('·')[1]?.trim() || q.id}」）`);
        if (!skipLeftAvoid) dontList.push(`尽量避免：${q.left.label}`);
      } else if (ans.choice === 'both') {
        doList.push(`${q.left.label} 与 ${q.right.label} 均可接受（来源：写实对比）`);
      } else if (ans.choice === 'neither') {
        dontList.push(`排除：${q.left.label} / ${q.right.label}（来源：写实对比）`);
      }
    });

    // 若写实单变量未作答，则从快刷训练中的「天琴海灰砖写实 / 28F定制」卡与高频风格簇提炼证据
    const swipeHistoryActive = (activeSt.swipeDeck && Array.isArray(activeSt.swipeDeck.history)) ? activeSt.swipeDeck.history : [];
    const swipeClusterCounts = {};
    swipeHistoryActive.forEach(entry => {
      if (!entry || !entry.action || entry.action === 'skip') return;
      const clusterLabel = entry.sourceLabel || '';
      if (clusterLabel && clusterLabel !== '天琴海灰砖写实' && clusterLabel !== '天琴海28F定制' && !clusterLabel.startsWith('图鉴示例')) {
        if (!swipeClusterCounts[clusterLabel]) swipeClusterCounts[clusterLabel] = { like: 0, dislike: 0 };
        if (entry.action === 'like' || entry.action === 'superlike') swipeClusterCounts[clusterLabel].like += (entry.action === 'superlike' ? 2 : 1);
        else if (entry.action === 'dislike') swipeClusterCounts[clusterLabel].dislike += 1;
      }
    });

    AB_QUESTIONS.forEach(q => {
      if (abEffActive.sources[q.id] === 'ab') return;
      const ps = swipePairStatus[q.id];
      if (!ps) return;
      const peerCh = peerAbMap[q.id];
      const lPos = ps.left === 'like' || ps.left === 'superlike';
      const rPos = ps.right === 'like' || ps.right === 'superlike';
      const lNeg = ps.left === 'dislike';
      const rNeg = ps.right === 'dislike';
      if (lPos && !rPos) {
        doList.push(`${q.left.label}（来源：快刷写实卡右滑喜欢）`);
        if (rNeg && peerCh !== 'right') dontList.push(`尽量避免：${q.right.label}（来源：快刷写实卡左滑排除）`);
      } else if (rPos && !lPos) {
        doList.push(`${q.right.label}（来源：快刷写实卡右滑喜欢）`);
        if (lNeg && peerCh !== 'left') dontList.push(`尽量避免：${q.left.label}（来源：快刷写实卡左滑排除）`);
      } else if (lPos && rPos) {
        doList.push(`${q.left.label} 与 ${q.right.label} 在快刷中均获喜欢（建议按折中或二选一复核）`);
      } else if (lNeg && rNeg) {
        dontList.push(`双方/快刷排除现行两案：${q.left.label} / ${q.right.label}（待补充第 3 种替代小样）`);
      } else if (lNeg && !rNeg && !rPos && peerCh !== 'left') {
        dontList.push(`尽量避免：${q.left.label}（来源：快刷写实卡左滑排除）`);
      } else if (rNeg && !lNeg && !lPos && peerCh !== 'right') {
        dontList.push(`尽量避免：${q.right.label}（来源：快刷写实卡左滑排除）`);
      }
    });

    const likedClusters = Object.entries(swipeClusterCounts)
      .filter(([, c]) => c.like >= 3 && c.like > c.dislike)
      .sort((a, b) => (b[1].like - b[1].dislike) - (a[1].like - a[1].dislike))
      .slice(0, 4);
    likedClusters.forEach(([lbl, c]) => {
      doList.push(`高频右滑方向：${lbl}（喜欢 ${c.like} / 排除 ${c.dislike}）`);
    });
    const dislikedClusters = Object.entries(swipeClusterCounts)
      .filter(([, c]) => c.dislike >= 5 && c.dislike >= c.like * 2)
      .sort((a, b) => b[1].dislike - a[1].dislike)
      .slice(0, 4);
    dislikedClusters.forEach(([lbl, c]) => {
      dontList.push(`高频左滑排雷：${lbl}（排除 ${c.dislike} / 喜欢 ${c.like}）`);
    });

    // 固定排雷硬底线（天琴海 28F 硬性项目底线始终入列，不因旧状态未锁而遗漏）
    dontList.unshift('严禁对 2.64m 西墙 200mm 剪力墙横向开深槽或拆改结构（走线统一走悬空柜/装饰侧板背后或内凹藏线盒）');
    dontList.unshift('严禁 5000K+ 冷白主灯与裸露直射筒灯（防止亮面灰砖产生刺眼眩光；试灯起点客 3000–3500K / 书房 3500K / 卧 2700–3000K）');
    if (cmp.lockGrayTile || (activeSt.constraints && activeSt.constraints.grayTile.status === 'lock')) {
      dontList.unshift('严禁把「砸掉浅灰亮面地砖 / 全屋铺木地板」作为必做硬装项');
    }

    // 6 维元素规范推导
    const cAnsActive = (activeSt.abTest && activeSt.abTest.conflictAnswers) || [];
    const hasWoodFloorFeel = cAnsActive.includes('wood_floor_feel');
    const swipeProfActive = computeSwipeProfile(activeSt);
    const specColor = S[p1.id][4] + (abMap.tqh_wall_color === 'left' ? '（墙面选珍珠暖白低光泽哑光漆，明亮显大）' : abMap.tqh_wall_color === 'right' ? '（墙面选浅暖咖/可可蛋奶哑光漆，压低灰砖反光）' : abMap.tqh_wall_color === 'neither' ? '（墙漆需在珍珠暖白与浅暖咖之间重新现场试刷小样定色）' : '（墙面建议暖白/燕麦哑光漆柔化亮面灰砖）');
    const specWood = abMap.tqh_wood_tone === 'left' ? '中性灰棕木（栖月橡木调，不发红不发黄，白天清爽适配灰砖）' : abMap.tqh_wood_tone === 'right' ? '深胡桃木温润中古调（压住浅灰亮面砖冷感）' : abMap.wood === 'left' ? '浅橡木/白蜡木清爽原木系（可局部点缀深木）' : abMap.wood === 'right' ? '胡桃深木温润中古系（压住浅灰亮面砖）' : '中性灰棕橡木与局部深胡桃木搭配（大柜走中性暖白/栖月橡木，局部点缀胡桃木）';
    const baseMat = S[p1.id][5] + ((abMap.sofa === 'left' || abMap.tqh_sofa_style === 'left') && (p1.id === 6 || p1.id === 2) ? '（结合实测偏好：主体改走棉麻/奶油布艺与暖木，弱化大面积冰冷金属）' : '');
    const specMat = baseMat + (abMap.curtain === 'right' ? '；窗帘选浅咖/焦糖哑光厚绒垂坠感' : '；窗帘选暖白/燕麦棉麻柔光纱 + 哑光米灰遮光帘');
    const specFurn = (abMap.tqh_sofa_style === 'left' ? '奶白/燕麦高脚极简低背布艺沙发（离地 ≥13–15cm 扫地机畅通）' : abMap.tqh_sofa_style === 'right' ? '浅灰米高脚低背布艺 + 阳台侧高脚焦糖中古皮单椅' : abMap.sofa === 'right' ? '焦糖皮质直排沙发' : p1.id === 2 && !abMap.sofa ? '意式低背利落沙发（或奶油布艺圆润款）' : '奶油布艺圆润主沙发') + ' + ' + (abMap.table === 'right' ? '胡桃木外撇细腿中古长几' : abMap.table === 'both' ? '奶白洞石/岩板圆几 + 胡桃木中古边几子母组合（均选高细脚利好扫地机）' : '圆润奶白洞石/岩板低矮圆几');
    const specLight = abMap.tqh_ceiling_light === 'left' ? '保留原装弧角灯槽 + 取消中心吸顶灯，改为防眩筒灯 + 3000K 灯槽/柜底灯 + 钓鱼灯' : abMap.tqh_ceiling_light === 'both' ? '保留原装弧角灯槽 + 3000K 柜底/灯槽暖光为主（主灯改为极简防眩或取消中心吸顶灯二选一）' : abMap.lighting === 'right' ? '客厅 3500K 暖中性防眩光日常主灯 + 局部 2700K 落地灯/观影背光' : abMap.lighting === 'both' ? '可调色温防眩光主灯（日常 3500K 明亮通透，观影切 3000K + 2700K 电视背光）' : '客厅 3000–3200K 暖柔防眩光主灯 + 2700K 观影电视背光';
    const specDecor = abMap.density === 'right'
      ? '复古混搭松弛陈设（挂画/绿植/落地灯/中古摆件集中于角落与边柜）'
      : abMap.density === 'both'
        ? '主视野（电视墙与动线）保持极简留白，沙发侧角/边柜适度叠加挂画、落地灯与绿植（兼顾通透与生活气息）'
        : '极简克制留白（电视墙与动线留白，单幅大画 + 少量绿植）';

    const lockedSummary = (bothHaveData ? cmp.unionLockedList.map(x => `${x.label}（锁定方：${x.lockedBy.join(' + ')}）`) : Object.values(activeSt.constraints || {}).filter(c => c.status === 'lock').map(c => c.label));
    const swipeBasisLine = swipeProfActive.total > 0
      ? `- **快刷盲测样本依据**：已完成 **${swipeProfActive.total}** 张实景盲刷（喜欢 ${swipeProfActive.liked} / 超喜欢 ${swipeProfActive.superliked}${swipeProfActive.styleOk ? ` / 方向对·搭配差 ${swipeProfActive.styleOk}` : ''} / 排除 ${swipeProfActive.disliked}）${likedClusters.length ? `；高频命中：${likedClusters.slice(0, 3).map(([l, c]) => `${l}(${c.like}赞)`).join('、')}` : ''}`
      : null;

    const lines = [
      `# 厦门国贸天琴海 28F 东户 · 客厅风格人工设计师移交简报`,
      ``,
      `- **生成日期**：${today}`,
      `- **导出账号**：${curName}（当前风格收敛度：**${cv.total}%**）`,
      `- **选定改造档位**：**${tierLabel}**`,
      ``,
      `---`,
      ``,
      `## 一、房屋硬装底线与保留边界（不可突破）`,
      `- **项目基础条件**：厦门湖里国贸天琴海 28F 东户，产权约 98㎡ / 套内约 70㎡，客厅开间 **3.175m**，客厅西墙（电视墙）长 **2.64m**（200mm 剪力墙，严禁横向开槽或拆改结构）。`,
      `- **地面现状保留**：现有浅灰亮面地砖保留不砸砖，通过暖木家具、浅色低绒地毯（预留封闭阳台扫地机自动上下水越障余量）与漫反射暖光中和冷感。`,
      hasWoodFloorFeel ? `- **冲突诉求说明**：业主在冲突追问中勾选了「偏好木地板温润脚感」，但同时锁定保留灰砖 → 轻改/均衡版不砸砖，优先以大块 ≤8mm 可机洗低绒地毯与暖木家具补偿脚感；仅在理想版评估通铺木地板代价。` : null,
      `- **灯光色温底线**：坚决拒绝 5000K+ 冷白光与直射眩光；试灯起点为 **客厅 3000–3500K、书房先试 3500K、卧室 2700–3000K**，晚间观影/游戏配 2700K 背光。`,
      `- **固定硬装保留**：保留玄关柜、厨房橱柜、卫生间、现有烟灶、洗碗机、净水器、空调与热水器。`,
      `- **已锁定约束（🔒 必须保留）**：`,
      ...(lockedSummary.length ? lockedSummary.map(s => `  - ${s}`) : ['  - （当前未额外锁定）']),
      ``,
      `## 二、收敛后的风格方向与 6 维元素规范`,
      `- **首选方向**：**${p1.name}**（审美匹配度 ${p1.aestheticScore}% ｜ 现状适配度 ${p1.realityFit}% ｜ 改造量：${p1.effort}）`,
      p2 ? `- **备选方向**：**${p2.name}**（审美匹配度 ${p2.aestheticScore}% ｜ 现状适配度 ${p2.realityFit}% ｜ 改造量：${p2.effort}）` : '',
      swipeBasisLine,
      `- **6 维落地元素规范**：`,
      `  1. **配色**：${specColor}`,
      `  2. **木色**：${specWood}`,
      `  3. **材质与窗帘**：${specMat}`,
      `  4. **主力家具**：${specFurn}`,
      `  5. **灯光色温**：${specLight}`,
      `  6. **陈设密度**：${specDecor}`,
      ``,
      `## 三、明确「喜欢清单（Do）」与「排雷清单（Don't）」`,
      `### ✅ 喜欢清单（Do）`,
      ...(doList.length ? doList.slice(0, 12).map(x => `- ${x}`) : ['- 保留浅灰亮面地砖，优先通过可逆软装与 3000–3500K 暖光提升松弛感']),
      ``,
      `### ⛔ 排雷清单（Don't）`,
      ...(dontList.length ? dontList.slice(0, 12).map(x => `- ${x}`) : ['- 避免冷白光眩光与大拆大改硬装']),
      ``
    ];

    if (bothHaveData) {
      const cxySwipeTotal = getValidSwipeCount(cmp.cxy.state);
      const cjjSwipeTotal = getValidSwipeCount(cmp.cjj.state);
      const cxyAbCnt = ((cmp.cxy.state.abTest && cmp.cxy.state.abTest.answers) || []).length;
      const cjjAbCnt = ((cmp.cjj.state.abTest && cmp.cjj.state.abTest.answers) || []).length;
      lines.push(
        `## 四、CXY × CJJ 双人共识与分歧折中策略`,
        `- **双人样本覆盖**：CXY（灵感 ${(cmp.cxy.state.inspirations || []).length} 条 · 写实对比 ${cxyAbCnt}/${AB_QUESTIONS.length} · 快刷 ${cxySwipeTotal} 张）｜ CJJ（写实对比 ${cjjAbCnt}/${AB_QUESTIONS.length} · 快刷 ${cjjSwipeTotal} 张）`,
        `- **双人综合最佳折中风格**：${cmp.top4.slice(0, 2).map((r, i) => `#${i + 1} ${r.name}（CXY ${r.cxyScore}% / CJJ ${r.cjjScore}% / 综合 ${r.coupleScore}%）`).join('；')}`,
        `### 共同共识（直接落地）`,
        ...(cmp.consensus.length ? cmp.consensus.map(c => `- **${c.dim}**：${c.choice} → ${c.tip}`) : ['- 双方在当前已完成维度上无冲突，均遵守保留灰砖与防眩暖光底线。']),
        ``,
        `### 审美分歧与天琴海空间折中方案`,
        ...(cmp.conflicts.length ? cmp.conflicts.map(c => `- **${c.dim}**（CXY：${c.cxyChoice} vs CJJ：${c.cjjChoice}）→ **折中**：${c.compromise}`) : ['- 当前未检测到相反维度分歧。']),
        ``
      );
    } else {
      lines.push(
        `## 四、双人协同状态说明`,
        `- 当前仅检测到单方数据（待另一位账号完成 8 组写实对比后，可重新导出带 CXY × CJJ 完整双人折中策略的简报）。`,
        ``
      );
    }

    lines.push(
      `## 五、选定改造档位与人工设计师深化出图重点`,
      `- **选定档位**：${tierLabel}`,
      tier === 'light'
        ? `- **轻改版落地重点**：零硬装拆改，聚焦主沙发、茶几、成品低柜、低绒可机洗地毯、双层窗帘及防眩光灯具选型与尺寸落位。`
        : tier === 'ideal'
          ? `- **理想版评估重点**：在完整风格参考下单独列明地面/吊顶硬装增项报价与对现有门底高度、工期的实际影响，供业主决策是否采纳。`
          : `- **均衡版深化重点**：保留灰砖与结构墙，重点深化暖白/燕麦墙面乳胶漆色号、2.64m 西墙悬空电视柜 + 局部木饰面侧板、及双模式防眩光照明。`,
      `- **需人工设计师深化出图与现场复尺清单**：`,
      `  1. **2.64m 客厅西墙（200mm 剪力墙）深化**：核对 **85 英寸电视**上墙中心高度与 3.175m 开间观影视距，设计**悬空电视柜 + 局部木侧板**比例，并利用装饰板/悬空柜背后做**内凹藏线盒与右墙弱电/电源隐藏理线**（绝不横向深开剪力墙槽）。`,
      `  2. **防眩光灯位与洗墙深化**：结合亮面浅灰地砖反射角，出客厅 3000–3500K 漫反射主灯 + 2700K 电视背光/洗墙灯带控制回路图，避免坐在沙发抬头或低头看砖面见灯珠倒影。`,
      `  3. **全身镜两案择一与玄关衔接**：现场核对入户玄关柜侧或客餐厅过道处全身镜两案（壁挂隐框 vs 落地微倾防倒）尺寸与动线余量。`,
      `  4. **现场复尺与小样核对**：现场复核封闭阳台门轨、自动上下水扫地机基站水电位及洗烘设备余量；将胡桃木/浅橡木/墙漆色卡平放灰砖旁，在白天自然光与晚间 3200K 灯光下最终定色。`
    );

    return lines.filter(l => l !== null && l !== undefined).join('\n');
  }

  function openDesignerBriefModal(tierKey) {
    if (tierKey) briefTier = tierKey;
    lastBriefMarkdown = buildDesignerBriefMarkdown(briefTier);
    dlg.classList.add('adv-dialog-wide');
    modal('📋 人工设计师移交简报（可直接复制或打印 PDF）', `
      <div class="adv-modal-body">
        <div class="brief-toolbar">
          <div class="adv-inline">
            <span style="font-size:13px;font-weight:600">改造档位：</span>
            <button class="btn-xs ${briefTier === 'light' ? 'btn-primary' : ''}" onclick="RoomAdvisor.openDesignerBriefModal('light')">轻改版</button>
            <button class="btn-xs ${briefTier === 'balanced' ? 'btn-primary' : ''}" onclick="RoomAdvisor.openDesignerBriefModal('balanced')">均衡版（推荐）</button>
            <button class="btn-xs ${briefTier === 'ideal' ? 'btn-primary' : ''}" onclick="RoomAdvisor.openDesignerBriefModal('ideal')">理想版</button>
          </div>
          <div class="adv-inline">
            <button class="btn-sm btn-primary" id="brief-copy-btn" onclick="RoomAdvisor.copyDesignerBrief()">📋 一键复制 Markdown</button>
            <button class="btn-sm" onclick="RoomAdvisor.printDesignerBrief()">🖨️ 打印 / 存 PDF</button>
          </div>
        </div>
        <pre class="brief-preview" id="adv-brief-content">${esc(lastBriefMarkdown)}</pre>
      </div>`);
  }

  async function copyDesignerBrief() {
    const text = lastBriefMarkdown || buildDesignerBriefMarkdown(briefTier);
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        throw new Error('fallback');
      }
      toast('已复制《人工设计师移交简报》Markdown 到剪贴板');
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      toast('已复制《人工设计师移交简报》Markdown 到剪贴板');
    }
  }

  function printDesignerBrief() {
    window.print();
  }

  // ==================== 备份导出 / 导入 / 清空 ====================
  function exportBackup() {
    if (!currentUser) { openLoginModal(mode); return; }
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `room-atlas-${currentUser}-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast(`已导出 ${currentUser} 的本机私有备份 JSON`);
  }

  function importBackup(file) {
    if (!requireLoginForEdit('导入备份')) return;
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const parsed = JSON.parse(ev.target.result);
        if (!parsed || typeof parsed !== 'object') throw new Error('无效格式');
        state = normalizeStateObject(parsed, currentUser);
        const origDlgClose = dlg.onclose;
    dlg.onclose = () => {
      dlg.classList.remove('adv-dialog-wide');
      if (origDlgClose) origDlgClose();
    };
    syncCustomStylesToAtlas();
        saveState();
        render();
        toast(`已成功恢复 ${currentUser} 的私有备份`);
      } catch (e) {
        toast('备份文件解析失败，请确认是本工具导出的 JSON');
      }
    };
    reader.readAsText(file);
  }

  function clearAllData() {
    if (!requireLoginForEdit('清空数据')) return;
    if (!confirm(`确认清空账号 ${USERS[currentUser].displayName} 的全部灵感、偏好测试记录与自定义风格吗？此操作不影响另一位用户的隔离数据及原有 20 种公共风格。`)) return;
    localStorage.removeItem(userStorageKey(currentUser));
    state = defaultState(currentUser);
    expandedIds.clear();
    const origDlgClose = dlg.onclose;
    dlg.onclose = () => {
      dlg.classList.remove('adv-dialog-wide');
      if (origDlgClose) origDlgClose();
    };
    syncCustomStylesToAtlas();
    saveState();
    group = '全部';
    render();
    toast(`已清空 ${currentUser} 的全部个人数据`);
  }

  // ==================== 挂钩原有图鉴函数（零侵入 line 12） ====================
  const origDraw = window.draw;
  const origPair = window.pair;
  const origInfo = window.info;

  window.draw = function (root = document) {
    if (origDraw) {
      // 先让原有逻辑画 <= 20 的内置风格（跳过 > 20 避免越界）
      root.querySelectorAll('canvas[data-i]').forEach(c => {
        const idx = +c.dataset.i;
        if (idx > BUILTIN_COUNT) {
          drawCustomStyleCanvas(c, idx);
        } else {
          const k = (c.dataset.set === '0' || c.dataset.set === '1') ? Number(c.dataset.set) : set;
          const i = idx - 1;
          const x = k ? [2, 338, 674, 1010, 1344] : [4, 389, 773, 1158];
          const y = k ? [50, 298, 531, 754] : [4, 210, 414, 619, 824];
          const w = k ? 325 : 373;
          const h = k ? [192, 180, 153, 181][Math.floor(i / 5)] : 164;
          c.width = w; c.height = h;
          const paint = () => c.getContext('2d').drawImage(images[k], x[i % x.length], y[Math.floor(i / x.length)], w, h, 0, 0, w, h);
          if (images[k].naturalWidth) paint();
          else images[k].addEventListener('load', paint, { once: true });
        }
      });
    }
  };

  window.pair = function (i, j) {
    if (i <= BUILTIN_COUNT && j <= BUILTIN_COUNT && origPair) {
      return origPair(i, j);
    }
    const sA = S[i], sB = S[j];
    const same = `两者都可作为客厅整体软装参考方向，均能围绕色彩、材质与家具轮廓建立清晰秩序`;
    const diffA = `${sA[0]}侧重「${sA[3]}」，代表材质为${sA[5]}`;
    const diffB = `${sB[0]}侧重「${sB[3]}」，代表材质为${sB[5]}`;
    const tip = `对比两者的主色卡与家具轮廓：${sA[0]}偏向${sA[4]}，${sB[0]}偏向${sB[4]}`;
    return [same, diffA, diffB, tip];
  };

  window.home = function () {
    const customCnt = state.customStyles.length;
    const groups = ['全部', '简约', '自然', '东方', '复古', '欧陆', '自定义'];
    return `
      <div class="top">
        <div class="eyebrow">INTERIOR DECISION ASSISTANT &nbsp; / &nbsp; ${BUILTIN_COUNT}${customCnt ? ' + ' + customCnt + ' CUSTOM' : ''}</div>
        <div class="row">
          <h1>客厅风格图鉴</h1>
          <button class="link" onclick="toggle()">切换示例 · ${set + 1}/2 ⇄</button>
        </div>
        <p>保留原有 20 种公共风格图鉴与两两对比；前往顶部「我的灵感 → 偏好测试 → 我的方案」可收集参考、拆解元素并生成适配天琴海 28F 的个人方案。</p>
      </div>
      <div class="filters">
        ${groups.map(g => {
          const label = g === '自定义' ? `自定义${customCnt ? ' (' + customCnt + ')' : ''}` : g;
          return `<button class="${g === group ? 'on' : ''}" data-g="${g}" onclick="RoomAdvisor.filterAtlas('${g}', this)">${label}</button>`;
        }).join('')}
      </div>
      <div class="grid">${grid() || `<div class="adv-box" style="grid-column:1/-1;text-align:center;padding:28px">暂无自定义个人风格。${isGuest() ? '登录后可创建个人风格。' : `<button class="link" onclick="RoomAdvisor.openCustomStyleModal()">立即新建一个个人风格 →</button>`}</div>`}</div>`;
  };

  window.info = function (i) {
    if (i <= BUILTIN_COUNT && origInfo) return origInfo(i);
    const s = S[i];
    const nextIdx = ids[(ids.indexOf(i) + 1) % ids.length];
    return bar() + `
      <div class="detail">
        ${photo(i)}
        <section>
          <div class="eyebrow">CUSTOM STYLE &nbsp; / &nbsp; 本地私有</div>
          <h1>${esc(s[0])}</h1>
          <strong>${esc(s[3])}</strong>
          ${pal(i)}
          ${['配色', '材质', '家具'].map((l, t) => '<p><small>' + l + '</small>' + esc(s[t + 4]) + '</p>').join('')}
          <div class="actions">
            <button class="solid" onclick="pick(2)">与图鉴中其他风格对比</button>
            <button class="soft" onclick="detail(${nextIdx})">下一种 →</button>
            <button class="soft btn-danger" onclick="RoomAdvisor.deleteCustomStyle(${i})">删除此自定义风格</button>
          </div>
        </section>
      </div>
      <div class="panel"><strong>看图识别 / 落地要点</strong>${esc(s[7])}</div>
      <h2>和哪些已有风格相近？</h2>
      <div class="near">${near(i).map(j => `<article>${photo(j, 'detail(' + j + ')')}<div><div class="row"><button onclick="detail(${j})"><h3>${n(j)}</h3></button></div><p>${pair(i, j)[3]}。</p><button class="link" onclick="compare(${i},${j})">看完整对比 ↗</button></div></article>`).join('')}</div>`;
  };

  const origGo = window.go;
  window.go = function (m) {
    if (origGo) origGo(m);
    else {
      mode = m;
      render();
    }
  };

  window.render = function () {
    const origDlgClose = dlg.onclose;
    dlg.onclose = () => {
      dlg.classList.remove('adv-dialog-wide');
      if (origDlgClose) origDlgClose();
    };
    syncCustomStylesToAtlas();
    updateHeaderUserPill();
    const navMap = { home: 0, detail: 0, compare: 1, inspire: 2, quiz: 3, swipe: 4, plan: 5 };
    const activeIdx = navMap[mode] ?? 0;
    document.querySelectorAll('nav button').forEach((b, k) => b.classList.toggle('on', k === activeIdx));

    if (mode === 'home') main.innerHTML = home();
    else if (mode === 'detail') main.innerHTML = info(cur);
    else if (mode === 'compare') main.innerHTML = versus();
    else if (mode === 'inspire') main.innerHTML = renderInspireView();
    else if (mode === 'quiz') main.innerHTML = renderQuizView();
    else if (mode === 'swipe') main.innerHTML = renderSwipeView();
    else if (mode === 'plan') main.innerHTML = renderPlanView();

    draw(main);
    if (mode === 'swipe') {
      bindSwipePointerEvents();
      hydratePrivateDeckImages(main);
      if (!isGuest() && swipeScope === 'mine' && privateDeckCatalog && Array.isArray(privateDeckCatalog.cards) && privateDeckCatalog.cards.length) {
        const sd = getSwipeDeckState(state);
        const swipedSet = new Set(sd.history.map(h => h.cardId));
        const unseen = buildSwipeDeckCards(state).filter(c => !swipedSet.has(c.cardId));
        prefetchUpcomingPrivateCards(unseen);
      }
    }
  };

  // ==================== 公共交互接口 ====================
  window.RoomAdvisor = {
    getState: () => state,
    getCurrentUser: () => currentUser,
    getSyncStatus: () => ({ ...syncStatus, hasPAT: !!getPAT(), shas: { ...remoteShas } }),
    computeRecommendations,
    computeCoupleComparison,
    computeConvergence,
    detectWoodFloorConflict,
    openABZoomModal,
    buildDesignerBriefMarkdown,
    openDesignerBriefModal,
    copyDesignerBrief,
    printDesignerBrief,
    openLoginModal,
    openAccountModal,
    selectModalUser,
    submitLogin: modalType => {
      const inp = document.getElementById('auth-pwd-input');
      return loginAsUser(modalSelectedUser, inp ? inp.value : '', modalType);
    },
    logout: logoutUser,
    savePATAndSync: async () => {
      const inp = document.getElementById('gh-pat-input');
      const val = inp ? inp.value.trim() : '';
      if (!val) { toast('请先粘贴 Fine-grained PAT'); return; }
      setPAT(val);
      toast('同步密钥已保存至当前浏览器，开始同步…');
      loadPrivateSwipeDeck(true);
      if (currentUser) {
        await syncFromCloud(currentUser, { notify: true });
      }
      if (dlg.open) openAccountModal();
    },
    clearPAT: () => {
      setPAT('');
      clearPrivateDeckCache();
      toast('已清除当前浏览器的同步密钥');
      if (dlg.open) openAccountModal();
      render();
    },
    syncNow: async () => {
      if (!currentUser) { openLoginModal(mode); return; }
      if (!getPAT()) { openAccountModal(); return; }
      await syncFromCloud(currentUser, { notify: true });
      if (dlg.open) openAccountModal();
    },
    pushNow: async () => {
      if (!currentUser) { openLoginModal(mode); return; }
      if (!getPAT()) { openAccountModal(); return; }
      const ok = await pushUserToCloud(currentUser, false);
      toast(ok ? `已将 ${currentUser} 的数据推送至云端` : '推送失败，请检查 PAT 权限或网络');
      if (dlg.open) openAccountModal();
    },
    setInspireScope: scope => {
      inspireScope = ['both', 'mine', 'peer'].includes(scope) ? scope : 'both';
      render();
    },
    setQuizScope: scope => {
      quizScope = ['both', 'mine', 'peer'].includes(scope) ? scope : 'both';
      render();
    },
    setSwipeScope,
    setSwipeDeckFilter,
    setSwipeFramingQueue,
    mergeUserStates,
    loadPrivateSwipeDeck,
    getPrivateDeckInfo: () => ({
      loaded: !!privateDeckCatalog,
      count: privateDeckCatalog && Array.isArray(privateDeckCatalog.cards) ? privateDeckCatalog.cards.length : 0,
      loading: privateDeckLoading,
      error: privateDeckError
    }),
    swipeCard,
    undoSwipe,
    resetSwipe,
    toggleSwipeBlindMode,
    buildSwipeDeckCards,
    computeSwipeProfile,
    setPlanTab: tab => {
      planTab = ['couple', 'mine', 'peer'].includes(tab) ? tab : 'couple';
      render();
    },
    loadSamples: loadPublicSamples,
    handleFiles: addUploadedFiles,
    handleLinks: () => {
      if (!requireLoginForEdit('添加链接')) return;
      const el = document.getElementById('insp-link-input');
      if (el) { addLinksFromText(el.value); el.value = ''; }
    },
    attachScreenshot: attachScreenshotToItem,
    setUploadSourceType: v => { uploadSourceType = v; },
    setLinkSourceType: v => { linkSourceType = v; },
    setInspFilter: v => { inspFilter = v; render(); },
    filterAtlas: (g, btn) => {
      group = g;
      document.querySelectorAll('.filters button').forEach(e => e.classList.toggle('on', e === btn));
      const gEl = document.querySelector('.grid');
      if (gEl) {
        gEl.innerHTML = grid() || `<div class="adv-box" style="grid-column:1/-1;text-align:center;padding:28px">暂无自定义个人风格。${isGuest() ? '登录后可创建个人风格。' : `<button class="link" onclick="RoomAdvisor.openCustomStyleModal()">立即新建一个个人风格 →</button>`}</div>`;
        draw(gEl);
      }
    },
    toggleExpand: expandKey => {
      if (expandedIds.has(expandKey)) expandedIds.delete(expandKey);
      else expandedIds.add(expandKey);
      render();
    },
    deleteInspiration: id => {
      if (!requireLoginForEdit('删除灵感')) return;
      state.inspirations = state.inspirations.filter(x => x.id !== id);
      expandedIds.delete(`${currentUser}:${id}`);
      expandedIds.delete(id);
      saveState();
      render();
      toast('已删除该条灵感');
    },
    changeItemSourceType: (id, newType) => {
      if (!requireLoginForEdit('修改来源类型')) return;
      const item = state.inspirations.find(x => x.id === id);
      if (!item) return;
      item.sourceType = newType;
      if (newType === '平面图纸') {
        buildElementsAndMatches(item, null);
      } else if (item.imageDataUrl) {
        const im = new Image();
        im.onload = () => {
          const c = document.createElement('canvas');
          c.width = im.width; c.height = im.height;
          c.getContext('2d').drawImage(im, 0, 0);
          buildElementsAndMatches(item, analyzeCanvasPixels(c));
          saveState();
          render();
        };
        im.src = item.imageDataUrl;
        return;
      } else {
        buildElementsAndMatches(item, null);
      }
      saveState();
      render();
    },
    voteElement: (id, key, vote) => {
      if (!requireLoginForEdit('评价元素')) return;
      const item = state.inspirations.find(x => x.id === id);
      if (!item || item.sourceType === '平面图纸' || !item.elements[key]) return;
      item.elements[key].vote = item.elements[key].vote === vote ? null : vote;
      saveState();
      render();
    },
    editElement: (id, key, val) => {
      if (!requireLoginForEdit('修改元素描述')) return;
      const item = state.inspirations.find(x => x.id === id);
      if (!item || !item.elements[key]) return;
      item.elements[key].value = val;
      item.elements[key].basis = '人工确认';
      saveState();
    },
    toggleMixTag: (id, tagName) => {
      if (!requireLoginForEdit('编辑混搭标签')) return;
      const item = state.inspirations.find(x => x.id === id);
      if (!item) return;
      item.mixTags = item.mixTags || [];
      const idx = item.mixTags.indexOf(tagName);
      if (idx >= 0) item.mixTags.splice(idx, 1);
      else item.mixTags.push(tagName);
      saveState();
      render();
    },
    setConstraint: (key, status) => {
      if (!requireLoginForEdit('修改约束条件')) return;
      if (!state.constraints[key]) return;
      state.constraints[key].status = status;
      state.inspirations.forEach(computeItemStyleMatches);
      saveState();
      render();
    },
    answerAB: choice => {
      if (!requireLoginForEdit('参与偏好测试')) return;
      if (state.abTest.step >= AB_QUESTIONS.length) return;
      const q = AB_QUESTIONS[state.abTest.step];
      state.abTest.answers.push({ qId: q.id, choice });
      state.abTest.step++;
      saveState();
      render();
    },
    undoAB: () => {
      if (!requireLoginForEdit('撤回答题')) return;
      if (!state.abTest.answers.length) return;
      state.abTest.answers.pop();
      state.abTest.step = Math.max(0, state.abTest.answers.length);
      saveState();
      render();
      toast('已精确撤回上一步并恢复评分');
    },
    resetAB: () => {
      if (!requireLoginForEdit('重置测试')) return;
      state.abTest.answers = [];
      state.abTest.step = 0;
      saveState();
      render();
    },
    toggleConflictAnswer: optId => {
      if (!requireLoginForEdit('确认冲突原因')) return;
      const arr = state.abTest.conflictAnswers || [];
      const idx = arr.indexOf(optId);
      if (idx >= 0) arr.splice(idx, 1);
      else arr.push(optId);
      state.abTest.conflictAnswers = arr;
      saveState();
      render();
    },
    openCustomStyleModal,
    saveCustomStyle,
    deleteCustomStyle,
    exportBackup,
    importBackup,
    clearAllData
  };

  // ==================== 启动初始化 ====================
  function init() {
    document.title = '居间 · 客厅风格决策助手';
    const navEl = document.querySelector('header nav');
    if (navEl) {
      navEl.innerHTML = [
        `<button onclick="go('home')">风格图鉴</button>`,
        `<button onclick="compare(A,B)">两两对比</button>`,
        `<button onclick="go('inspire')">我的灵感</button>`,
        `<button onclick="go('quiz')">偏好测试</button>`,
        `<button onclick="go('swipe')">⚡ 快刷训练</button>`,
        `<button onclick="go('plan')">我的方案</button>`
      ].join('');
    }
    const wrapEl = document.querySelector('header .wrap');
    if (wrapEl && !document.getElementById('adv-user-pill')) {
      const pillBtn = document.createElement('button');
      pillBtn.id = 'adv-user-pill';
      pillBtn.type = 'button';
      pillBtn.className = 'adv-user-pill';
      pillBtn.onclick = () => openAccountModal();
      wrapEl.appendChild(pillBtn);
    }
    const origDlgClose = dlg.onclose;
    dlg.onclose = () => {
      dlg.classList.remove('adv-dialog-wide');
      if (origDlgClose) origDlgClose();
    };
    syncCustomStylesToAtlas();
    updateHeaderUserPill();
    document.addEventListener('keydown', onSwipeKeyDown);
    render();

    if (getPAT()) {
      loadPrivateSwipeDeck(false);
    }
    if (currentUser && getPAT()) {
      syncFromCloud(currentUser, { notify: false });
    }
  }

  init();
})();
