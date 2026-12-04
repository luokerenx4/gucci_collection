import type { ReadingTrack, ThemeConfig } from '../types';

export const THEMES: ThemeConfig[] = [
  {
    id: 'harness-rsi',
    code: 'T01',
    label: 'Harness 自进化与闭环训练',
    enLabel: 'HARNESS & RSI',
    description: '将插件化 Harness、任务合成、轨迹诊断与回溯探索接入自我改进循环。',
  },
  {
    id: 'skill-evolution',
    code: 'T02',
    label: '技能内化与跨任务演化',
    enLabel: 'SKILL EVOLUTION',
    description: '从参数内化（SKILL0）到内外协同（Skill0.5）、技能库共演化（Skill1 / SkillRise / EvolvingBrain）。',
  },
  {
    id: 'rl-value',
    code: 'T03',
    label: 'RL 算法、价值模型与自蒸馏',
    enLabel: 'RL & VALUE MODELS',
    description: '围绕 rollout 预算分配、通用价值先验、异步 RL 校正、自验证与在线/递归自蒸馏展开。',
  },
  {
    id: 'env-eval-robustness',
    code: 'T04',
    label: '环境合成、评委与鲁棒性',
    enLabel: 'ENV & EVALUATION',
    description: '构建可交互合成环境、带噪鲁棒评测、环境感知评委 Agent 与个性化长程交互基准。',
  },
  {
    id: 'memory-context',
    code: 'T05',
    label: '长程记忆与视觉上下文',
    enLabel: 'LONG-HORIZON MEMORY',
    description: '让长上下文 Agent 可回溯早先信息，或将长程记忆压缩为版式感知的视觉表示。',
  },
  {
    id: 'openworld-embodied',
    code: 'T06',
    label: '开放世界、多模态与世界模型',
    enLabel: 'OPEN-WORLD & EMBODIED',
    description: '横跨 Minecraft 探索、GUI 因果中期训练、游戏求解器、物理世界模型、实景城市与机器人评测。',
  },
  {
    id: 'foundation-early',
    code: 'T07',
    label: '基础模型、代码与早期对齐/RAG',
    enLabel: 'FOUNDATION & EARLY',
    description: '涵盖蚂蚁时期约束 RL 与 RAG、字节 Seed-Coder 以及美团 LongCat 系列核心技术报告。',
  },
];

export const THEME_MAP: Record<string, ThemeConfig> = Object.fromEntries(
  THEMES.map((t) => [t.id, t])
);

export const SECTIONS: { id: string; code: string; shortLabel: string; era: string }[] = [
  { id: '2023　蚂蚁：从预算决策到偏好与工具', code: '01', shortLabel: '2023 · 蚂蚁', era: '预算决策 / 偏好 / 工具' },
  { id: '2024　蚂蚁：一篇优化 RAG，一篇评测 RAG', code: '02', shortLabel: '2024 · 蚂蚁', era: '长问答 RAG 优化与评测' },
  { id: '2025　从字节 Seed 到美团 LongCat', code: '03', shortLabel: '2025 · Seed → LongCat', era: '代码 / 推理基座 / 早期记忆' },
  { id: '2026 年 Q1　美团：推理模型、环境合成与评测', code: '04', shortLabel: '2026 Q1 · 美团', era: '2601 推理 / 价值模型 / 环境' },
  { id: '2026 年 Q2　技能、评委与训练系统', code: '05', shortLabel: '2026 Q2 · 美团', era: 'Skill 系列 / DORA / 开放世界' },
  { id: '2026 年 Q3　从回合级反馈到开放世界', code: '06', shortLabel: '2026 Q3 · 开放世界', era: '自蒸馏 / 空间智能 / PluginRSI' },
  { id: '2026 年 Q4　游戏 Harness、长程任务与个人智能体', code: '07', shortLabel: '2026 Q4 · Harness / ArkEvo', era: 'ClawLoop / KPHarness / 个人智能体' },
];

