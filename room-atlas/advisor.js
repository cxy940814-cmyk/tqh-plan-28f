/* 居间 · 客厅风格决策助手 (advisor.js)
 * 零外部依赖 · 纯本地私有存储 (localStorage) · 100% 兼容原有 20 种风格图鉴与两两对比
 */
(function () {
  'use strict';

  const STORAGE_KEY = 'tqh-room-atlas-private-v1';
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

  // 单变量同场景对比 6 题（固定浅灰亮面地砖与基线，每次只改变 1 个变量）
  const AB_QUESTIONS = [
    {
      id: 'wood',
      title: '变量 1 / 6 · 木色基调（固定浅灰亮面地砖 + 暖白墙 + 奶油沙发）',
      fixedDesc: '固定：浅灰亮面地砖、暖白墙面、奶油布艺沙发、3200K 暖光',
      left:  { label: '浅橡木（清爽原木系）', desc: '茶几与电视柜采用浅橡木/白蜡木，视觉更轻盈透气。', traits: { wood: 'light', warmth: 'warm' } },
      right: { label: '胡桃深木（温润中古系）', desc: '茶几与边柜采用胡桃木色，与浅灰砖形成沉稳冷暖对比。', traits: { wood: 'dark', warmth: 'warm' } }
    },
    {
      id: 'sofa',
      title: '变量 2 / 6 · 主沙发材质与轮廓（固定灰砖 + 胡桃木茶几）',
      fixedDesc: '固定：浅灰亮面地砖、暖白墙面、胡桃木茶几、暖中性灯光',
      left:  { label: '奶油布艺圆润沙发', desc: '柔和弧线与暖白布艺，中和灰砖的利落感，松弛包裹。', traits: { sofa: 'fabric_round', warmth: 'warm' } },
      right: { label: '焦糖皮直排沙发', desc: '线条利落、焦糖棕皮质提暖，带出中古/意式复古质感。', traits: { sofa: 'leather_straight', warmth: 'warm' } }
    },
    {
      id: 'tvwall',
      title: '变量 3 / 6 · 电视墙做法（固定灰砖 + 暖白墙 + 85″ 电视比例）',
      fixedDesc: '固定：浅灰亮面地砖、暖白墙面、85 英寸电视居中位置',
      left:  { label: '简洁悬空电视柜', desc: '只做一字型悬空低柜，墙面留白最大、预算与改动极低。', traits: { decor: 'minimal' } },
      right: { label: '悬空柜 + 暖木装饰侧板', desc: '局部增加胡桃木护墙侧板与暗藏洗墙灯带，层次更丰富。', traits: { decor: 'moderate', wood: 'dark' } }
    },
    {
      id: 'warmth',
      title: '变量 4 / 6 · 灰砖暖感策略（固定浅灰亮面地砖不砸砖）',
      fixedDesc: '固定：保留原有浅灰亮面地砖，对比两种不换地板的暖化手法',
      left:  { label: '浅色低绒地毯 + 暖光漫反射', desc: '用大面积米白低绒地毯柔化亮面反光，脚感与视觉同步变暖。', traits: { warmth: 'warm', sofa: 'fabric_round' } },
      right: { label: '保留灰砖大面 + 复古单椅点睛', desc: '不铺大毯、方便扫地机通行，靠胡桃木/焦糖单椅与落地灯提暖。', traits: { warmth: 'neutral', sofa: 'leather_straight' } }
    },
    {
      id: 'lighting',
      title: '变量 5 / 6 · 灯光色温与氛围（固定灰砖与软装，拒绝冷白眩光）',
      fixedDesc: '固定：同样家具与灰砖，对比两种防眩光暖中性照明方案',
      left:  { label: '3200K 暖中性 + 2700K 观影背光', desc: '日常柔和偏暖，晚间观影/游戏开低色温背光，松弛氛围强。', traits: { lightTemp: 'warm', warmth: 'warm' } },
      right: { label: '3500K 偏中性日常照明', desc: '色温更通透明亮、显色清爽，兼顾阅读与日常活动。', traits: { lightTemp: 'neutral', warmth: 'neutral' } }
    },
    {
      id: 'density',
      title: '变量 6 / 6 · 陈设与装饰密度（固定灰砖 + 主家具）',
      fixedDesc: '固定：浅灰亮面地砖、主沙发与电视柜，只对比软装陈设密度',
      left:  { label: '克制留白（少而精）', desc: '墙面仅留单幅大画与少量绿植，保持空间通透与易打理。', traits: { decor: 'minimal' } },
      right: { label: '复古混搭陈设（画框/绿植/边几）', desc: '叠加挂画、落地灯、绿植与中古摆件，生活气息更浓。', traits: { decor: 'rich' } }
    }
  ];

  // 默认状态（天琴海 28F 现状约束预填）
  function defaultState() {
    return {
      version: 1,
      inspirations: [],
      customStyles: [],
      constraints: {
        grayTile:      { label: '现有浅灰亮面地砖', status: 'lock',   note: '天琴海 28F 现状保留，优先不砸砖' },
        wallStructure: { label: '户型与墙体结构（200mm 剪力墙 / 100mm 轻质墙）', status: 'lock', note: '不拆改承重与主要结构墙' },
        noColdGlare:   { label: '拒绝冷白光与直射眩光（客 3000–3500K / 书房先试 3500K / 卧 2700–3000K）', status: 'lock', note: '避免 5000K+ 冷白与亮面砖眩光' },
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
      aiConfig: {
        provider: 'openai',
        endpoint: '',
        model: '',
        apiKey: '',
        consented: false
      }
    };
  }

  let state = loadState();
  let expandedIds = new Set();
  let inspFilter = '全部';
  let uploadSourceType = '灵感参考';
  let linkSourceType = '灵感参考';

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      const base = defaultState();
      return {
        ...base,
        ...parsed,
        constraints: { ...base.constraints, ...(parsed.constraints || {}) },
        abTest: { ...base.abTest, ...(parsed.abTest || {}) },
        aiConfig: { ...base.aiConfig, ...(parsed.aiConfig || {}) }
      };
    } catch (e) {
      return defaultState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      toast('本地存储空间接近上限，建议删除部分旧图或导出备份。');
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
  function detectWoodFloorConflict() {
    if (state.constraints.grayTile.status !== 'lock') return null;

    const likedWoodReasons = [];
    state.inspirations.forEach(item => {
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

    const woodAns = state.abTest.answers.find(a => a.qId === 'wood');
    if (woodAns && (woodAns.choice === 'right' || woodAns.choice === 'left' || woodAns.choice === 'both')) {
      likedWoodReasons.push('单变量测试中明确表达了对暖木色的偏好');
    }

    if (!likedWoodReasons.length) return null;
    return {
      reasons: likedWoodReasons,
      resolved: state.abTest.conflictAnswers.length > 0,
      answers: state.abTest.conflictAnswers
    };
  }

  function computeRecommendations() {
    syncCustomStylesToAtlas();
    const lockGrayTile = state.constraints.grayTile.status === 'lock';
    const lockWall = state.constraints.wallStructure.status === 'lock';
    const lockNoCold = state.constraints.noColdGlare.status === 'lock';
    const lockCeiling = state.constraints.ceilingMEP.status === 'lock';
    const conflict = detectWoodFloorConflict();

    // 汇总用户偏好画像（严格跳过 平面图纸！）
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
    state.inspirations.forEach(item => {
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
    state.abTest.answers.forEach(ans => {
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
    const cAns = state.abTest.conflictAnswers || [];
    if (cAns.includes('wood_furniture')) {
      pref.wood.dark += 10;
      pref.trace.push({ dim: 'conflict', sign: 1, text: '冲突追问确认：偏好暖木家具色泽（保留灰砖）' });
    }
    if (cAns.includes('warm_atmosphere')) {
      pref.warmth.warm += 10;
      pref.light.warm += 8;
      pref.trace.push({ dim: 'conflict', sign: 1, text: '冲突追问确认：偏好整体温暖松弛氛围（靠软装与暖光实现）' });
    }

    // 计算所有风格（20 个内置 + 用户新建自定义风格）
    const candidates = ids.map(id => {
      const isCustom = id > BUILTIN_COUNT;
      const customObj = isCustom ? state.customStyles.find(c => c.atlasId === id) : null;
      const tr = isCustom
        ? (customObj.traits || { warmth: 'warm', wood: 'dark', sofa: 'fabric_round', decor: 'moderate', lightTemp: 'warm', grayTileFit: 92, effort: '极低', needsWoodFloor: false })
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

      if (tr.decor === 'minimal' && pref.decor.minimal > 0) { aes += Math.min(12, pref.decor.minimal * 0.65); reasons.push('符合克制留白、易打理的陈设密度'); }
      if (tr.decor === 'rich' && pref.decor.rich > 0) { aes += Math.min(12, pref.decor.rich * 0.65); reasons.push('符合复古混搭、有生活气息的陈设密度'); }

      if (tr.lightTemp === 'warm' && pref.light.warm > 0) { aes += Math.min(10, pref.light.warm * 0.55); reasons.push('契合 2700–3200K 暖光观影氛围'); }
      if (tr.lightTemp === 'neutral' && pref.light.neutral > 0) { aes += Math.min(10, pref.light.neutral * 0.55); reasons.push('契合 3500K 中性通透照明'); }

      if (pref.likedStyleBoost[id]) { aes += Math.min(14, pref.likedStyleBoost[id]); reasons.push('与已点赞灵感案例高度重合'); }
      if (pref.dislikedStylePenalty[id]) { aes -= Math.min(14, pref.dislikedStylePenalty[id]); }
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
      primary: candidates[0],
      secondary: candidates[1],
      excludedPractices,
      conflict,
      traceCount: pref.trace.length,
      recentTrace: pref.trace.slice(-6)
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
        const maxW = 720;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        const dataUrl = c.toDataURL('image/jpeg', 0.78);
        const px = analyzeCanvasPixels(c);
        callback({ dataUrl, px, fileName: file.name });
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  function addUploadedFiles(fileList) {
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
          expandedIds.add(item.id);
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

  function addLinksFromText(rawText) {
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
        title: `${rest.platform}案例 · ${url.slice(-14)}`,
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
      expandedIds.add(item.id);
      added++;
    });

    saveState();
    render();
    toast(added ? `已收录 ${added} 条链接${dupes ? `，去重跳过 ${dupes} 条` : ''}（请按提示补传截图）` : (dupes ? `全部 ${dupes} 条链接均已存在，已自动去重` : '未识别到有效 http(s) 链接'));
  }

  function attachScreenshotToItem(itemId, file) {
    const item = state.inspirations.find(x => x.id === itemId);
    if (!item || !file) return;
    processImageFile(file, ({ dataUrl, px, fileName }) => {
      item.imageDataUrl = dataUrl;
      item.fingerprint = px.fingerprint;
      item.fileName = fileName;
      item.fetchStatus = 'ok';
      buildElementsAndMatches(item, px);
      expandedIds.add(item.id);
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
        imageDataUrl: c1.toDataURL('image/jpeg', 0.82),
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
      expandedIds.add(item1.id);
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
      expandedIds.add(item2.id);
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
      expandedIds.add(item3.id);
      added++;
    }

    saveState();
    render();
    toast(added ? `已载入 ${added} 条公开测试素材` : '3 条公开测试素材已在灵感库中（自动去重）');
  }

  // ==================== 可选 BYOK AI 视觉解析 ====================
  async function runAIVisionAnalysis(itemId) {
    const item = state.inspirations.find(x => x.id === itemId);
    if (!item) return;
    if (item.sourceType === '平面图纸') {
      toast('平面图纸仅记录布局条件，不进行装修风格 AI 猜测');
      return;
    }
    if (!item.imageDataUrl) {
      toast('请先补传该条记录的截图后再调用 AI 视觉解析');
      return;
    }
    const cfg = state.aiConfig;
    if (!cfg.endpoint || !cfg.apiKey || !cfg.model) {
      toast('当前未接入云端 AI 解析服务，请先在上方展开 AI 配置填写 Endpoint/Model/Key，或直接使用本地拆解');
      return;
    }
    if (!cfg.consented) {
      toast('请先勾选「授权将选定图片发送至我指定的接口」后再执行云端解析');
      return;
    }

    toast('正在调用你指定的 AI 视觉接口解析中…');
    const prompt = '你是室内设计分析助手。请严格根据这张客厅参考图输出 JSON，不要编造图中不存在的元素，字段：{"color":"配色","wood":"木色","material":"材质","furniture":"家具形态","lighting":"灯光氛围","space":"地面与空间条件"}。';

    try {
      let text = '';
      if (cfg.provider === 'gemini') {
        const b64 = item.imageDataUrl.split(',')[1];
        const url = cfg.endpoint.includes('key=') ? cfg.endpoint : `${cfg.endpoint.replace(/\/$/, '')}/models/${cfg.model}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`;
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }, { inline_data: { mime_type: 'image/jpeg', data: b64 } }] }]
          })
        });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const data = await res.json();
        text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
      } else {
        const res = await fetch(cfg.endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + cfg.apiKey },
          body: JSON.stringify({
            model: cfg.model,
            messages: [{
              role: 'user',
              content: [
                { type: 'text', text: prompt },
                { type: 'image_url', image_url: { url: item.imageDataUrl } }
              ]
            }]
          })
        });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const data = await res.json();
        text = data.choices?.[0]?.message?.content || '';
      }

      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('返回格式不含有效 JSON');
      const parsed = JSON.parse(jsonMatch[0]);
      ['color', 'wood', 'material', 'furniture', 'lighting', 'space'].forEach(k => {
        if (parsed[k] && item.elements[k]) {
          item.elements[k].value = String(parsed[k]);
          item.elements[k].basis = 'AI 视觉解析';
        }
      });
      item.analysisSource = 'ai_vision';
      computeItemStyleMatches(item);
      saveState();
      render();
      toast('AI 视觉解析完成，已更新 6 维元素并标注「AI 视觉解析」');
    } catch (err) {
      toast('AI 接口调用失败（' + err.message + '），已保留本地拆解结果');
    }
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
    const aiReady = state.aiConfig.endpoint && state.aiConfig.apiKey && state.aiConfig.model && state.aiConfig.consented;
    return `
      <div class="adv-banner">
        <div class="adv-banner-top">
          <div class="adv-banner-title">
            <span class="pill pill-green">本地私有存储</span>
            <span>所有上传图片、链接、偏好与自定义风格均仅存当前浏览器（<code>${STORAGE_KEY}</code>），绝不写入公开仓库。</span>
          </div>
          <div class="adv-banner-actions">
            <button class="btn-xs" onclick="RoomAdvisor.exportBackup()">导出私有备份 JSON</button>
            <button class="btn-xs" onclick="document.getElementById('adv-import-json').click()">导入备份</button>
            <input id="adv-import-json" type="file" accept="application/json" hidden onchange="RoomAdvisor.importBackup(this.files[0])">
            <button class="btn-xs btn-danger" onclick="RoomAdvisor.clearAllData()">清空全部个人数据</button>
          </div>
        </div>
        <details>
          <summary>查看静态前端边界与 AI 外传说明（${aiReady ? '已配置并授权自定义 AI 接口' : '当前未接入云端 AI 解析服务，已启用本地色彩采样 + 人工引导拆解'}）</summary>
          <p>1. 本站部署为静态前端（GitHub Pages / 本地局域网离线可用），不会把你的个人图片、链接、偏好或 API Key 上传到任何公共服务器或 Git 仓库。</p>
          <p>2. 默认解析完全在浏览器本地通过 HTML5 Canvas 完成像素色彩采样与引导拆解，零数据外传；仅当你主动填写自定义 AI 接口（BYOK）并勾选授权后，才会将你点击解析的那一张图片发送至你指定的接口。</p>
          <p>3. 你可以随时单条删除任意灵感，或点击右上角「清空全部个人数据」彻底清除本机记录。</p>
        </details>
      </div>`;
  }

  function renderInspireView() {
    const cfg = state.aiConfig;
    const aiReady = cfg.endpoint && cfg.apiKey && cfg.model && cfg.consented;
    const filtered = state.inspirations.filter(x => inspFilter === '全部' || x.sourceType === inspFilter);

    return `
      <section class="adv-section">
        <div class="adv-head">
          <div class="eyebrow">INSPIRATION &amp; BREAKDOWN &nbsp; / &nbsp; MODULE 01–02</div>
          <div class="row">
            <h1>我的灵感库</h1>
            <div class="adv-inline">
              <button class="btn-sm btn-primary" onclick="RoomAdvisor.loadSamples()">一键载入公开测试素材</button>
              <button class="btn-sm" onclick="RoomAdvisor.openCustomStyleModal()">＋ 新建个人风格</button>
            </div>
          </div>
          <p>批量收集效果图、平面图纸与小红书/网页链接，拆解 6 维设计元素并逐项评价（喜欢 / 不喜欢 / 忽略），不把整张图粗暴算成偏好。</p>
        </div>

        ${renderPrivacyBanner()}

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
        </div>

        <details class="ai-panel">
          <summary>
            <span>可选 · 接入自定义 AI 视觉接口（OpenAI 兼容 / Gemini API · BYOK）</span>
            <span class="pill ${aiReady ? 'pill-green' : 'pill-muted'}">${aiReady ? '已授权启用' : '未配置 · 当前使用本地采样 + 人工拆解'}</span>
          </summary>
          <p style="font-size:13px;margin-top:8px">
            ${aiReady ? '你已配置自定义接口，可在任意灵感卡中点击「调用 AI 视觉解析」。密钥仅保存在本机 localStorage。' : '当前未接入云端 AI 解析服务，已启用本地色彩采样 + 人工引导拆解。如需使用大模型视觉解析，请填入你自己的 API 配置并明确勾选授权：'}
          </p>
          <div class="ai-grid">
            <div class="adv-field">
              <label>接口类型</label>
              <select class="adv-input" id="ai-provider" onchange="RoomAdvisor.saveAIConfig()">
                <option value="openai" ${cfg.provider === 'openai' ? 'selected' : ''}>OpenAI 兼容</option>
                <option value="gemini" ${cfg.provider === 'gemini' ? 'selected' : ''}>Gemini API</option>
              </select>
            </div>
            <div class="adv-field">
              <label>Endpoint URL</label>
              <input class="adv-input" id="ai-endpoint" value="${esc(cfg.endpoint)}" placeholder="https://api.openai.com/v1/chat/completions" onchange="RoomAdvisor.saveAIConfig()">
            </div>
            <div class="adv-field">
              <label>Model 名称</label>
              <input class="adv-input" id="ai-model" value="${esc(cfg.model)}" placeholder="gpt-4o-mini / gemini-2.5-flash" onchange="RoomAdvisor.saveAIConfig()">
            </div>
            <div class="adv-field">
              <label>API Key（仅存本机）</label>
              <input class="adv-input" id="ai-key" type="password" value="${esc(cfg.apiKey)}" placeholder="sk-..." onchange="RoomAdvisor.saveAIConfig()">
            </div>
          </div>
          <label class="ai-consent">
            <input type="checkbox" id="ai-consent" ${cfg.consented ? 'checked' : ''} onchange="RoomAdvisor.saveAIConfig()">
            <span>我明确知晓并授权：仅在我主动点击「调用 AI 视觉解析」时，将选定的单张压缩图片发送至我上方指定的第三方接口。</span>
          </label>
        </details>

        <div class="insp-toolbar">
          <div class="filters" style="padding:0">
            ${['全部'].concat(SOURCE_TYPES).map(t => {
              const cnt = t === '全部' ? state.inspirations.length : state.inspirations.filter(x => x.sourceType === t).length;
              return `<button class="${inspFilter === t ? 'on' : ''}" onclick="RoomAdvisor.setInspFilter('${t}')">${t} (${cnt})</button>`;
            }).join('')}
          </div>
          <div class="adv-inline">
            <span style="font-size:13px;color:var(--adv-muted)">共 ${state.inspirations.length} 条私有灵感</span>
            ${state.inspirations.length ? `<button class="btn-xs" onclick="go('quiz')">下一步：偏好测试 →</button>` : ''}
          </div>
        </div>

        ${filtered.length ? `<div class="insp-list">${filtered.map(renderInspCard).join('')}</div>` : `
          <div class="adv-box" style="text-align:center;padding:34px 20px">
            <h3>暂无灵感素材</h3>
            <p style="margin:8px 0 16px">你可以上传本地效果图/平面图、粘贴小红书链接，或先点击下方按钮一键体验 3 条公开测试素材。</p>
            <button class="solid" onclick="RoomAdvisor.loadSamples()">一键载入公开测试素材</button>
          </div>`}
      </section>`;
  }

  function renderInspCard(item) {
    const isExp = expandedIds.has(item.id);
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
              : `<div class="insp-thumb-empty">暂无预览截图<br>请补传案例截图以解析</div>`}
          </div>
          <div>
            <div class="insp-meta-top">
              <div>
                <h3>${esc(item.title)}</h3>
                <div class="insp-tags">
                  <select class="adv-select" style="padding:2px 8px;font-size:12px" onchange="RoomAdvisor.changeItemSourceType('${item.id}', this.value)">
                    ${SOURCE_TYPES.map(t => `<option value="${t}" ${t === item.sourceType ? 'selected' : ''}>${t}</option>`).join('')}
                  </select>
                  ${isFP ? `<span class="pill pill-warn">仅平面图 · 不猜风格</span>` : ''}
                  ${likeCount ? `<span class="pill pill-green">👍 ${likeCount} 项喜欢</span>` : ''}
                  ${dislikeCount ? `<span class="pill pill-danger">👎 ${dislikeCount} 项不喜欢</span>` : ''}
                  ${(item.mixTags || []).map(tag => `<span class="pill pill-terra">混搭：${esc(tag)}</span>`).join('')}
                </div>
              </div>
              <div class="adv-inline">
                <button class="btn-xs" onclick="RoomAdvisor.toggleExpand('${item.id}')">${isExp ? '收起拆解 ▲' : '展开拆解与评价 ▼'}</button>
                <button class="btn-xs btn-danger" onclick="RoomAdvisor.deleteInspiration('${item.id}')">删除</button>
              </div>
            </div>

            ${item.url ? `<div style="font-size:12px;margin:4px 0"><span style="color:var(--adv-muted)">来源追溯：</span><a href="${esc(item.url)}" target="_blank" rel="noopener noreferrer">${esc(item.url)} ↗</a></div>` : ''}

            ${isBlockedLink ? `
              <div class="insp-alert">
                <span>检测到平台登录限制或静态页无法直接抓取，请直接补传该案例截图以继续解析。</span>
                <label class="btn-xs btn-accent" style="cursor:pointer">
                  补传截图
                  <input type="file" accept="image/*" hidden onchange="RoomAdvisor.attachScreenshot('${item.id}', this.files[0]);this.value=''">
                </label>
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

        ${isExp ? renderInspDetail(item) : ''}
      </article>`;
  }

  function renderInspDetail(item) {
    const isFP = item.sourceType === '平面图纸';
    const elems = item.elements || {};
    const keys = ['color', 'wood', 'material', 'furniture', 'lighting', 'space'];

    return `
      <div class="insp-detail">
        <div class="row" style="flex-wrap:wrap;gap:8px;margin-bottom:8px">
          <div>
            <strong>6 维设计元素拆解与逐项评价</strong>
            <span style="font-size:12px;color:var(--adv-muted);margin-left:8px">点击文本可人工修正，对单个元素独立打分（绝不把整张图粗暴算成偏好）</span>
          </div>
          <div class="adv-inline">
            ${!isFP && item.imageDataUrl ? `<button class="btn-xs" onclick="RoomAdvisor.runAIVision('${item.id}')">调用 AI 视觉解析（BYOK）</button>` : ''}
            ${!isFP ? `<button class="btn-xs btn-primary" onclick="RoomAdvisor.openCustomStyleModal('${item.id}')">基于此案例新建个人风格</button>` : ''}
          </div>
        </div>

        <div class="elem-grid">
          ${keys.map(k => {
            const el = elems[k] || { label: k, value: '待补充', basis: '人工确认', vote: null };
            const isUnknownFP = isFP && k !== 'space';
            return `
              <div class="elem-card">
                <div class="elem-card-head">
                  <strong>${esc(el.label)}</strong>
                  <span class="pill ${el.basis === '平面图未知' ? 'pill-warn' : el.basis === 'AI 视觉解析' ? 'pill-green' : 'pill-muted'}">${esc(el.basis)}</span>
                </div>
                <div class="elem-val">
                  ${isUnknownFP
                    ? `<span style="color:var(--adv-warn-ink)">${esc(el.value)}</span>`
                    : `<input class="elem-val-input" value="${esc(el.value)}" onchange="RoomAdvisor.editElement('${item.id}','${k}',this.value)" title="点击可手动修正该元素描述">`}
                </div>
                ${isUnknownFP
                  ? `<div style="font-size:12px;color:var(--adv-muted)">平面图不参与审美风格打分</div>`
                  : `<div class="vote-bar">
                      <button class="vote-btn ${el.vote === 'like' ? 'on-like' : ''}" onclick="RoomAdvisor.voteElement('${item.id}','${k}','like')">👍 喜欢</button>
                      <button class="vote-btn ${el.vote === 'dislike' ? 'on-dislike' : ''}" onclick="RoomAdvisor.voteElement('${item.id}','${k}','dislike')">👎 不喜欢</button>
                      <button class="vote-btn ${el.vote === 'ignore' ? 'on-ignore' : ''}" onclick="RoomAdvisor.voteElement('${item.id}','${k}','ignore')">➖ 忽略</button>
                    </div>`}
              </div>`;
          }).join('')}
        </div>

        ${isFP ? '' : `
          <div class="match-box">
            <div class="row" style="margin-bottom:8px;flex-wrap:wrap;gap:8px">
              <strong>最接近的已有风格（Top-3）与现状差异</strong>
              <div class="adv-inline">
                <span style="font-size:12px;color:var(--adv-muted)">混搭多标签：</span>
                ${(item.matchedStyles || []).map(m => {
                  const nm = S[m.id][0];
                  const on = (item.mixTags || []).includes(nm);
                  return `<button class="btn-xs ${on ? 'btn-accent' : ''}" onclick="RoomAdvisor.toggleMixTag('${item.id}','${nm}')">${on ? '✓ ' : '+ '}${nm}</button>`;
                }).join('')}
              </div>
            </div>
            ${(item.matchedStyles && item.matchedStyles.length) ? item.matchedStyles.map(m => `
              <div class="match-row">
                <div>
                  <strong>${S[m.id][0]}</strong> <span class="pill pill-terra">相似度 ${m.score}%</span>
                  <div style="color:#4a483f;margin-top:3px">重合：${esc(m.overlaps.join('；'))}</div>
                  <div style="color:var(--adv-warn-ink);margin-top:2px">差异：${esc(m.diffs.join('；'))}</div>
                </div>
                <div class="adv-inline" style="flex-shrink:0">
                  <button class="btn-xs" onclick="detail(${m.id})">看详情</button>
                  <button class="btn-xs" onclick="compare(${m.id}, ${m.id === 1 ? 5 : 1})">去对比</button>
                </div>
              </div>`).join('') : '<p style="font-size:13px">补传截图后将自动匹配原有 20 种风格并列出差异点。</p>'}
          </div>`}
      </div>`;
  }

  // ==================== 视图渲染：模块 3 偏好测试 ====================
  function renderQuizView() {
    const step = state.abTest.step;
    const total = AB_QUESTIONS.length;
    const isDone = step >= total;
    const q = !isDone ? AB_QUESTIONS[step] : null;
    const conflict = detectWoodFloorConflict();

    return `
      <section class="adv-section">
        <div class="adv-head">
          <div class="eyebrow">PREFERENCE CALIBRATION &nbsp; / &nbsp; MODULE 03</div>
          <div class="row">
            <h1>审美偏好测试</h1>
            <button class="btn-sm btn-primary" onclick="go('plan')">查看实时推荐方案 →</button>
          </div>
          <p>先核对天琴海 28F 现状保留条件，再通过 6 组「固定灰砖、单次只变 1 个变量」的同场景对比校准真实喜好。</p>
        </div>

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

        <h2>步骤 2 · 单变量同场景对比测试</h2>
        <div class="ab-arena">
          <div class="row" style="flex-wrap:wrap;gap:8px">
            <strong>${isDone ? `已完成全部 ${total} 组单变量对比` : q.title}</strong>
            <div class="adv-inline">
              <span class="pill">进度 ${Math.min(step, total)} / ${total}</span>
              ${state.abTest.answers.length ? `<button class="btn-xs" onclick="RoomAdvisor.undoAB()">↩ 撤回上一步</button>` : ''}
              ${isDone ? `<button class="btn-xs" onclick="RoomAdvisor.resetAB()">重新测试</button>` : ''}
            </div>
          </div>
          <div class="ab-progress"><i style="width:${Math.round((Math.min(step, total) / total) * 100)}%"></i></div>

          ${isDone ? `
            <div style="text-align:center;padding:18px 8px">
              <h3>单变量偏好画像已生成</h3>
              <p style="margin:8px 0 16px">你的每一步选择都已精确计入推荐权重，可随时点击「撤回上一步」修改，或直接查看动态生成的装修方案。</p>
              <div class="adv-inline" style="justify-content:center">
                <button class="solid" onclick="go('plan')">进入「我的方案」查看推荐 →</button>
                <button class="soft" onclick="RoomAdvisor.undoAB()">↩ 撤回最后一题</button>
              </div>
            </div>
          ` : `
            <p style="font-size:13px;color:var(--adv-muted)">${esc(q.fixedDesc)}</p>
            <div class="ab-pair">
              <div class="ab-option">
                <canvas id="ab-canvas-left"></canvas>
                <div class="ab-option-cap">
                  <strong>A（左）· ${esc(q.left.label)}</strong>
                  <p>${esc(q.left.desc)}</p>
                </div>
              </div>
              <div class="ab-option">
                <canvas id="ab-canvas-right"></canvas>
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
              ${state.abTest.answers.length ? `<button onclick="RoomAdvisor.undoAB()">↩ 撤回上一步</button>` : ''}
            </div>
          `}
        </div>

        ${conflict ? renderConflictCard(conflict) : `
          <div class="panel">
            <strong>冲突自动追问机制</strong>
            <p>当你同时点赞了「木地板/暖木」类参考图元素、又锁定了「🔒 必须保留浅灰亮面地砖」时，此处会自动弹出冲突追问卡片，帮你拆清真正喜欢的是木色家具、温暖氛围还是地板脚感。</p>
          </div>`}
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

  // ==================== 视图渲染：模块 4 我的装修方案 ====================
  function renderPlanView() {
    const rec = computeRecommendations();
    const p1 = rec.primary;
    const p2 = rec.secondary;
    const lockGray = state.constraints.grayTile.status === 'lock';

    return `
      <section class="adv-section">
        <div class="adv-head">
          <div class="eyebrow">PERSONALIZED PLAN &nbsp; / &nbsp; MODULE 04</div>
          <div class="row">
            <h1>我的装修方案</h1>
            <div class="adv-inline">
              <button class="btn-sm" onclick="RoomAdvisor.openCustomStyleModal()">基于当前偏好新建个人风格</button>
              <button class="btn-sm" onclick="go('quiz')">调整约束或重测</button>
            </div>
          </div>
          <p>严格先排除违反保留条件的做法，再结合你的灵感拆解与单变量测试结果实时重算（全部依据可追溯，优先可逆软装与少改动）。</p>
        </div>

        ${rec.excludedPractices.length ? `
          <div class="excl-strip">
            <strong>已按「🔒 必须保留」条件自动排除的冲突做法</strong>
            <ul>${rec.excludedPractices.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
          </div>` : ''}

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

  // ==================== 新建个人风格弹窗 ====================
  function openCustomStyleModal(fromItemId) {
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
    syncCustomStylesToAtlas();
    saveState();
    dlg.close();
    toast(`已创建个人风格「${name}」，已同步至风格图鉴与两两对比`);
    group = '自定义';
    go('home');
  }

  function deleteCustomStyle(atlasId) {
    const idx = state.customStyles.findIndex(c => c.atlasId === atlasId);
    if (idx < 0) return;
    const nm = state.customStyles[idx].name;
    if (!confirm(`确定删除自定义风格「${nm}」吗？`)) return;
    state.customStyles.splice(idx, 1);
    syncCustomStylesToAtlas();
    saveState();
    toast(`已删除自定义风格「${nm}」`);
    group = '全部';
    go('home');
  }

  // ==================== 备份导出 / 导入 / 清空 ====================
  function exportBackup() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `room-atlas-private-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast('已导出本机私有备份 JSON');
  }

  function importBackup(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const parsed = JSON.parse(ev.target.result);
        if (!parsed || typeof parsed !== 'object') throw new Error('无效格式');
        state = { ...defaultState(), ...parsed };
        syncCustomStylesToAtlas();
        saveState();
        render();
        toast('已成功恢复私有备份');
      } catch (e) {
        toast('备份文件解析失败，请确认是本工具导出的 JSON');
      }
    };
    reader.readAsText(file);
  }

  function clearAllData() {
    if (!confirm('确认清空全部个人灵感、偏好测试记录、自定义风格与本机 API 配置吗？此操作不可撤销（原有 20 种公共风格不受影响）。')) return;
    localStorage.removeItem(STORAGE_KEY);
    state = defaultState();
    expandedIds.clear();
    syncCustomStylesToAtlas();
    group = '全部';
    render();
    toast('已彻底清空全部本地个人数据');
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
          const k = set;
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
      <div class="grid">${grid() || `<div class="adv-box" style="grid-column:1/-1;text-align:center;padding:28px">暂无自定义个人风格。<button class="link" onclick="RoomAdvisor.openCustomStyleModal()">立即新建一个个人风格 →</button></div>`}</div>`;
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

  window.render = function () {
    syncCustomStylesToAtlas();
    const navMap = { home: 0, detail: 0, compare: 1, inspire: 2, quiz: 3, plan: 4 };
    const activeIdx = navMap[mode] ?? 0;
    document.querySelectorAll('nav button').forEach((b, k) => b.classList.toggle('on', k === activeIdx));

    if (mode === 'home') main.innerHTML = home();
    else if (mode === 'detail') main.innerHTML = info(cur);
    else if (mode === 'compare') main.innerHTML = versus();
    else if (mode === 'inspire') main.innerHTML = renderInspireView();
    else if (mode === 'quiz') main.innerHTML = renderQuizView();
    else if (mode === 'plan') main.innerHTML = renderPlanView();

    draw(main);

    if (mode === 'quiz' && state.abTest.step < AB_QUESTIONS.length) {
      const q = AB_QUESTIONS[state.abTest.step];
      drawABScene(document.getElementById('ab-canvas-left'), q.id, 'left');
      drawABScene(document.getElementById('ab-canvas-right'), q.id, 'right');
    }
  };

  // ==================== 公共交互接口 ====================
  window.RoomAdvisor = {
    getState: () => state,
    computeRecommendations,
    detectWoodFloorConflict,
    loadSamples: loadPublicSamples,
    handleFiles: addUploadedFiles,
    handleLinks: () => {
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
        gEl.innerHTML = grid() || `<div class="adv-box" style="grid-column:1/-1;text-align:center;padding:28px">暂无自定义个人风格。<button class="link" onclick="RoomAdvisor.openCustomStyleModal()">立即新建一个个人风格 →</button></div>`;
        draw(gEl);
      }
    },
    toggleExpand: id => {
      if (expandedIds.has(id)) expandedIds.delete(id);
      else expandedIds.add(id);
      render();
    },
    deleteInspiration: id => {
      state.inspirations = state.inspirations.filter(x => x.id !== id);
      expandedIds.delete(id);
      saveState();
      render();
      toast('已删除该条灵感');
    },
    changeItemSourceType: (id, newType) => {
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
      const item = state.inspirations.find(x => x.id === id);
      if (!item || item.sourceType === '平面图纸' || !item.elements[key]) return;
      item.elements[key].vote = item.elements[key].vote === vote ? null : vote;
      saveState();
      render();
    },
    editElement: (id, key, val) => {
      const item = state.inspirations.find(x => x.id === id);
      if (!item || !item.elements[key]) return;
      item.elements[key].value = val;
      item.elements[key].basis = '人工确认';
      saveState();
    },
    toggleMixTag: (id, tagName) => {
      const item = state.inspirations.find(x => x.id === id);
      if (!item) return;
      item.mixTags = item.mixTags || [];
      const idx = item.mixTags.indexOf(tagName);
      if (idx >= 0) item.mixTags.splice(idx, 1);
      else item.mixTags.push(tagName);
      saveState();
      render();
    },
    runAIVision: runAIVisionAnalysis,
    saveAIConfig: () => {
      state.aiConfig = {
        provider: document.getElementById('ai-provider')?.value || 'openai',
        endpoint: (document.getElementById('ai-endpoint')?.value || '').trim(),
        model: (document.getElementById('ai-model')?.value || '').trim(),
        apiKey: (document.getElementById('ai-key')?.value || '').trim(),
        consented: !!document.getElementById('ai-consent')?.checked
      };
      saveState();
      render();
    },
    setConstraint: (key, status) => {
      if (!state.constraints[key]) return;
      state.constraints[key].status = status;
      state.inspirations.forEach(computeItemStyleMatches);
      saveState();
      render();
    },
    answerAB: choice => {
      if (state.abTest.step >= AB_QUESTIONS.length) return;
      const q = AB_QUESTIONS[state.abTest.step];
      state.abTest.answers.push({ qId: q.id, choice });
      state.abTest.step++;
      saveState();
      render();
    },
    undoAB: () => {
      if (!state.abTest.answers.length) return;
      state.abTest.answers.pop();
      state.abTest.step = Math.max(0, state.abTest.answers.length);
      saveState();
      render();
      toast('已精确撤回上一步并恢复评分');
    },
    resetAB: () => {
      state.abTest.answers = [];
      state.abTest.step = 0;
      saveState();
      render();
    },
    toggleConflictAnswer: optId => {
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
        `<button onclick="go('plan')">我的方案</button>`
      ].join('');
    }
    syncCustomStylesToAtlas();
    render();
  }

  init();
})();
