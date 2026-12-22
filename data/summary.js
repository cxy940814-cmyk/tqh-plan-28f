/**
 * 天琴海家装交付门户 · 项目总览共享数据
 * 视觉方案与采购预算分区管理，所有尺寸以现场复尺为准。
 */
(function (global) {
  'use strict';

  global.TQH_SUMMARY = {
    updatedAt: '2026-12-22',
    project: {
      name: '国贸天琴海 28F',
      location: '厦门 · 湖里',
      floor: '28 层',
      grossArea: '约 98 ㎡',
      usableArea: '约 70 ㎡',
      occupancy: '当前 2 人居住',
      capacityReserve: '家电与收纳预留未来三大一小',
      styleCount: '4 套完整风格',
      smartEcosystem: ['米家', 'Apple 家庭', 'Home Assistant'],
      roomLayout: [
        {
          room: '主卧 A',
          tag: '1.8m 床 · 转角窗',
          note: '保留原转角窗采光，试摆 1.8 米床与一门到顶定制衣柜'
        },
        {
          room: '次卧 B',
          tag: '1.5m 床 · 低窗台',
          note: '适配左宽右窄黑框低窗台与右侧护栏，试摆 1.5 米齐边床'
        },
        {
          room: '书房 C',
          tag: '独立书房 · 可选下翻床',
          note: '北侧办公书桌 + 东侧可选下翻柜床，兼顾日常办公与客卧弹性'
        },
        {
          room: '封闭阳台',
          tag: '洗烘 + 自动上下水扫地机',
          note: '预留独立热泵洗烘双机位与薄嵌自动上下水扫地机舱位，核对水电与门轨余量'
        }
      ],
      principles: [
        '原始户型与自家硬装优先',
        '清掉租户家具家电，严禁依据租户家具定尺寸',
        '视觉方案不能代替现场量房复尺',
        '视觉效果展示与采购预算分开管理'
      ]
    },

    retained: {
      fixedHardscape: [
        { name: '玄关柜', note: '固定硬装保留' },
        { name: '厨房橱柜', note: '固定硬装保留' },
        { name: '两卫硬装', note: '主卫、公卫保留' }
      ],
      appliances: [
        { name: '油烟机', location: '厨房右侧', status: '已有留用' },
        { name: '燃气灶具', location: '厨房右侧嵌入式双灶', status: '已有留用' },
        { name: '洗碗机', location: '厨房橱柜内', status: '已有留用' },
        { name: '净水器', location: '厨房水槽下', status: '已有留用' },
        { name: '空调', location: '既有配置', status: '已有留用' },
        { name: '热水器', location: '既有配置', status: '已有留用' }
      ]
    },

    modules: [
      {
        tabId: 'totalBudget',
        title: '全屋装修总预算',
        category: '总账与软装',
        status: '46 项可调',
        statusTone: 'must',
        headline: '覆盖定制柜、墙面、软装家具、家电、智能弱电与杂项六大分部',
        budget: '务实 ¥78k · 均衡推荐 ¥118k · 品质升级 ¥218k（自由改价）',
        highlights: [
          '配齐 1.8m / 1.5m 床与床垫、高脚沙发、餐桌椅、工学椅、窗帘与灯具',
          '一键切换三档预算策略、设预算红线预警，支持 CSV / JSON 导出与打印',
          '明确玄关柜、厨房橱柜及 6 项既有家电 ¥0 留用，避免重复计费'
        ],
        nextAction: '按现场复尺与实谈报价随时微调单价与开关，守住总预算红线'
      },
      {
        tabId: 'cabinets',
        title: '全屋定制柜',
        category: '硬装定制',
        status: '约 22–26 ㎡',
        statusTone: 'plan',
        headline: '扣除保留玄关柜与厨房橱柜，规划餐边、电视、双卧衣柜、书房与阳台伴侣柜',
        budget: '本土工厂 ¥700–1,050/㎡ · 一线 ¥1,100–1,600/㎡ · 进口 ¥1,600–2,400/㎡',
        highlights: [
          '支持书房「无床书柜书桌」与「下翻柜床组合」一键切换对比造价',
          '阳台伴侣柜预留 500×600×400mm 扫地机薄嵌自动上下水舱位',
          '透明列明见光板、抽屉、拉直器、PUR 防潮封边等 7 项常见增项'
        ],
        nextAction: '量房后回填各面墙净宽与梁柱高度，邀 2–3 家工厂与品牌同口径报价'
      },
      {
        tabId: 'paint',
        title: '墙面涂刷',
        category: '墙面工程',
        status: '约 167 ㎡',
        statusTone: 'plan',
        headline: '套内 70㎡ 扣除厨卫阳台瓷砖与门窗洞口，透明估算全屋净涂刷面积',
        budget: '全屋乳胶漆 · 乳胶漆+局部艺术漆（推荐均衡） · 全屋艺术漆实时对比',
        highlights: [
          '结合厦门回南天高湿气候对比耐潮防霉、耐擦洗、修补难度与腻子成本',
          '支持调节层高、柜后防潮底漆开关及局部艺术漆点缀面积',
          '内置翻新基层排查与强光斜照验收清单'
        ],
        nextAction: '交房后排查原墙面腻子是否起粉空鼓，再定是否全屋铲除重刮耐水腻子'
      },
      {
        tabId: 'robot',
        title: '扫地机器人',
        category: '专项选购',
        status: '必购',
        statusTone: 'must',
        headline: '米家 5 vs 6 Max 国行薄嵌上下水版，优先米家 5，常开火湿污多再看 6 Max',
        budget: '目标 1,800–3,000 元 · 预算参考 3,300 元（含安装预留）',
        highlights: [
          '落位封闭阳台洗衣柜旁，仅考虑国行薄嵌自动上下水版',
          '米家 5（79 mm 机身、双圆盘）经济稳妥；6 Max（活水滚筒）重湿污更强',
          '家具底高同步预留 ≥12–14 cm 或全落地封底，减少清扫死角'
        ],
        nextAction: '核对洗衣柜旁净空（建议宽 500 × 深 600 × 高 400 mm）、独立冷水角阀与门轨高度'
      },
      {
        tabId: 'tv',
        title: '客厅电视',
        category: '专项选购',
        status: '85″ 推荐',
        statusTone: 'pending',
        headline: '暂定 85 英寸，以小米 S Pro 2026 为基准，兼顾系统流畅度与性价比',
        budget: '裸机目标 5,000 元 · 含挂装与辅材约 5,500 元',
        highlights: [
          '观影距离与客餐厅开间匹配 85 英寸主流大屏规格',
          '重点关注控光分区、无开机广告体验与米家生态联动',
          '配合书房 C 直连客厅的影音专线预留 HDMI 接入'
        ],
        nextAction: '现场复核客厅右墙接线盒、挂架承重墙体以及 85 寸进电梯与入户通道尺寸'
      },
      {
        tabId: 'fridge',
        title: '冰箱',
        category: '专项选购',
        status: '500L 级',
        statusTone: 'pending',
        headline: '500L 级主力容量，兼顾两人日常与未来三大一小囤货，聚焦美的 / 海尔 / 米家',
        budget: '实用方案约 3,500 元 · 升级方案约 4,500 元',
        highlights: [
          '优先双系统或低串味风道、超薄平嵌 / 零嵌散热结构',
          '按实际机身深度、开门角度和两侧散热余量选型',
          '对比能耗静音与冷藏 / 冷冻变温区实用性'
        ],
        nextAction: '现场实测冰箱预留位净宽、净深、净高与门扇开启干涉，锁定最终机身厚度'
      },
      {
        tabId: 'laundry',
        title: '洗烘',
        category: '专项选购',
        status: '独立热泵',
        statusTone: 'pending',
        headline: '封闭阳台预留双机位，优先米家热泵洗烘套装，应对厦门回南天与家庭增量',
        budget: '套装预算参考 5,500–6,500 元',
        highlights: [
          '独立热泵烘干应对厦门高湿天气，减少阳台晾晒占用',
          '双机位叠放或并排同步协调薄嵌扫地机基站位置',
          '优先接入米家 App，支持洗烘联动与完成提醒'
        ],
        nextAction: '量清封闭阳台上下水点位、插座回路、窗户开启方向与扫地机并行空间'
      },
      {
        tabId: 'smarthome',
        title: '智能家居',
        category: '生态规划',
        status: '三平台协同',
        statusTone: 'plan',
        headline: '米家 + Home Assistant + Apple 家庭三平台协同，内置 60 项可调场景与设备清单',
        budget: '按需分阶段落地，既有硬件优先，避免重复购置网关',
        highlights: [
          '米家负责基础设备控制与排程，HA 负责跨平台自动化中枢',
          '通过 HomeKit Bridge 将已验证实体映射到 Apple 家庭与 Siri',
          '书房 C 常开设备可承载 HA，单一平台管定时防冲突'
        ],
        nextAction: '收房后实测全屋尤其是封闭阳台 2.4 GHz Wi-Fi 覆盖，再逐项勾选落地设备'
      },
      {
        tabId: 'network',
        title: '网络与影音',
        category: '弱电移交',
        status: '4 LAN + 1 AV',
        statusTone: 'plan',
        headline: '4 条 Cat6A 网线汇聚核心弱电 + 1 条书房 C 直连客厅电视影音专线',
        budget: '弱电辅材与网线按现场点位实测核定',
        highlights: [
          '核心路由与交换汇聚清晰，保障全屋高速有线回程与低延迟',
          '书房 C 到客厅电视墙独立影音专线，满足大屏串流与主机直连需求',
          '为 NAS、Home Assistant 主机及无线 AP 预留有线口与散热空间'
        ],
        nextAction: '对照弱电箱与各房间暗盒位置，现场确认穿管路径与模块端接方案'
      },
      {
        tabId: 'checklist',
        title: '现场复尺单',
        category: '现场移交',
        status: '可打印留档',
        statusTone: 'must',
        headline: '逐项登记电梯通道、阳台水电、冰箱净空、85″ 电视墙与房间实测尺寸',
        budget: '收房现场带尺逐项核验，自动保存本机并支持 A4 打印',
        highlights: [
          '汇总封闭阳台扫地机与洗烘位、冰箱预留位及 28 楼货梯入户尺寸红线',
          '内置自动尺寸校验提示与拍照留档清单，避免下单后进不去或装不下',
          '一键导出 JSON 备份，方便与设计师、定制厂、水电师傅同步'
        ],
        nextAction: '收房当天携卷尺与本清单逐项实测填表，作为定制与家电下单最终依据'
      }
    ]
  };
})(window);
