const STORAGE_KEY = "meetflow-ai-state-v1";

const demoTranscript = `张三：今天我们评审视频会议助手的 MVP，目标是先覆盖会前准备、纪要生成和会后跟进。
李四：研发侧本周五前可以完成前端页面和本地数据存储，但语音转写暂时不接第三方接口。
王五：运营希望纪要里必须区分关键结论、待办事项和风险点，不然会后仍然需要人工二次整理。
赵六：设计稿明天下午给出第一版，重点是任务看板和会议效率数据面板。
张三：上线前要补一组演示数据，方便面试官快速体验完整流程。
李四：我负责在周五前完成任务抽取规则，优先识别负责人、截止时间、优先级。
王五：需要注意，如果待办没有负责人或截止时间，系统要自动标为风险项。
赵六：下周一我们再开一次复盘会，确认是否需要加入导出 Markdown 和会议模板。`;

const seedMeetings = [
  {
    id: crypto.randomUUID(),
    title: "产品评审会",
    goal: "确定视频会议助手 MVP 范围，沉淀可演示的会议闭环流程",
    people: "产品经理、前端研发、运营、设计",
    context:
      "当前办公会议存在信息分散、纪要整理耗时、待办责任不清和会后跟进弱的问题。作品需要体现轻量级、AI 化和可落地的产品闭环。",
    transcript: demoTranscript,
    agenda: "",
    minutes: "",
    tasks: []
  }
];

let state = loadState();
let activeId = state.activeId || state.meetings[0].id;

const els = {
  meetingList: document.querySelector("#meetingList"),
  pageTitle: document.querySelector("#pageTitle"),
  metricMeetings: document.querySelector("#metricMeetings"),
  metricTasks: document.querySelector("#metricTasks"),
  metricDone: document.querySelector("#metricDone"),
  metricRisk: document.querySelector("#metricRisk"),
  meetingTitle: document.querySelector("#meetingTitle"),
  meetingGoal: document.querySelector("#meetingGoal"),
  meetingPeople: document.querySelector("#meetingPeople"),
  meetingContext: document.querySelector("#meetingContext"),
  transcriptInput: document.querySelector("#transcriptInput"),
  agendaOutput: document.querySelector("#agendaOutput"),
  minutesOutput: document.querySelector("#minutesOutput"),
  readinessBadge: document.querySelector("#readinessBadge"),
  summaryBadge: document.querySelector("#summaryBadge"),
  kanbanBoard: document.querySelector("#kanbanBoard"),
  qualityOutput: document.querySelector("#qualityOutput"),
  qualityScore: document.querySelector("#qualityScore"),
  statusBars: document.querySelector("#statusBars")
};

document.querySelector("#newMeetingBtn").addEventListener("click", createMeeting);
document.querySelector("#loadDemoBtn").addEventListener("click", loadDemo);
document.querySelector("#meetingForm").addEventListener("submit", saveMeeting);
document.querySelector("#agendaBtn").addEventListener("click", generateAgenda);
document.querySelector("#generateMinutesBtn").addEventListener("click", generateMinutes);
document.querySelector("#extractTasksBtn").addEventListener("click", () => {
  const meeting = getActiveMeeting();
  meeting.tasks = extractTasks(meeting.transcript || els.transcriptInput.value);
  persistAndRender();
});
document.querySelector("#clearTranscriptBtn").addEventListener("click", () => {
  els.transcriptInput.value = "";
  const meeting = getActiveMeeting();
  meeting.transcript = "";
  meeting.minutes = "";
  meeting.tasks = [];
  persistAndRender();
});
document.querySelector("#exportBtn").addEventListener("click", exportMarkdown);

document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((item) => item.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach((panel) => panel.classList.remove("active"));
    tab.classList.add("active");
    document.querySelector(`#${tab.dataset.tab}Panel`).classList.add("active");
  });
});