export const READING_TRACKS: ReadingTrack[] = [
  {
    id: 'track-judgment',
    code: 'R01',
    title: '校长本人的研究判断',
    subtitle: '先听两场完整公开表达，再对照论文看取舍',
    question: '长程任务到底需要怎样的环境、信息管理与算法配合？谁来定义任务完成？',
    itemIds: ['event-2026-09-12', 'event-2026-10-31'],
    sourceNote: '沿用编目底稿合读索引：两场均为本人第一人称发言，适合与多人署名论文对照阅读。',
  },
  {
    id: 'track-rlhf-frontier',
    code: 'R02',
    title: '从 RLHF 读进 Agentic RL 前沿',
    subtitle: '单条偏好 → 预算分配 → 稀疏先验 → 异步系统与滞后校正',
    question: '单条回答的反馈怎么用？有限 rollout 分给谁？样本极少时基线怎么估？异步训练旧轨迹如何稳住？',
    itemIds: ['2312.02554', '2602.03048', '2602.03584', '2603.10848', '2604.26256', '2610.09597'],
    sourceNote: '在底稿《ULMA》→《CoBA-RL》→《V₀.₅》主线上补全 V₀、DORA 与 COPC。',
  },
  {
    id: 'track-ludens-harness',
    code: 'R03',
    title: '把工程问题变成 Harness 实验',
    subtitle: '探索里程碑 → 插件化递归改进 → 闭环合成 → 主动探测沙箱',
    question: '拿同一段失败录像问三遍：任务卡在哪、允许改什么、怎样证明改动有效？',
    itemIds: ['2605.30931', '2609.32423', '2610.14118', '2610.19686', '2610.27417'],
    sourceNote: '在底稿《MineExplorer》→《PluginRSI》→《KPHarness》主线上补入 ClawLoop 与 Interlock。',
  },
  {
    id: 'track-skill-arc',
    code: 'R04',
    title: '技能系统四部曲',
    subtitle: '参数内化 → 分布外协同 → 统一演化 → 跨任务迁移与分层技能',
    question: 'Agent 什么时候该把技能背进参数，什么时候该查外部技能库，又如何在跨任务序列中持续进化？',
    itemIds: ['2604.02268', '2605.28424', '2605.06130', '2607.26784', '2610.20786'],
    sourceNote: '串联 SKILL0、Skill0.5、Skill1、SkillRise 与 EvolvingBrain 五篇技能核心论文。',
  },
  {
    id: 'track-distill-credit',
    code: 'R05',
    title: '长程信用分配与自蒸馏',
    subtitle: '自验证 → 条件自蒸馏 → 决策证据 Token → 负组挽救 → 递归自蒸馏',
    question: '长轨迹只有最终一个 0/1 总分时，如何给中间每一步补出密集、低方差的梯度信号？',
    itemIds: ['2602.07594', '2605.15155', '2606.22830', '2608.00782', '2608.05987'],
    sourceNote: '梳理团队在 2026 年持续深耕的密集反馈与自蒸馏方法论。',
  },
];

export const CATALOG_NOTES = [
  {
    title: '作者身份与中英文署名',
    body: '中文公开报道对应宋勰睿与顾奇，OpenReview 作者检索将 Xierui Song 与 Qi Gu 两个英文署名关联在同一身份下；遇到常见姓名 Qi Gu 时，均对照单位、合作作者群与对应会议版本核实。',
    links: [
      { label: 'OpenReview 作者记录', url: 'https://openreview.net/search?term=~Xierui_SONG1&content=authors' },
      { label: '早期 DBLP 目录', url: 'https://dblp.org/pid/340/8579.html' },
    ],
  },
  {
    title: '作者顺序与日期口径',
    body: '日期采用最早公开记录（通常为 arXiv 初稿提交日；WSDM 预算分配取会议月份，ULMA 取 OpenReview 投稿日）。作者顺位默认依所链 arXiv 快照版本，同题会议版不重复计数（例如《VitaBench》ICLR 版为 6/8，arXiv 版为 6/16）。',
    links: [],
  },
  {
    title: '从成员到负责人与共同通讯',
    body: '字节 Seed-Coder 报告第 7 节留有成员分工（星号标示已离开团队）；美团 LongCat-Flash-Thinking-2601 公开嘉宾资料列顾奇为模型负责人；多所高校合作论文另有共同通讯标记。通讯身份本身不直接对应代码分工。',
    links: [
      { label: 'Seed-Coder 贡献表 p.41', url: 'https://arxiv.org/pdf/2506.03524#page=41' },
      { label: 'LongCat 嘉宾简介', url: 'https://cn.technode.com/post/partner/agenticaicon-2026/' },
    ],
  },
  {
    title: '离职时间线与 ArkEvo 衔接',
    body: '2026 年 8 月出现离开美团创业的报道；9 月上传的《PluginRSI》项目页仍将宋列在美团，10 月 31 日易论 AI 访谈使用 ArkEvo 创始人头衔。ArkEvo 名下公开项目 Ludens 保留为机构背景，不计入个人署名论文数。',
    links: [
      { label: 'PluginRSI 代码库', url: 'https://github.com/syr-cn/PluginRSI' },
      { label: 'ArkEvo Ludens', url: 'https://github.com/Arkevo-Lab/Ludens' },
    ],
  },
  {
    title: '2026-12-04 会议录用全量核查补录',
    body: '对底稿中 29 篇标为「预印本」的论文逐篇联网复核 ACL Anthology、NeurIPS 官网与 OpenReview，补录 5 篇新确认录用顶会（DORA → NeurIPS 2026；Distill Where You Fail → EMNLP 2026 主会；TopoCurate、SKILL0、Skill0.5 → EMNLP 2026 Findings），并标注 7 篇处于 ICLR 2027 公开在审状态的论文（CoBA-RL、VitaBench 2.0、Learning to Act under Noise、CAST、AgentOPSD、UrbanGround、PluginRSI）。',
    links: [],
  },
];
