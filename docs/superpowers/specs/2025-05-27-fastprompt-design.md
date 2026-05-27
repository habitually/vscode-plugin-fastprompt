# FastPrompt - VSCode 插件设计文档

## 概述

FastPrompt 是一个 VSCode 插件，提供"分析 → 规划 → 执行"的代码开发工作流闭环。

**工作流**：
1. **Scan（扫描）**：解析项目结构（如 Vue Router）
2. **Plan（规划）**：AI 生成结构化 JSON
3. **Visualize（展示）**：Webview 渲染 JSON，提供审核 UI
4. **Execute（执行）**：用户点击 Step，调用 AI 完成代码编写

---

## 基本信息

| 项目 | 值 |
|------|-----|
| 插件名称 | FastPrompt |
| 标识符 | fastprompt.code |
| 技术栈 | VSCode Extension API + Vue3 + TypeScript + Vite + TailwindCSS + Pinia |

---

## 架构

```
FastPrompt 插件架构

┌──────────────────────────────────────────────────────────────┐
│                         VSCode                                │
│  ┌─────────────────────────────────────────────────────────┐ │
│  │  右键菜单 → "Open FastPrompt"                            │ │
│  └─────────────────────────┬───────────────────────────────┘ │
│                            ▼                                  │
│  ┌─────────────────────────────────────────────────────────┐ │
│  │  右侧面板 (WebviewView - 类似终端面板)                    │ │
│  │  - 文件信息展示                                          │ │
│  │  - 解析按钮 → 选择模板 → 生成 JSON                       │ │
│  │  - 解析历史记录列表                                      │ │
│  │  - [可视化交互] 按钮 → 打开 Webview                      │ │
│  └─────────────────────────┬───────────────────────────────┘ │
│                            │ 点击"可视化交互"                 │
│                            ▼                                  │
│  ┌─────────────────────────────────────────────────────────┐ │
│  │  Webview (编辑器标签页)                                   │ │
│  │  - 渲染树形 JSON 数据                                     │ │
│  │  - 每个节点有独立输入框                                   │ │
│  │  - 用户输入需求 → 调用 AI 执行代码编写                    │ │
│  └─────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────┘
```

---

## 项目结构

```
fastprompt/
├── src/
│   ├── extension/              # VSCode 插件代码
│   │   ├── extension.ts        # 入口，激活插件
│   │   ├── sidebarProvider.ts  # 右侧面板 Provider
│   │   ├── webviewProvider.ts  # Webview 标签页 Provider
│   │   ├── parser/             # 解析器模块
│   │   │   ├── index.ts
│   │   │   └── vueRouter.ts    # Vue Router 解析模板
│   │   ├── ai/                 # AI 调用模块
│   │   │   └── index.ts
│   │   └── storage/            # 存储模块
│   │       └── index.ts
│   ├── webview/                # Vue 应用
│   │   ├── src/
│   │   │   ├── App.vue
│   │   │   ├── components/
│   │   │   │   ├── Sidebar.vue       # 右侧面板组件
│   │   │   │   ├── StepTree.vue      # 树形步骤组件
│   │   │   │   └── StepItem.vue      # 单个步骤组件
│   │   │   ├── stores/
│   │   │   │   ├── record.ts         # 记录状态
│   │   │   │   └── config.ts         # 配置状态
│   │   │   ├── types/
│   │   │   │   └── index.ts          # 共享类型定义
│   │   │   └── main.ts
│   │   ├── index.html
│   │   └── vite.config.ts
│   └── shared/                 # 共享代码
│       └── types.ts            # 消息类型定义
├── package.json                # 插件配置
├── tsconfig.json
└── README.md
```

---

## 右侧面板设计

使用 VSCode `WebviewView` API，在右侧面板显示。

```
┌─────────────────────────────────────┐
│  FastPrompt                    [×]  │
├─────────────────────────────────────┤
│  📁 当前选中                         │
│  ┌─────────────────────────────────┐│
│  │ 路径: /src/views/dashboard      ││
│  │ 类型: 文件夹                     ││
│  │ 文件数: 12                       ││
│  └─────────────────────────────────┘│
├─────────────────────────────────────┤
│  🔍 解析操作                         │
│  ┌─────────────────────────────────┐│
│  │ [选择模板 ▼]  [开始解析]         ││
│  │                                 ││
│  │ 可选模板:                        ││
│  │ - Vue Router 解析               ││
│  │ - API 接口解析                   ││
│  │ - 自定义模板...                  ││
│  └─────────────────────────────────┘│
├─────────────────────────────────────┤
│  📜 解析历史                         │
│  ┌─────────────────────────────────┐│
│  │ 2025-05-27 14:30  dashboard解析 ││
│  │ 2025-05-27 10:15  router解析    ││
│  └─────────────────────────────────┘│
├─────────────────────────────────────┤
│  [📊 可视化交互]                     │
└─────────────────────────────────────┘
```