render();

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved?.meetings?.length) return saved;
  } catch {
    // Fall back to seed data.
  }
  return { meetings: seedMeetings, activeId: seedMeetings[0].id };
}

function persist() {
  state.activeId = activeId;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function persistAndRender() {
  persist();
  render();
}

function getActiveMeeting() {
  return state.meetings.find((meeting) => meeting.id === activeId) || state.meetings[0];
}

function createMeeting() {
  const meeting = {
    id: crypto.randomUUID(),
    title: "新的会议",
    goal: "",
    people: "",
    context: "",
    transcript: "",
    agenda: "",
    minutes: "",
    tasks: []
  };
  state.meetings.unshift(meeting);
  activeId = meeting.id;
  persistAndRender();
}

function loadDemo() {
  const meeting = getActiveMeeting();
  meeting.title = "视频会议助手 MVP 评审";
  meeting.goal = "确定核心功能、上线范围和会后任务责任";
  meeting.people = "张三（产品）、李四（研发）、王五（运营）、赵六（设计）";
  meeting.context =
    "用户在视频会议中常遇到信息分散、纪要整理慢、待办遗漏、负责人不清和会后跟进弱的问题。本次会议聚焦 MVP 范围与演示闭环。";
  meeting.transcript = demoTranscript;
  meeting.agenda = buildAgenda(meeting);
  meeting.minutes = buildMinutes(meeting.transcript, meeting);
  meeting.tasks = extractTasks(meeting.transcript);
  persistAndRender();
}

function saveMeeting(event) {
  event.preventDefault();
  const meeting = getActiveMeeting();
  meeting.title = els.meetingTitle.value.trim() || "未命名会议";
  meeting.goal = els.meetingGoal.value.trim();
  meeting.people = els.meetingPeople.value.trim();
  meeting.context = els.meetingContext.value.trim();
  meeting.transcript = els.transcriptInput.value.trim();
  persistAndRender();
}

function generateAgenda() {
  const meeting = getActiveMeeting();
  meeting.title = els.meetingTitle.value.trim() || meeting.title;
  meeting.goal = els.meetingGoal.value.trim();
  meeting.people = els.meetingPeople.value.trim();
  meeting.context = els.meetingContext.value.trim();
  meeting.agenda = buildAgenda(meeting);
  persistAndRender();
}

function generateMinutes() {
  const meeting = getActiveMeeting();
  meeting.transcript = els.transcriptInput.value.trim();
  meeting.minutes = buildMinutes(meeting.transcript, meeting);
  meeting.tasks = extractTasks(meeting.transcript);
  persistAndRender();
}

function buildAgenda(meeting) {
  const context = meeting.context || "暂无背景资料";
  const goal = meeting.goal || "明确会议目标和后续行动";
  const keywords = detectKeywords(`${meeting.title} ${goal} ${context}`);
  const riskLine = keywords.includes("上线")
    ? "确认上线节奏、灰度范围和异常回滚责任。"
    : "确认关键风险、责任人和下一步检查时间。";

  return [
    {
      title: "会议目标",
      items: [goal, "将讨论结果沉淀为可执行任务，而不是停留在口头结论。"]
    },
    {
      title: "建议议程",
      items: [
        "同步背景资料和上次遗留问题。",
        "确认本次必须形成决策的议题。",
        "逐项讨论需求范围、资源约束和交付时间。",
        riskLine
      ]
    },
    {
      title: "会前准备",
      items: [
        "准备关键数据、用户反馈或项目现状。",
        "提前确认参会人是否覆盖产品、研发、设计和业务侧。",
        "列出需要会上拍板的问题，避免会议发散。",
        `重点关注：${keywords.join("、") || "目标、责任、时间、风险"}。`
      ]
    }
  ];
}

function buildMinutes(transcript, meeting) {
  if (!transcript) {
    return [
      { title: "会议摘要", items: ["暂无会议转写文本。"] },
      { title: "关键结论", items: [] },
      { title: "风险与开放问题", items: ["需要补充会议记录后再进行分析。"] }
    ];
  }

  const lines = splitLines(transcript);
  const decisions = lines.filter((line) => /(确定|确认|决定|必须|需要|目标|范围|上线|暂时不)/.test(line));
  const risks = lines.filter((line) => /(风险|注意|不然|遗漏|没有|暂时不|问题)/.test(line));
  const tasks = extractTasks(transcript);
  const keywords = detectKeywords(transcript);

  return [
    {
      title: "会议摘要",
      items: [
        `${meeting.title || "本次会议"}围绕${meeting.goal || "会议目标"}展开，讨论重点集中在${keywords.slice(0, 4).join("、") || "任务分工、交付节奏和风险控制"}。`,
        `系统识别到 ${tasks.length} 个会后行动项，其中 ${tasks.filter((task) => task.priority === "高").length} 个为高优先级。`
      ]
    },
    {
      title: "关键结论",
      items: pickTop(decisions, 5)
    },
    {
      title: "待办事项",
      items: tasks.map((task) => `${task.owner} - ${task.title} - ${task.deadline}`)
    },
    {
      title: "风险与开放问题",
      items: pickTop(risks, 4)
    }
  ];
}

function extractTasks(text) {
  if (!text) return [];
  const lines = splitLines(text);
  const taskLines = lines.filter((line) => /(负责|完成|给出|确认|补|上线|下周|本周|明天|周五|截止|需要)/.test(line));

  return taskLines.slice(0, 8).map((line, index) => {
    const owner = parseOwner(line) || "待分配";
    const deadline = parseDeadline(line) || "待确认";
    const title = parseTaskTitle(line);
    const highRisk = deadline === "待确认" || owner === "待分配" || /(上线|风险|必须|截止|周五)/.test(line);
    return {
      id: crypto.randomUUID(),
      title,
      owner,
      deadline,
      priority: highRisk ? "高" : /(明天|下周|确认)/.test(line) ? "中" : "低",
      status: index < 2 ? "todo" : index === 2 ? "doing" : "todo",
      risk: owner === "待分配" || deadline === "待确认" ? "缺少负责人或截止时间" : highRisk ? "需重点跟进" : ""
    };
  });
}

function parseOwner(line) {
  const colon = line.match(/^([^：:]{2,6})[：:]/);
  if (colon) return colon[1].trim();
  const owner = line.match(/([\u4e00-\u9fa5]{2,4})负责/);
  return owner?.[1]?.trim();
}

function parseDeadline(line) {
  const matched = line.match(/(本周[一二三四五六日天]?|下周[一二三四五六日天]?|明天(?:上午|下午|晚上)?|今天(?:上午|下午|晚上)?|周[一二三四五六日天]|月底|上线前)/);
  return matched?.[1] || "";
}

function parseTaskTitle(line) {
  const clean = line.replace(/^([^：:]{2,6})[：:]/, "").trim();
  const afterOwner = clean.replace(/^我负责/, "").replace(/^[^，。；;]{0,10}负责/, "");
  return afterOwner
    .replace(/但.*$/, "")
    .replace(/，?优先.*$/, "")
    .replace(/。$/, "")
    .trim()
    .slice(0, 42) || "跟进会议事项";
}

function splitLines(text) {
  return text
    .split(/\n|。|；|;/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function detectKeywords(text) {
  const dictionary = ["会前准备", "会议纪要", "待办事项", "任务看板", "效率数据", "上线", "风险", "负责人", "截止时间", "优先级", "用户痛点", "产品范围"];
  return dictionary.filter((word) => text.includes(word)).slice(0, 6);
}

function pickTop(items, limit) {
  const cleaned = [...new Set(items.map((item) => item.replace(/^([^：:]{2,6})[：:]/, "").trim()))];
  return cleaned.slice(0, limit).length ? cleaned.slice(0, limit) : ["暂无明确记录。"];
}

function render() {
  const meeting = getActiveMeeting();
  renderMeetingList();
  fillMeetingForm(meeting);
  renderAgenda(meeting);
  renderMinutes(meeting);
  renderTasks(meeting);
  renderMetrics();
  renderInsights(meeting);
}

function renderMeetingList() {
  els.meetingList.innerHTML = "";
  const template = document.querySelector("#meetingItemTemplate");
  state.meetings.forEach((meeting) => {
    const node = template.content.firstElementChild.cloneNode(true);
    node.classList.toggle("active", meeting.id === activeId);
    node.querySelector("strong").textContent = meeting.title;
    node.querySelector("span").textContent = meeting.goal || "未设置会议目标";
    node.addEventListener("click", () => {
      activeId = meeting.id;
      persistAndRender();
    });
    els.meetingList.appendChild(node);
  });
}

function fillMeetingForm(meeting) {
  els.pageTitle.textContent = meeting.title;
  els.meetingTitle.value = meeting.title;
  els.meetingGoal.value = meeting.goal;
  els.meetingPeople.value = meeting.people;
  els.meetingContext.value = meeting.context;
  els.transcriptInput.value = meeting.transcript;
}

function renderAgenda(meeting) {
  if (!meeting.agenda) {
    els.readinessBadge.textContent = "待生成";
    els.agendaOutput.className = "rich-output empty-state";
    els.agendaOutput.textContent = "填写会议信息后生成议程和准备清单。";
    return;
  }
  els.readinessBadge.textContent = "已生成";
  els.agendaOutput.className = "rich-output";
  els.agendaOutput.innerHTML = renderSections(meeting.agenda);
}

function renderMinutes(meeting) {
  if (!meeting.minutes) {
    els.summaryBadge.textContent = "未生成";
    els.minutesOutput.className = "rich-output empty-state";
    els.minutesOutput.textContent = "会议纪要将在这里生成。";
    return;
  }
  els.summaryBadge.textContent = "已生成";
  els.minutesOutput.className = "rich-output";
  els.minutesOutput.innerHTML = renderSections(meeting.minutes);
}

function renderSections(sections) {
  return sections
    .map(
      (section) => `
        <h4>${escapeHtml(section.title)}</h4>
        <ul>${section.items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
      `
    )
    .join("");
}

function renderTasks(meeting) {
  const statuses = [
    ["todo", "待处理"],
    ["doing", "进行中"],
    ["done", "已完成"]
  ];
  els.kanbanBoard.innerHTML = "";
  statuses.forEach(([status, label]) => {
    const tasks = meeting.tasks.filter((task) => task.status === status);
    const column = document.createElement("section");
    column.className = "kanban-column";
    column.innerHTML = `<h4>${label}<span>${tasks.length}</span></h4><div class="task-stack"></div>`;
    const stack = column.querySelector(".task-stack");
    tasks.forEach((task) => stack.appendChild(renderTaskCard(task)));
    els.kanbanBoard.appendChild(column);
  });
}

function renderTaskCard(task) {
  const template = document.querySelector("#taskCardTemplate");
  const node = template.content.firstElementChild.cloneNode(true);
  const priority = node.querySelector(".priority");
  priority.textContent = `${task.priority}优先级`;
  priority.classList.add(task.priority === "高" ? "high" : task.priority === "中" ? "medium" : "low");
  node.querySelector("h4").textContent = task.title;
  node.querySelector(".owner").textContent = task.owner;
  node.querySelector(".deadline").textContent = task.deadline;
  node.querySelector(".risk-copy").textContent = task.risk;
  node.querySelector(".icon-btn").addEventListener("click", () => moveTask(task.id));
  return node;
}

function moveTask(taskId) {
  const meeting = getActiveMeeting();
  const task = meeting.tasks.find((item) => item.id === taskId);
  if (!task) return;
  const next = { todo: "doing", doing: "done", done: "todo" };
  task.status = next[task.status];
  persistAndRender();
}

function renderMetrics() {
  const allTasks = state.meetings.flatMap((meeting) => meeting.tasks);
  const done = allTasks.filter((task) => task.status === "done").length;
  const risks = allTasks.filter((task) => task.risk || task.priority === "高").length;
  els.metricMeetings.textContent = state.meetings.length;
  els.metricTasks.textContent = allTasks.length;
  els.metricDone.textContent = allTasks.length ? `${Math.round((done / allTasks.length) * 100)}%` : "0%";
  els.metricRisk.textContent = risks;
}

function renderInsights(meeting) {
  const tasks = meeting.tasks;
  const done = tasks.filter((task) => task.status === "done").length;
  const risk = tasks.filter((task) => task.risk || task.priority === "高").length;
  const hasAgenda = Boolean(meeting.agenda);
  const hasMinutes = Boolean(meeting.minutes);
  const score = Math.min(100, 30 + (hasAgenda ? 20 : 0) + (hasMinutes ? 25 : 0) + (tasks.length ? 15 : 0) + (tasks.length && !risk ? 10 : 0));
  els.qualityScore.textContent = `${score} 分`;
  els.qualityOutput.innerHTML = renderSections([
    {
      title: "诊断结果",
      items: [
        hasAgenda ? "会前议程已生成，会议目标和讨论顺序较清晰。" : "缺少会前议程，建议先生成准备清单。",
        hasMinutes ? "会议内容已结构化为摘要、结论、待办和风险。" : "尚未生成纪要，会议结果难以沉淀。",
        tasks.length ? `当前会议识别到 ${tasks.length} 个行动项，已完成 ${done} 个。` : "尚未识别行动项。",
        risk ? `存在 ${risk} 个高优或信息不完整任务，需要会后重点跟进。` : "当前任务责任和截止时间较完整。"
      ]
    }
  ]);
  renderBars(tasks);
}

function renderBars(tasks) {
  const config = [
    ["待处理", tasks.filter((task) => task.status === "todo").length],
    ["进行中", tasks.filter((task) => task.status === "doing").length],
    ["已完成", tasks.filter((task) => task.status === "done").length],
    ["高优先级", tasks.filter((task) => task.priority === "高").length]
  ];
  const total = Math.max(1, tasks.length);
  els.statusBars.innerHTML = config
    .map(
      ([label, value]) => `
        <div class="bar-row">
          <div class="bar-label"><span>${label}</span><strong>${value}</strong></div>
          <div class="bar-track"><div class="bar-fill" style="width:${Math.round((value / total) * 100)}%"></div></div>
        </div>
      `
    )
    .join("");
}

function exportMarkdown() {
  const meeting = getActiveMeeting();
  const agenda = sectionsToMarkdown("会前准备", meeting.agenda);
  const minutes = sectionsToMarkdown("会议纪要", meeting.minutes);
  const tasks = meeting.tasks.map((task) => `- [${task.status === "done" ? "x" : " "}] ${task.title}｜${task.owner}｜${task.deadline}｜${task.priority}`).join("\n");
  const content = `# ${meeting.title}\n\n目标：${meeting.goal || "未设置"}\n参会人：${meeting.people || "未设置"}\n\n${agenda}\n\n${minutes}\n\n## 待办跟进\n${tasks || "暂无待办"}\n`;
  const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${meeting.title || "meeting"}-minutes.md`;
  link.click();
  URL.revokeObjectURL(url);
}

function sectionsToMarkdown(title, sections) {
  if (!sections) return `## ${title}\n暂无`;
  return `## ${title}\n${sections.map((section) => `### ${section.title}\n${section.items.map((item) => `- ${item}`).join("\n")}`).join("\n\n")}`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
