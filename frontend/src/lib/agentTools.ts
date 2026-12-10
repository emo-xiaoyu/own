/** AI 智能体工具状态行的中文标签（桌面端与手机端共用） */
export const TOOL_LABELS: Record<string, string> = {
  // 全站概览
  get_workbench_overview: "正在汇总工作台全局状态…",
  // 知识库 & 笔记
  search_knowledge: "正在检索知识库…",
  list_notes: "正在查看笔记列表…",
  create_note: "正在保存笔记…",
  // 待办
  list_todos: "正在查询待办事项…",
  create_todo: "正在创建待办…",
  complete_todo: "正在更新待办状态…",
  // 项目看板
  list_projects: "正在查看项目看板…",
  create_project_task: "正在创建项目任务…",
  update_project_task_status: "正在更新看板任务状态…",
  // 学习空间
  list_learning_items: "正在查看学习空间…",
  create_learning_item: "正在生成学习指南与闪卡…",
  // 复盘 & 编程
  list_digests: "正在查阅复盘摘要…",
  list_coding_tasks: "正在查看云端编程任务…",
  create_coding_task: "正在派发云端编程任务…",
  // 联网、时间与记忆
  web_search: "正在联网搜索…",
  fetch_url: "正在阅读网页…",
  get_current_time: "正在查看时间…",
  remember: "正在写入长期记忆…",
  recall_memories: "正在回忆…",
};

/** 桌面端与手机端通用的全站中枢快捷指令 */
export const WORKBENCH_QUICK_PROMPTS = [
  { label: "🧭 工作台概览", text: "帮我看看今天工作台的整体情况，并给出优先行动建议。" },
  { label: "📋 查待办", text: "列出我目前未完成的待办，按优先级排一下。" },
  { label: "🗂️ 项目看板", text: "查看我当前活跃项目的进度和待办任务。" },
  { label: "📚 加入学习", text: "我想系统学习一个新主题，请帮我加入学习空间并生成闪卡：" },
  { label: "💻 派发开发", text: "帮我查看最近的编程任务，或给项目派发一个新的云端开发任务：" },
  { label: "📝 记灵感", text: "帮我记一条笔记：" },
];