**功能**：
- 显示选中路径的基础信息（路径、类型、文件数）
- 解析模板下拉选择器
- 开始解析按钮
- 解析历史记录列表（点击可加载到 Webview）
- 可视化交互按钮（打开 Webview 标签页）

---

## Webview 可视化交互设计

在编辑器区域以新标签页形式打开，渲染树形 JSON 结构。

```
┌──────────────────────────────────────────────────────────────────────┐
│  FastPrompt - 可视化交互                                  [×]        │
├──────────────────────────────────────────────────────────────────────┤
│  📂 项目: dashboard    │ 解析时间: 2025-05-27 14:30                  │
├──────────────────────────────────────────────────────────────────────┤
│                                                                       │
│  ▼ Step 1: 项目初始化搭建                                             │
│  │  搭建基础工程架构，配置项目运行环境与全局参数                       │
│  │  📄 involvedFiles: package.json, vite.config.ts, tsconfig.json    │
│  │  ┌────────────────────────────────────────────────────────────┐   │
│  │  │ 💬 输入需求...                                    [发送AI] │   │
│  │  └────────────────────────────────────────────────────────────┘   │
│  │                                                                   │
│  │  ▼ Step 1.1: 依赖包安装                                          │
│  │  │  引入框架、路由、状态管理等核心业务依赖                        │
│  │  │  📄 involvedFiles: package-lock.json                          │
│  │  │  ┌──────────────────────────────────────────────────────────┐ │
│  │  │  │ 💬 输入需求...                                  [发送AI] │ │
│  │  │  └──────────────────────────────────────────────────────────┘ │
│  │  │                                                               │
│  │  └─▶ Step 1.2: 全局公共配置  (收起状态)                          │
│  │                                                                   │
│  ▶ Step 2: 用户模块开发  (收起状态)                                   │
│                                                                       │
│  ▼ Step 3: 项目打包部署                                               │
│     代码压缩构建，上传服务器完成线上发布                               │
│     📄 involvedFiles: build, dist                                    │
│     ┌────────────────────────────────────────────────────────────┐   │
│     │ 💬 输入需求...                                    [发送AI] │   │
│     └────────────────────────────────────────────────────────────┘   │
│                                                                       │
├──────────────────────────────────────────────────────────────────────┤
│  [导出 JSON]  [重新解析]                                              │
└──────────────────────────────────────────────────────────────────────┘
```

**功能**：
- 树形结构渲染，支持展开/收起
- 每个节点显示：标题、描述、涉及文件
- 每个节点有独立的输入框 + 「发送AI」按钮
- 用户输入需求 → 组装 Prompt → 调用 AI

---

## JSON 数据结构

解析生成的 JSON 为树形结构，每个节点可递归包含子步骤。

```typescript
interface Step {
  id: string                    // 步骤唯一标识，如 "step-1"、"step-1.1"
  title: string                 // 步骤标题
  desc: string                  // 步骤描述
  involvedFiles: string[]       // 涉及的文件路径
  children?: Step[]             // 子步骤（可选，可递归）
}

interface Record {
  id: string                    // 记录唯一标识
  createdAt: string             // 创建时间 ISO 格式
  template: string              // 使用的解析模板
  targetPath: string            // 解析的目标路径
  steps: Step[]                 // 步骤列表
}
```

**示例**：
```json
{
  "id": "rec-2025-05-27-001",
  "createdAt": "2025-05-27T14:30:00Z",
  "template": "vue-router",
  "targetPath": "/src/views/dashboard",
  "steps": [
    {
      "id": "step-1",
      "title": "项目初始化搭建",
      "desc": "搭建基础工程架构，配置项目运行环境与全局参数",
      "involvedFiles": ["package.json", "vite.config.ts", "tsconfig.json"],
      "children": [
        {
          "id": "step-1.1",
          "title": "依赖包安装",
          "desc": "引入框架、路由、状态管理等核心业务依赖",
          "involvedFiles": ["package-lock.json"]
        },
        {
          "id": "step-1.2",
          "title": "全局公共配置",
          "desc": "封装请求拦截、环境变量、全局样式",
          "involvedFiles": ["src/utils/request.ts", "src/env.ts", "src/style/global.scss"]
        }
      ]
    },
    {
      "id": "step-2",
      "title": "用户模块开发",
      "desc": "实现登录、权限校验、个人信息管理整套业务",
      "involvedFiles": ["src/views/user"],
      "children": [
        {
          "id": "step-2.1",
          "title": "登录鉴权逻辑",
          "desc": "账号密码校验，生成并存储JWT身份令牌",
          "involvedFiles": ["src/views/user/Login.vue", "src/api/user.ts", "src/store/user.ts"]
        }
      ]
    }
  ]
}
```

---

## 数据存储

解析记录以 JSON 文件形式存储在项目目录中。

**存储路径**：
```
项目根目录/
└── .fastprompt/
    ├── records/
    │   ├── 2025-05-27_14-30_dashboard.json
    │   ├── 2025-05-27_10-15_router.json
    │   └── ...
    └── config.json              # 用户配置
```

**用户配置**：
```json
{
  "apiKey": "sk-xxx",
  "model": "claude-sonnet-4-6",
  "baseUrl": "https://api.anthropic.com"
}
```

**存储策略**：
- 敏感配置（API Key）使用 VSCode `workspace.getConfiguration()` 或系统密钥链
- 解析记录使用 `workspace.fs` API 读写 JSON 文件
- 历史记录列表从 `.fastprompt/records/` 目录读取

---

## 通信机制

Extension 与 Webview 之间通过 `postMessage` 进行双向通信。

**消息类型**：

```typescript
// Extension → Webview
type ExtensionMessage =
  | { type: 'INIT'; payload: { path: string; pathType: 'file' | 'folder' } }
  | { type: 'LOAD_RECORD'; payload: Record }
  | { type: 'AI_RESPONSE'; payload: { stepId: string; result: string } }
  | { type: 'HISTORY_LIST'; payload: { id: string; name: string; createdAt: string }[] }

// Webview → Extension
type WebviewMessage =
  | { type: 'PARSE'; payload: { template: string; path: string } }
  | { type: 'LOAD_HISTORY'; payload: { recordId: string } }
  | { type: 'EXECUTE_STEP'; payload: { stepId: string; title: string; desc: string; involvedFiles: string[]; userRequirement: string } }
  | { type: 'GET_HISTORY_LIST' }
  | { type: 'OPEN_FILE'; payload: string }
```

**通信流程**：

```
用户点击"解析"
    │
    ▼
Webview postMessage({ type: 'PARSE', payload: { template, path } })
    │
    ▼
Extension 接收 → 读取文件内容 → 调用 AI API → 生成 JSON
    │
    ▼
Extension postMessage({ type: 'LOAD_RECORD', payload: record })
    │
    ▼
Webview 渲染树形结构
```

**AI 执行流程**：

```
用户在 Step 节点输入需求，点击"发送AI"
    │
    ▼
Webview postMessage({ type: 'EXECUTE_STEP', payload: { stepId, title, desc, involvedFiles, userRequirement } })
    │
    ▼
Extension 接收 → 组装 Prompt → 调用 AI API
    │
    ▼
AI 返回代码 → Extension 写入文件或返回结果
    │
    ▼
Extension postMessage({ type: 'AI_RESPONSE', payload: { stepId, result } })
```

---

## AI 调用方式

两种可选方式：

1. **VSCode Chat API**：使用 `vscode.chat` 参与对话
2. **直接调用 Anthropic API**：使用存储的 API Key 直接调用

**Prompt 组装模板**：
```
你是一个代码助手。请根据以下信息完成代码编写任务。

## 任务标题
{title}

## 任务描述
{desc}

## 涉及文件
{involvedFiles}

## 用户需求
{userRequirement}

请输出具体的代码修改方案或直接修改文件。
```

---

## 解析模板

初始支持的解析模板：

| 模板 | 描述 |
|------|------|
| Vue Router 解析 | 解析 Vue 路由配置，分析项目页面结构 |
| API 接口解析 | 解析 API 接口定义，分析接口规范 |

后续可扩展更多模板。

---

## 后续扩展

- 支持更多解析模板
- AI 对话历史记录
- 代码修改预览和确认
- 多文件批量操作
- 自定义 Prompt 模板
