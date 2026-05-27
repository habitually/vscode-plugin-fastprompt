# FastPrompt VSCode 插件实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 构建 FastPrompt VSCode 插件，实现"分析 → 规划 → 执行"的代码开发工作流闭环。

**Architecture:** Monorepo 结构，Extension (VSCode API) 和 Webview (Vue3) 共享类型定义。Extension 提供 SidebarPanel（右侧面板）和 WebviewPanel（编辑器标签页），通过 postMessage 通信。

**Tech Stack:** VSCode Extension API, Vue 3, TypeScript, Vite, TailwindCSS, Pinia

---

## 文件结构

```
fastprompt/
├── src/
│   ├── extension/                    # VSCode 插件代码
│   │   ├── extension.ts              # 入口
│   │   ├── sidebarProvider.ts        # 右侧面板 Provider
│   │   ├── webviewProvider.ts        # Webview 标签页 Provider
│   │   ├── commands.ts               # 命令注册
│   │   ├── parser/                   # 解析器
│   │   │   └── index.ts
│   │   ├── ai/                       # AI 调用
│   │   │   └── index.ts
│   │   └── storage/                  # 存储
│   │       └── index.ts
│   ├── webview/                      # Vue 应用
│   │   ├── src/
│   │   │   ├── sidebar/              # 右侧面板入口
│   │   │   │   ├── App.vue
│   │   │   │   └── main.ts
│   │   │   ├── webview/              # Webview 入口
│   │   │   │   ├── App.vue
│   │   │   │   └── main.ts
│   │   │   ├── components/
│   │   │   │   ├── FileInfo.vue      # 文件信息组件
│   │   │   │   ├── ParseControl.vue  # 解析控制组件
│   │   │   │   ├── HistoryList.vue   # 历史记录组件
│   │   │   │   ├── StepTree.vue      # 树形步骤组件
│   │   │   │   └── StepItem.vue      # 单个步骤组件
│   │   │   ├── stores/
│   │   │   │   ├── record.ts
│   │   │   │   └── config.ts
│   │   │   ├── composables/
│   │   │   │   └── useExtension.ts   # Extension 通信
│   │   │   └── style.css
│   │   ├── index.sidebar.html
│   │   ├── index.webview.html
│   │   ├── vite.config.ts
│   │   ├── tailwind.config.js
│   │   └── postcss.config.js
│   └── shared/
│       └── types.ts                  # 共享类型
├── package.json
├── tsconfig.json
├── tsconfig.extension.json
├── tsconfig.webview.json
└── README.md
```

---

## Task 1: 初始化项目基础配置

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `tsconfig.extension.json`
- Create: `tsconfig.webview.json`
- Create: `.gitignore`

- [ ] **Step 1: 创建 package.json**

```json
{
  "name": "fastprompt",
  "displayName": "FastPrompt",
  "description": "AI-powered code analysis and execution workflow",
  "version": "0.1.0",
  "publisher": "fastprompt",
  "engines": {
    "vscode": "^1.85.0"
  },
  "categories": [
    "Other"
  ],
  "activationEvents": [
    "onStartupFinished"
  ],
  "main": "./out/extension/extension.js",
  "contributes": {
    "commands": [
      {
        "command": "fastprompt.openSidebar",
        "title": "Open FastPrompt Sidebar"
      },
      {
        "command": "fastprompt.openWebview",
        "title": "Open FastPrompt Webview"
      }
    ],
    "menus": {
      "explorer/context": [
        {
          "command": "fastprompt.openFromExplorer",
          "group": "navigation",
          "when": "explorerResourceIsFolder || explorerResourceIsRoot"
        }
      ]
    },
    "viewsContainers": {
      "activitybar": [
        {
          "id": "fastprompt",
          "title": "FastPrompt",
          "icon": "resources/icon.svg"
        }
      ]
    },
    "views": {
      "fastprompt": [
        {
          "type": "webview",
          "id": "fastprompt.sidebar",
          "name": "FastPrompt"
        }
      ]
    }
  },
  "scripts": {
    "vscode:prepublish": "npm run compile",
    "compile": "tsc -p tsconfig.extension.json && npm run build:webview",
    "build:webview": "vite build --config src/webview/vite.config.ts",
    "watch": "tsc -p tsconfig.extension.json -watch",
    "dev:webview": "vite build --config src/webview/vite.config.ts --watch",
    "lint": "eslint src --ext ts",
    "test": "node ./out/test/runTest.js"
  },
  "devDependencies": {
    "@types/node": "^20.10.0",
    "@types/vscode": "^1.85.0",
    "@vitejs/plugin-vue": "^5.0.0",
    "autoprefixer": "^10.4.16",
    "postcss": "^8.4.32",
    "tailwindcss": "^3.4.0",
    "typescript": "^5.3.0",
    "vite": "^5.0.0",
    "vue": "^3.4.0",
    "pinia": "^2.1.7"
  },
  "dependencies": {
    "@anthropic-ai/sdk": "^0.27.0"
  }
}
```

- [ ] **Step 2: 创建根 tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true
  },
  "references": [
    { "path": "./tsconfig.extension.json" },
    { "path": "./tsconfig.webview.json" }
  ]
}
```

- [ ] **Step 3: 创建 tsconfig.extension.json**

```json
{
  "extends": "./tsconfig.json",
  "compilerOptions": {
    "outDir": "./out/extension",
    "rootDir": "./src/extension",
    "module": "CommonJS",
    "moduleResolution": "node"
  },
  "include": ["src/extension/**/*", "src/shared/**/*"],
  "exclude": ["node_modules", "out"]
}
```

- [ ] **Step 4: 创建 tsconfig.webview.json**

```json
{
  "extends": "./tsconfig.json",
  "compilerOptions": {
    "outDir": "./out/webview",
    "rootDir": "./src/webview",
    "module": "ESNext",
    "moduleResolution": "bundler"
  },
  "include": ["src/webview/**/*", "src/shared/**/*"],
  "exclude": ["node_modules", "out"]
}
```

- [ ] **Step 5: 创建 .gitignore**

```
node_modules/
out/
dist/
.vscode-test/
*.vsix
.DS_Store
```

- [ ] **Step 6: 安装依赖**

Run: `npm install`

Expected: 依赖安装成功，生成 package-lock.json

---

## Task 2: 创建共享类型定义

**Files:**
- Create: `src/shared/types.ts`

- [ ] **Step 1: 创建共享类型文件**

```typescript
// src/shared/types.ts

/**
 * 步骤数据结构 - 树形结构，可递归
 */
export interface Step {
  id: string
  title: string
  desc: string
  involvedFiles: string[]
  children?: Step[]
}

/**
 * 解析记录
 */
export interface Record {
  id: string
  createdAt: string
  template: string
  targetPath: string
  steps: Step[]
}

/**
 * 历史记录项
 */
export interface HistoryItem {
  id: string
  name: string
  createdAt: string
}

/**
 * 用户配置
 */
export interface UserConfig {
  apiKey?: string
  model: string
  baseUrl: string
}

/**
 * Extension -> Webview 消息类型
 */
export type ExtensionMessage =
  | { type: 'INIT'; payload: { path: string; pathType: 'file' | 'folder' } }
  | { type: 'LOAD_RECORD'; payload: Record }
  | { type: 'AI_RESPONSE'; payload: { stepId: string; result: string } }
  | { type: 'HISTORY_LIST'; payload: HistoryItem[] }
  | { type: 'ERROR'; payload: { message: string } }

/**
 * Webview -> Extension 消息类型
 */
export type WebviewMessage =
  | { type: 'PARSE'; payload: { template: string; path: string } }
  | { type: 'LOAD_HISTORY'; payload: { recordId: string } }
  | { type: 'EXECUTE_STEP'; payload: ExecuteStepPayload }
  | { type: 'GET_HISTORY_LIST' }
  | { type: 'OPEN_FILE'; payload: string }
  | { type: 'SAVE_CONFIG'; payload: UserConfig }
  | { type: 'GET_CONFIG' }

/**
 * 执行步骤的 payload
 */
export interface ExecuteStepPayload {
  stepId: string
  title: string
  desc: string
  involvedFiles: string[]
  userRequirement: string
}

/**
 * 解析模板类型
 */
export type ParseTemplate = 'vue-router' | 'api-interface'

/**
 * 解析模板配置
 */
export interface TemplateConfig {
  id: ParseTemplate
  name: string
  description: string
}
```

- [ ] **Step 2: 验证类型文件编译**

Run: `npx tsc src/shared/types.ts --noEmit`

Expected: 无错误输出

---

## Task 3: 创建 VSCode 插件入口

**Files:**
- Create: `src/extension/extension.ts`
- Create: `src/extension/commands.ts`

- [ ] **Step 1: 创建命令定义**

```typescript
// src/extension/commands.ts
import * as vscode from 'vscode'

export const COMMANDS = {
  OPEN_SIDEBAR: 'fastprompt.openSidebar',
  OPEN_WEBVIEW: 'fastprompt.openWebview',
  OPEN_FROM_EXPLORER: 'fastprompt.openFromExplorer',
} as const

export function registerCommands(context: vscode.ExtensionContext): void {
  // 命令将在后续 task 中实现
  context.subscriptions.push(
    vscode.commands.registerCommand(COMMANDS.OPEN_SIDEBAR, () => {
      vscode.window.showInformationMessage('FastPrompt: Sidebar opened')
    }),
    vscode.commands.registerCommand(COMMANDS.OPEN_WEBVIEW, () => {
      vscode.window.showInformationMessage('FastPrompt: Webview opened')
    }),
    vscode.commands.registerCommand(COMMANDS.OPEN_FROM_EXPLORER, (uri: vscode.Uri) => {
      vscode.window.showInformationMessage(`FastPrompt: Selected ${uri.fsPath}`)
    })
  )
}
```

- [ ] **Step 2: 创建插件入口**

```typescript
// src/extension/extension.ts
import * as vscode from 'vscode'
import { registerCommands } from './commands'

export function activate(context: vscode.ExtensionContext): void {
  console.log('FastPrompt extension is now active')

  registerCommands(context)
}

export function deactivate(): void {
  console.log('FastPrompt extension is now deactivated')
}
```

- [ ] **Step 3: 编译验证**

Run: `npx tsc -p tsconfig.extension.json`

Expected: 编译成功，生成 out/extension/ 目录

- [ ] **Step 4: 提交**

```bash
git add package.json tsconfig.json tsconfig.extension.json tsconfig.webview.json .gitignore src/shared/types.ts src/extension/extension.ts src/extension/commands.ts
git commit -m "feat: initialize project structure and shared types"
```

---

## Task 4: 创建存储模块

**Files:**
- Create: `src/extension/storage/index.ts`

- [ ] **Step 1: 创建存储模块**

```typescript
// src/extension/storage/index.ts
import * as vscode from 'vscode'
import { Record, HistoryItem, UserConfig } from '../../shared/types'

const RECORDS_DIR = '.fastprompt/records'
const CONFIG_FILE = '.fastprompt/config.json'

export class Storage {
  private context: vscode.ExtensionContext

  constructor(context: vscode.ExtensionContext) {
    this.context = context
  }

  /**
   * 获取工作区根路径
   */
  private getWorkspaceRoot(): vscode.Uri | undefined {
    const workspaceFolders = vscode.workspace.workspaceFolders
    return workspaceFolders?.[0]?.uri
  }

  /**
   * 确保 .fastprompt 目录存在
   */
  private async ensureFastPromptDir(): Promise<vscode.Uri | undefined> {
    const root = this.getWorkspaceRoot()
    if (!root) {
      return undefined
    }

    const fastpromptDir = vscode.Uri.joinPath(root, '.fastprompt')
    const recordsDir = vscode.Uri.joinPath(fastpromptDir, 'records')

    try {
      await vscode.workspace.fs.stat(fastpromptDir)
    } catch {
      await vscode.workspace.fs.createDirectory(fastpromptDir)
    }

    try {
      await vscode.workspace.fs.stat(recordsDir)
    } catch {
      await vscode.workspace.fs.createDirectory(recordsDir)
    }

    return recordsDir
  }

  /**
   * 保存解析记录
   */
  async saveRecord(record: Record): Promise<void> {
    const recordsDir = await this.ensureFastPromptDir()
    if (!recordsDir) {
      throw new Error('No workspace folder found')
    }

    const fileName = `${record.createdAt.replace(/[:.]/g, '-')}_${record.targetPath.replace(/[\/\\]/g, '-')}.json`
    const filePath = vscode.Uri.joinPath(recordsDir, fileName)

    const content = new TextEncoder().encode(JSON.stringify(record, null, 2))
    await vscode.workspace.fs.writeFile(filePath, content)
  }

  /**
   * 加载解析记录
   */
  async loadRecord(recordId: string): Promise<Record | undefined> {
    const recordsDir = await this.ensureFastPromptDir()
    if (!recordsDir) {
      return undefined
    }

    const files = await vscode.workspace.fs.readDirectory(recordsDir)
    for (const [name] of files) {
      if (name.includes(recordId) || name === recordId) {
        const filePath = vscode.Uri.joinPath(recordsDir, name)
        const content = await vscode.workspace.fs.readFile(filePath)
        return JSON.parse(new TextDecoder().decode(content)) as Record
      }
    }

    return undefined
  }

  /**
   * 获取历史记录列表
   */
  async getHistoryList(): Promise<HistoryItem[]> {
    const root = this.getWorkspaceRoot()
    if (!root) {
      return []
    }

    const recordsDir = vscode.Uri.joinPath(root, RECORDS_DIR)

    try {
      const files = await vscode.workspace.fs.readDirectory(recordsDir)
      const historyItems: HistoryItem[] = []

      for (const [name] of files) {
        if (name.endsWith('.json')) {
          const filePath = vscode.Uri.joinPath(recordsDir, name)
          const content = await vscode.workspace.fs.readFile(filePath)
          const record = JSON.parse(new TextDecoder().decode(content)) as Record

          historyItems.push({
            id: record.id,
            name: `${record.template} - ${record.targetPath}`,
            createdAt: record.createdAt,
          })
        }
      }

      return historyItems.sort((a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      )
    } catch {
      return []
    }
  }

  /**
   * 保存用户配置
   */
  async saveConfig(config: UserConfig): Promise<void> {
    await this.context.globalState.update('fastprompt.config', config)
  }

  /**
   * 获取用户配置
   */
  async getConfig(): Promise<UserConfig> {
    const config = this.context.globalState.get<UserConfig>('fastprompt.config')
    return config || {
      model: 'claude-sonnet-4-6',
      baseUrl: 'https://api.anthropic.com',
    }
  }
}
```

- [ ] **Step 2: 验证编译**

Run: `npx tsc -p tsconfig.extension.json`

Expected: 编译成功

---

## Task 5: 创建 AI 调用模块

**Files:**
- Create: `src/extension/ai/index.ts`

- [ ] **Step 1: 创建 AI 调用模块**

```typescript
// src/extension/ai/index.ts
import Anthropic from '@anthropic-ai/sdk'
import { UserConfig, ExecuteStepPayload } from '../../shared/types'

const SYSTEM_PROMPT = `你是一个专业的代码助手。请根据提供的任务信息完成代码编写。

输出要求：
1. 如果是修改现有文件，请提供完整的修改代码
2. 如果是创建新文件，请提供完整的文件内容
3. 请确保代码符合最佳实践
4. 使用中文回答`

export class AIProvider {
  private config: UserConfig

  constructor(config: UserConfig) {
    this.config = config
  }

  /**
   * 组装执行步骤的 Prompt
   */
  private buildExecutePrompt(payload: ExecuteStepPayload): string {
    return `## 任务标题
${payload.title}

## 任务描述
${payload.desc}

## 涉及文件
${payload.involvedFiles.join('\n')}

## 用户需求
${payload.userRequirement}

请根据以上信息完成代码编写任务。`
  }

  /**
   * 调用 AI 执行步骤
   */
  async executeStep(payload: ExecuteStepPayload): Promise<string> {
    if (!this.config.apiKey) {
      throw new Error('API Key 未配置，请先在设置中配置 API Key')
    }

    const client = new Anthropic({
      apiKey: this.config.apiKey,
      baseURL: this.config.baseUrl,
    })

    const prompt = this.buildExecutePrompt(payload)

    const message = await client.messages.create({
      model: this.config.model,
      max_tokens: 4096,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: prompt,
        },
      ],
    })

    const textBlock = message.content.find(block => block.type === 'text')
    return textBlock ? (textBlock as Anthropic.Blocks.TextBlock).text : ''
  }

  /**
   * 调用 AI 解析代码结构
   */
  async parseCode(template: string, codeContent: string, path: string): Promise<string> {
    if (!this.config.apiKey) {
      throw new Error('API Key 未配置，请先在设置中配置 API Key')
    }

    const client = new Anthropic({
      apiKey: this.config.apiKey,
      baseURL: this.config.baseUrl,
    })

    const parsePrompt = `请分析以下代码，生成分步解释业务系统运作逻辑的 JSON 结构。

## 分析目标
路径: ${path}
模板: ${template}

## 代码内容
\`\`\`
${codeContent}
\`\`\`

## 输出要求
请生成 JSON 格式的步骤列表，每个步骤包含：
- id: 步骤唯一标识 (如 step-1, step-1.1)
- title: 步骤标题
- desc: 步骤详细描述
- involvedFiles: 涉及的文件路径数组
- children: 子步骤数组 (可选，可递归)

请只输出 JSON，不要其他内容。`

    const message = await client.messages.create({
      model: this.config.model,
      max_tokens: 8192,
      system: '你是一个代码分析专家，擅长分析项目结构和业务逻辑。请用中文回答。',
      messages: [
        {
          role: 'user',
          content: parsePrompt,
        },
      ],
    })

    const textBlock = message.content.find(block => block.type === 'text')
    return textBlock ? (textBlock as Anthropic.Blocks.TextBlock).text : ''
  }
}
```

- [ ] **Step 2: 验证编译**

Run: `npx tsc -p tsconfig.extension.json`

Expected: 编译成功

---

## Task 6: 创建 Sidebar Provider

**Files:**
- Create: `src/extension/sidebarProvider.ts`

- [ ] **Step 1: 创建 Sidebar Provider**

```typescript
// src/extension/sidebarProvider.ts
import * as vscode from 'vscode'
import { ExtensionMessage, WebviewMessage } from '../../shared/types'
import { Storage } from './storage'
import { AIProvider } from './ai'

export class SidebarProvider implements vscode.WebviewViewProvider {
  public static readonly viewType = 'fastprompt.sidebar'
  private _view?: vscode.WebviewView
  private storage: Storage
  private aiProvider: AIProvider | null = null
  private currentPath: string = ''
  private currentPathType: 'file' | 'folder' = 'folder'

  constructor(
    private readonly _extensionUri: vscode.Uri,
    private readonly context: vscode.ExtensionContext
  ) {
    this.storage = new Storage(context)
    this.initAIProvider()
  }

  private async initAIProvider(): Promise<void> {
    const config = await this.storage.getConfig()
    if (config.apiKey) {
      this.aiProvider = new AIProvider(config)
    }
  }

  public resolveWebviewView(
    webviewView: vscode.WebviewView,
    _context: vscode.WebviewViewResolveContext,
    _token: vscode.CancellationToken
  ): void {
    this._view = webviewView

    webviewView.webview.options = {
      enableScripts: true,
      localResourceRoots: [this._extensionUri],
    }

    webviewView.webview.html = this._getHtmlForWebview(webviewView.webview)

    webviewView.webview.onDidReceiveMessage(async (data: WebviewMessage) => {
      await this._handleMessage(data)
    })
  }

  /**
   * 设置当前选中的路径
   */
  public setCurrentPath(path: string, pathType: 'file' | 'folder'): void {
    this.currentPath = path
    this.currentPathType = pathType
    this._sendMessage({ type: 'INIT', payload: { path, pathType } })
  }

  private async _handleMessage(message: WebviewMessage): Promise<void> {
    switch (message.type) {
      case 'GET_HISTORY_LIST': {
        const history = await this.storage.getHistoryList()
        this._sendMessage({ type: 'HISTORY_LIST', payload: history })
        break
      }

      case 'PARSE': {
        await this._handleParse(message.payload.template, message.payload.path)
        break
      }

      case 'LOAD_HISTORY': {
        const record = await this.storage.loadRecord(message.payload.recordId)
        if (record) {
          this._sendMessage({ type: 'LOAD_RECORD', payload: record })
        }
        break
      }

      case 'SAVE_CONFIG': {
        await this.storage.saveConfig(message.payload)
        this.aiProvider = new AIProvider(message.payload)
        break
      }

      case 'GET_CONFIG': {
        const config = await this.storage.getConfig()
        this._sendMessage({ type: 'INIT', payload: { path: this.currentPath, pathType: this.currentPathType } })
        break
      }

      case 'OPEN_FILE': {
        const uri = vscode.Uri.file(message.payload)
        vscode.commands.executeCommand('vscode.open', uri)
        break
      }
    }
  }

  private async _handleParse(template: string, path: string): Promise<void> {
    if (!this.aiProvider) {
      this._sendMessage({ type: 'ERROR', payload: { message: '请先配置 API Key' } })
      return
    }

    try {
      // 读取文件/文件夹内容
      const content = await this._readPathContent(path)

      // 调用 AI 解析
      const result = await this.aiProvider.parseCode(template, content, path)

      // 解析 JSON
      const jsonMatch = result.match(/\[[\s\S]*\]/)
      if (!jsonMatch) {
        throw new Error('AI 返回的内容不是有效的 JSON 格式')
      }

      const steps = JSON.parse(jsonMatch[0])

      // 创建记录
      const record = {
        id: `rec-${Date.now()}`,
        createdAt: new Date().toISOString(),
        template,
        targetPath: path,
        steps,
      }

      // 保存记录
      await this.storage.saveRecord(record)

      // 发送给 webview
      this._sendMessage({ type: 'LOAD_RECORD', payload: record })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '解析失败'
      this._sendMessage({ type: 'ERROR', payload: { message: errorMessage } })
    }
  }

  private async _readPathContent(path: string): Promise<string> {
    const uri = vscode.Uri.file(path)
    const stat = await vscode.workspace.fs.stat(uri)

    if (stat.type === vscode.FileType.File) {
      const content = await vscode.workspace.fs.readFile(uri)
      return new TextDecoder().decode(content)
    }

    // 如果是文件夹，读取目录结构
    const files = await vscode.workspace.fs.readDirectory(uri)
    const fileNames = files.map(([name, type]) =>
      type === vscode.FileType.Directory ? `${name}/` : name
    ).join('\n')

    return `目录结构:\n${fileNames}`
  }

  private _sendMessage(message: ExtensionMessage): void {
    this._view?.webview.postMessage(message)
  }

  private _getHtmlForWebview(webview: vscode.Webview): string {
    // 开发模式下使用本地服务器，生产模式使用编译后的文件
    const isDev = process.env.NODE_ENV === 'development'

    if (isDev) {
      return `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body>
          <div id="app"></div>
          <script type="module" src="http://localhost:5173/src/sidebar/main.ts"></script>
        </body>
        </html>
      `
    }

    // 生产模式
    const scriptUri = webview.asWebviewUri(
      vscode.Uri.joinPath(this._extensionUri, 'out', 'webview', 'sidebar', 'index.js')
    )
    const styleUri = webview.asWebviewUri(
      vscode.Uri.joinPath(this._extensionUri, 'out', 'webview', 'sidebar', 'style.css')
    )

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <link href="${styleUri}" rel="stylesheet">
      </head>
      <body>
        <div id="app"></div>
        <script src="${scriptUri}"></script>
      </body>
      </html>
    `
  }
}
```

- [ ] **Step 2: 验证编译**

Run: `npx tsc -p tsconfig.extension.json`

Expected: 编译成功

---

## Task 7: 创建 Webview Provider

**Files:**
- Create: `src/extension/webviewProvider.ts`

- [ ] **Step 1: 创建 Webview Provider**

```typescript
// src/extension/webviewProvider.ts
import * as vscode from 'vscode'
import { ExtensionMessage, WebviewMessage, Record } from '../../shared/types'
import { Storage } from './storage'
import { AIProvider } from './ai'

export class WebviewProvider {
  private static instance: WebviewProvider | undefined
  private panel: vscode.WebviewPanel | undefined
  private storage: Storage
  private aiProvider: AIProvider | null = null
  private currentRecord: Record | undefined

  private constructor(private readonly context: vscode.ExtensionContext) {
    this.storage = new Storage(context)
    this.initAIProvider()
  }

  public static getInstance(context: vscode.ExtensionContext): WebviewProvider {
    if (!WebviewProvider.instance) {
      WebviewProvider.instance = new WebviewProvider(context)
    }
    return WebviewProvider.instance
  }

  private async initAIProvider(): Promise<void> {
    const config = await this.storage.getConfig()
    if (config.apiKey) {
      this.aiProvider = new AIProvider(config)
    }
  }

  public async open(record?: Record): Promise<void> {
    if (record) {
      this.currentRecord = record
    }

    if (this.panel) {
      this.panel.reveal(vscode.ViewColumn.One)
      if (this.currentRecord) {
        this._sendMessage({ type: 'LOAD_RECORD', payload: this.currentRecord })
      }
      return
    }

    this.panel = vscode.window.createWebviewPanel(
      'fastprompt.webview',
      'FastPrompt - 可视化交互',
      vscode.ViewColumn.One,
      {
        enableScripts: true,
        retainContextWhenHidden: true,
      }
    )

    this.panel.webview.html = this._getHtmlForWebview(this.panel.webview)

    this.panel.webview.onDidReceiveMessage(async (data: WebviewMessage) => {
      await this._handleMessage(data)
    })

    this.panel.onDidDispose(() => {
      this.panel = undefined
    })

    // 发送当前记录
    if (this.currentRecord) {
      this._sendMessage({ type: 'LOAD_RECORD', payload: this.currentRecord })
    }
  }

  private async _handleMessage(message: WebviewMessage): Promise<void> {
    switch (message.type) {
      case 'EXECUTE_STEP': {
        await this._handleExecuteStep(message.payload)
        break
      }

      case 'OPEN_FILE': {
        const uri = vscode.Uri.file(message.payload)
        vscode.commands.executeCommand('vscode.open', uri)
        break
      }
    }
  }

  private async _handleExecuteStep(payload: {
    stepId: string
    title: string
    desc: string
    involvedFiles: string[]
    userRequirement: string
  }): Promise<void> {
    if (!this.aiProvider) {
      this._sendMessage({
        type: 'AI_RESPONSE',
        payload: { stepId: payload.stepId, result: '请先配置 API Key' }
      })
      return
    }

    try {
      const result = await this.aiProvider.executeStep(payload)
      this._sendMessage({
        type: 'AI_RESPONSE',
        payload: { stepId: payload.stepId, result }
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '执行失败'
      this._sendMessage({
        type: 'AI_RESPONSE',
        payload: { stepId: payload.stepId, result: `错误: ${errorMessage}` }
      })
    }
  }

  private _sendMessage(message: ExtensionMessage): void {
    this.panel?.webview.postMessage(message)
  }

  private _getHtmlForWebview(webview: vscode.Webview): string {
    const isDev = process.env.NODE_ENV === 'development'

    if (isDev) {
      return `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body>
          <div id="app"></div>
          <script type="module" src="http://localhost:5173/src/webview/main.ts"></script>
        </body>
        </html>
      `
    }

    const scriptUri = webview.asWebviewUri(
      vscode.Uri.joinPath(this.context.extensionUri, 'out', 'webview', 'webview', 'index.js')
    )
    const styleUri = webview.asWebviewUri(
      vscode.Uri.joinPath(this.context.extensionUri, 'out', 'webview', 'webview', 'style.css')
    )

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <link href="${styleUri}" rel="stylesheet">
      </head>
      <body>
        <div id="app"></div>
        <script src="${scriptUri}"></script>
      </body>
      </html>
    `
  }
}
```

- [ ] **Step 2: 验证编译**

Run: `npx tsc -p tsconfig.extension.json`

Expected: 编译成功

---

## Task 8: 更新插件入口集成所有模块

**Files:**
- Modify: `src/extension/extension.ts`
- Modify: `src/extension/commands.ts`

- [ ] **Step 1: 更新 commands.ts**

```typescript
// src/extension/commands.ts
import * as vscode from 'vscode'
import { SidebarProvider } from './sidebarProvider'
import { WebviewProvider } from './webviewProvider'

export const COMMANDS = {
  OPEN_SIDEBAR: 'fastprompt.openSidebar',
  OPEN_WEBVIEW: 'fastprompt.openWebview',
  OPEN_FROM_EXPLORER: 'fastprompt.openFromExplorer',
} as const

export function registerCommands(
  context: vscode.ExtensionContext,
  sidebarProvider: SidebarProvider
): void {
  const webviewProvider = WebviewProvider.getInstance(context)

  context.subscriptions.push(
    vscode.commands.registerCommand(COMMANDS.OPEN_SIDEBAR, () => {
      vscode.commands.executeCommand('workbench.view.extension.fastprompt')
    }),

    vscode.commands.registerCommand(COMMANDS.OPEN_WEBVIEW, () => {
      webviewProvider.open()
    }),

    vscode.commands.registerCommand(COMMANDS.OPEN_FROM_EXPLORER, (uri: vscode.Uri) => {
      const path = uri.fsPath
      const isFolder = uri.path.includes('.') === false // 简单判断

      sidebarProvider.setCurrentPath(path, isFolder ? 'folder' : 'file')

      // 打开 sidebar
      vscode.commands.executeCommand('workbench.view.extension.fastprompt')
    })
  )
}
```

- [ ] **Step 2: 更新 extension.ts**

```typescript
// src/extension/extension.ts
import * as vscode from 'vscode'
import { SidebarProvider } from './sidebarProvider'
import { registerCommands } from './commands'

export function activate(context: vscode.ExtensionContext): void {
  console.log('FastPrompt extension is now active')

  const sidebarProvider = new SidebarProvider(context.extensionUri, context)

  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider(
      SidebarProvider.viewType,
      sidebarProvider
    )
  )

  registerCommands(context, sidebarProvider)
}

export function deactivate(): void {
  console.log('FastPrompt extension is now deactivated')
}
```

- [ ] **Step 3: 验证编译**

Run: `npx tsc -p tsconfig.extension.json`

Expected: 编译成功

- [ ] **Step 4: 提交**

```bash
git add src/extension/
git commit -m "feat: implement extension core modules (storage, ai, providers)"
```

---

## Task 9: 初始化 Vue Webview 项目

**Files:**
- Create: `src/webview/vite.config.ts`
- Create: `src/webview/tailwind.config.js`
- Create: `src/webview/postcss.config.js`
- Create: `src/webview/index.sidebar.html`
- Create: `src/webview/index.webview.html`
- Create: `src/webview/src/style.css`

- [ ] **Step 1: 创建 Vite 配置**

```typescript
// src/webview/vite.config.ts
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'path'

export default defineConfig({
  plugins: [vue()],
  build: {
    outDir: '../../out/webview',
    emptyDirBeforeWrite: true,
    rollupOptions: {
      input: {
        sidebar: resolve(__dirname, 'index.sidebar.html'),
        webview: resolve(__dirname, 'index.webview.html'),
      },
      output: {
        entryFileNames: '[name]/index.js',
        chunkFileNames: '[name]/[hash].js',
        assetFileNames: '[name]/[ext]/[name].[ext]',
      },
    },
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
})
```

- [ ] **Step 2: 创建 Tailwind 配置**

```javascript
// src/webview/tailwind.config.js
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/**/*.{vue,js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        // VSCode 颜色变量
        background: 'var(--vscode-editor-background)',
        foreground: 'var(--vscode-editor-foreground)',
        primary: 'var(--vscode-button-background)',
        primaryHover: 'var(--vscode-button-hoverBackground)',
        border: 'var(--vscode-panel-border)',
        input: 'var(--vscode-input-background)',
        inputBorder: 'var(--vscode-input-border)',
      },
    },
  },
  plugins: [],
}
```

- [ ] **Step 3: 创建 PostCSS 配置**

```javascript
// src/webview/postcss.config.js
module.exports = {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
}
```

- [ ] **Step 4: 创建 sidebar HTML 入口**

```html
<!-- src/webview/index.sidebar.html -->
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>FastPrompt Sidebar</title>
</head>
<body class="bg-background text-foreground">
  <div id="app"></div>
  <script type="module" src="./src/sidebar/main.ts"></script>
</body>
</html>
```

- [ ] **Step 5: 创建 webview HTML 入口**

```html
<!-- src/webview/index.webview.html -->
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>FastPrompt Webview</title>
</head>
<body class="bg-background text-foreground">
  <div id="app"></div>
  <script type="module" src="./src/webview/main.ts"></script>
</body>
</html>
```

- [ ] **Step 6: 创建全局样式**

```css
/* src/webview/src/style.css */
@tailwind base;
@tailwind components;
@tailwind utilities;

:root {
  --vscode-editor-background: #1e1e1e;
  --vscode-editor-foreground: #d4d4d4;
  --vscode-button-background: #0e639c;
  --vscode-button-hoverBackground: #1177bb;
  --vscode-panel-border: #454545;
  --vscode-input-background: #3c3c3c;
  --vscode-input-border: #3c3c3c;
}

body {
  font-family: var(--vscode-font-family);
  font-size: var(--vscode-font-size);
}

/* 滚动条样式 */
::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

::-webkit-scrollbar-track {
  background: transparent;
}

::-webkit-scrollbar-thumb {
  background: var(--vscode-panel-border);
  border-radius: 4px;
}

::-webkit-scrollbar-thumb:hover {
  background: #666;
}

/* 输入框样式 */
input, textarea, select {
  background-color: var(--vscode-input-background);
  border: 1px solid var(--vscode-input-border);
  color: var(--vscode-editor-foreground);
  padding: 4px 8px;
  border-radius: 2px;
  outline: none;
}

input:focus, textarea:focus, select:focus {
  border-color: var(--vscode-button-background);
}

/* 按钮样式 */
button {
  background-color: var(--vscode-button-background);
  color: white;
  border: none;
  padding: 6px 12px;
  border-radius: 2px;
  cursor: pointer;
}

button:hover {
  background-color: var(--vscode-button-hoverBackground);
}
```

---

## Task 10: 创建 Vue 通信 Hook 和 Stores

**Files:**
- Create: `src/webview/src/composables/useExtension.ts`
- Create: `src/webview/src/stores/record.ts`
- Create: `src/webview/src/stores/config.ts`

- [ ] **Step 1: 创建 Extension 通信 Hook**

```typescript
// src/webview/src/composables/useExtension.ts
import { ref, onMounted, onUnmounted } from 'vue'
import type { ExtensionMessage, WebviewMessage } from '../../../shared/types'

declare function acquireVsCodeApi(): {
  postMessage: (message: WebviewMessage) => void
  getState: () => unknown
  setState: (state: unknown) => void
}

export function useExtension() {
  const vscode = acquireVsCodeApi()

  const currentPath = ref<string>('')
  const currentPathType = ref<'file' | 'folder'>('folder')
  const isLoading = ref(false)
  const error = ref<string | null>(null)

  // 消息处理器映射
  const messageHandlers = new Map<string, (payload: unknown) => void>()

  const handleMessage = (event: MessageEvent) => {
    const message = event.data as ExtensionMessage

    switch (message.type) {
      case 'INIT':
        currentPath.value = message.payload.path
        currentPathType.value = message.payload.pathType
        break

      case 'ERROR':
        error.value = message.payload.message
        isLoading.value = false
        break
    }

    // 调用注册的处理器
    const handler = messageHandlers.get(message.type)
    if (handler) {
      handler(message.payload)
    }
  }

  const sendMessage = (message: WebviewMessage) => {
    vscode.postMessage(message)
  }

  const onMessage = (type: string, handler: (payload: unknown) => void) => {
    messageHandlers.set(type, handler)
  }

  const offMessage = (type: string) => {
    messageHandlers.delete(type)
  }

  // 解析
  const parse = (template: string, path: string) => {
    isLoading.value = true
    error.value = null
    sendMessage({ type: 'PARSE', payload: { template, path } })
  }

  // 获取历史列表
  const getHistoryList = () => {
    sendMessage({ type: 'GET_HISTORY_LIST' })
  }

  // 加载历史记录
  const loadHistory = (recordId: string) => {
    sendMessage({ type: 'LOAD_HISTORY', payload: { recordId } })
  }

  // 执行步骤
  const executeStep = (payload: {
    stepId: string
    title: string
    desc: string
    involvedFiles: string[]
    userRequirement: string
  }) => {
    sendMessage({ type: 'EXECUTE_STEP', payload })
  }

  // 打开文件
  const openFile = (path: string) => {
    sendMessage({ type: 'OPEN_FILE', payload: path })
  }

  // 保存配置
  const saveConfig = (config: { apiKey?: string; model: string; baseUrl: string }) => {
    sendMessage({ type: 'SAVE_CONFIG', payload: config })
  }

  onMounted(() => {
    window.addEventListener('message', handleMessage)
  })

  onUnmounted(() => {
    window.removeEventListener('message', handleMessage)
  })

  return {
    currentPath,
    currentPathType,
    isLoading,
    error,
    sendMessage,
    onMessage,
    offMessage,
    parse,
    getHistoryList,
    loadHistory,
    executeStep,
    openFile,
    saveConfig,
  }
}
```

- [ ] **Step 2: 创建 record store**

```typescript
// src/webview/src/stores/record.ts
import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { Record, HistoryItem, Step } from '../../../shared/types'

export const useRecordStore = defineStore('record', () => {
  const currentRecord = ref<Record | null>(null)
  const historyList = ref<HistoryItem[]>([])
  const expandedSteps = ref<Set<string>>(new Set())
  const stepResults = ref<Map<string, string>>(new Map())

  const setCurrentRecord = (record: Record) => {
    currentRecord.value = record
  }

  const setHistoryList = (list: HistoryItem[]) => {
    historyList.value = list
  }

  const toggleStepExpanded = (stepId: string) => {
    if (expandedSteps.value.has(stepId)) {
      expandedSteps.value.delete(stepId)
    } else {
      expandedSteps.value.add(stepId)
    }
  }

  const setStepResult = (stepId: string, result: string) => {
    stepResults.value.set(stepId, result)
  }

  const getStepResult = (stepId: string): string | undefined => {
    return stepResults.value.get(stepId)
  }

  const isStepExpanded = (stepId: string): boolean => {
    return expandedSteps.value.has(stepId)
  }

  // 展开所有步骤
  const expandAllSteps = (steps: Step[]) => {
    const expand = (stepList: Step[]) => {
      for (const step of stepList) {
        expandedSteps.value.add(step.id)
        if (step.children) {
          expand(step.children)
        }
      }
    }
    expand(steps)
  }

  // 收起所有步骤
  const collapseAllSteps = () => {
    expandedSteps.value.clear()
  }

  return {
    currentRecord,
    historyList,
    expandedSteps,
    stepResults,
    setCurrentRecord,
    setHistoryList,
    toggleStepExpanded,
    setStepResult,
    getStepResult,
    isStepExpanded,
    expandAllSteps,
    collapseAllSteps,
  }
})
```

- [ ] **Step 3: 创建 config store**

```typescript
// src/webview/src/stores/config.ts
import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { UserConfig } from '../../../shared/types'

export const useConfigStore = defineStore('config', () => {
  const config = ref<UserConfig>({
    model: 'claude-sonnet-4-6',
    baseUrl: 'https://api.anthropic.com',
  })

  const setConfig = (newConfig: UserConfig) => {
    config.value = newConfig
  }

  const setApiKey = (apiKey: string) => {
    config.value.apiKey = apiKey
  }

  const setModel = (model: string) => {
    config.value.model = model
  }

  const setBaseUrl = (baseUrl: string) => {
    config.value.baseUrl = baseUrl
  }

  return {
    config,
    setConfig,
    setApiKey,
    setModel,
    setBaseUrl,
  }
})
```

---

## Task 11: 创建 Sidebar Vue 组件

**Files:**
- Create: `src/webview/src/sidebar/main.ts`
- Create: `src/webview/src/sidebar/App.vue`
- Create: `src/webview/src/components/FileInfo.vue`
- Create: `src/webview/src/components/ParseControl.vue`
- Create: `src/webview/src/components/HistoryList.vue`

- [ ] **Step 1: 创建 sidebar 入口**

```typescript
// src/webview/src/sidebar/main.ts
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import '../style.css'

const app = createApp(App)
app.use(createPinia())
app.mount('#app')
```

- [ ] **Step 2: 创建 sidebar App.vue**

```vue
<!-- src/webview/src/sidebar/App.vue -->
<script setup lang="ts">
import { onMounted } from 'vue'
import { useExtension } from '../composables/useExtension'
import { useRecordStore } from '../stores/record'
import FileInfo from '../components/FileInfo.vue'
import ParseControl from '../components/ParseControl.vue'
import HistoryList from '../components/HistoryList.vue'

const { currentPath, currentPathType, onMessage, getHistoryList } = useExtension()
const recordStore = useRecordStore()

onMounted(() => {
  getHistoryList()

  onMessage('HISTORY_LIST', (payload) => {
    recordStore.setHistoryList(payload as any)
  })

  onMessage('LOAD_RECORD', (payload) => {
    recordStore.setCurrentRecord(payload as any)
  })
})
</script>

<template>
  <div class="flex flex-col h-full p-3 gap-4">
    <FileInfo :path="currentPath" :path-type="currentPathType" />
    <ParseControl :path="currentPath" />
    <HistoryList />
  </div>
</template>
```

- [ ] **Step 3: 创建 FileInfo 组件**

```vue
<!-- src/webview/src/components/FileInfo.vue -->
<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  path: string
  pathType: 'file' | 'folder'
}>()

const displayPath = computed(() => {
  if (!props.path) return '未选择'
  const parts = props.path.split('/')
  return parts.length > 4
    ? '.../' + parts.slice(-4).join('/')
    : props.path
})

const typeLabel = computed(() => {
  return props.pathType === 'folder' ? '文件夹' : '文件'
})
</script>

<template>
  <div class="border border-border rounded p-3">
    <h3 class="text-sm font-medium mb-2 flex items-center gap-1">
      <span>📁</span>
      <span>当前选中</span>
    </h3>
    <div class="text-xs space-y-1">
      <div class="flex">
        <span class="w-12 text-gray-400">路径:</span>
        <span class="flex-1 break-all">{{ displayPath }}</span>
      </div>
      <div class="flex">
        <span class="w-12 text-gray-400">类型:</span>
        <span>{{ typeLabel }}</span>
      </div>
    </div>
  </div>
</template>
```

- [ ] **Step 4: 创建 ParseControl 组件**

```vue
<!-- src/webview/src/components/ParseControl.vue -->
<script setup lang="ts">
import { ref } from 'vue'
import { useExtension } from '../composables/useExtension'
import { useRecordStore } from '../stores/record'

const props = defineProps<{
  path: string
}>()

const { parse, isLoading, onMessage, openFile } = useExtension()
const recordStore = useRecordStore()

const selectedTemplate = ref<string>('vue-router')
const templates = [
  { id: 'vue-router', name: 'Vue Router 解析' },
  { id: 'api-interface', name: 'API 接口解析' },
]

const handleParse = () => {
  if (!props.path) return
  parse(selectedTemplate.value, props.path)
}

const handleVisualize = () => {
  // 通知 extension 打开 webview
  if (recordStore.currentRecord) {
    // 通过命令打开 webview
    const vscode = (window as any).acquireVsCodeApi?.()
    vscode?.postMessage({ type: 'OPEN_WEBVIEW' })
  }
}

onMessage('LOAD_RECORD', () => {
  // 解析完成
})
</script>

<template>
  <div class="border border-border rounded p-3">
    <h3 class="text-sm font-medium mb-2 flex items-center gap-1">
      <span>🔍</span>
      <span>解析操作</span>
    </h3>
    <div class="space-y-2">
      <select
        v-model="selectedTemplate"
        class="w-full text-xs"
      >
        <option
          v-for="template in templates"
          :key="template.id"
          :value="template.id"
        >
          {{ template.name }}
        </option>
      </select>
      <button
        class="w-full text-xs"
        :disabled="!path || isLoading"
        @click="handleParse"
      >
        {{ isLoading ? '解析中...' : '开始解析' }}
      </button>
    </div>

    <div class="mt-3 pt-3 border-t border-border">
      <button
        class="w-full text-xs"
        :disabled="!recordStore.currentRecord"
        @click="handleVisualize"
      >
        📊 可视化交互
      </button>
    </div>
  </div>
</template>
```

- [ ] **Step 5: 创建 HistoryList 组件**

```vue
<!-- src/webview/src/components/HistoryList.vue -->
<script setup lang="ts">
import { useRecordStore } from '../stores/record'
import { useExtension } from '../composables/useExtension'

const recordStore = useRecordStore()
const { loadHistory } = useExtension()

const handleLoadHistory = (id: string) => {
  loadHistory(id)
}

const formatDate = (dateStr: string) => {
  const date = new Date(dateStr)
  return date.toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}
</script>

<template>
  <div class="border border-border rounded p-3 flex-1 overflow-auto">
    <h3 class="text-sm font-medium mb-2 flex items-center gap-1">
      <span>📜</span>
      <span>解析历史</span>
    </h3>
    <div class="space-y-1">
      <div
        v-for="item in recordStore.historyList"
        :key="item.id"
        class="text-xs p-2 bg-input rounded cursor-pointer hover:bg-input/80"
        @click="handleLoadHistory(item.id)"
      >
        <div class="text-gray-400">{{ formatDate(item.createdAt) }}</div>
        <div class="truncate">{{ item.name }}</div>
      </div>
      <div
        v-if="recordStore.historyList.length === 0"
        class="text-xs text-gray-400 text-center py-4"
      >
        暂无历史记录
      </div>
    </div>
  </div>
</template>
```

---

## Task 12: 创建 Webview Vue 组件

**Files:**
- Create: `src/webview/src/webview/main.ts`
- Create: `src/webview/src/webview/App.vue`
- Create: `src/webview/src/components/StepTree.vue`
- Create: `src/webview/src/components/StepItem.vue`

- [ ] **Step 1: 创建 webview 入口**

```typescript
// src/webview/src/webview/main.ts
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import '../style.css'

const app = createApp(App)
app.use(createPinia())
app.mount('#app')
```

- [ ] **Step 2: 创建 webview App.vue**

```vue
<!-- src/webview/src/webview/App.vue -->
<script setup lang="ts">
import { onMounted, computed } from 'vue'
import { useExtension } from '../composables/useExtension'
import { useRecordStore } from '../stores/record'
import StepTree from '../components/StepTree.vue'

const { onMessage, executeStep, openFile } = useExtension()
const recordStore = useRecordStore()

const record = computed(() => recordStore.currentRecord)

const formatDate = (dateStr: string) => {
  return new Date(dateStr).toLocaleString('zh-CN')
}

onMounted(() => {
  onMessage('LOAD_RECORD', (payload) => {
    recordStore.setCurrentRecord(payload as any)
    // 默认展开所有步骤
    if ((payload as any).steps) {
      recordStore.expandAllSteps((payload as any).steps)
    }
  })

  onMessage('AI_RESPONSE', (payload: any) => {
    recordStore.setStepResult(payload.stepId, payload.result)
  })
})

const handleExport = () => {
  if (!record.value) return
  const json = JSON.stringify(record.value, null, 2)
  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `fastprompt-${record.value.id}.json`
  a.click()
  URL.revokeObjectURL(url)
}
</script>

<template>
  <div class="flex flex-col h-full">
    <!-- Header -->
    <div class="border-b border-border p-4">
      <div class="flex items-center justify-between">
        <div>
          <h1 class="text-lg font-medium">FastPrompt - 可视化交互</h1>
          <div class="text-xs text-gray-400 mt-1" v-if="record">
            📂 {{ record.targetPath }} | 解析时间: {{ formatDate(record.createdAt) }}
          </div>
        </div>
        <div class="flex gap-2">
          <button class="text-xs" @click="handleExport" :disabled="!record">
            导出 JSON
          </button>
        </div>
      </div>
    </div>

    <!-- Content -->
    <div class="flex-1 overflow-auto p-4">
      <div v-if="record" class="space-y-2">
        <StepTree :steps="record.steps" />
      </div>
      <div v-else class="flex items-center justify-center h-full text-gray-400">
        请从侧边栏选择历史记录或进行解析
      </div>
    </div>
  </div>
</template>
```

- [ ] **Step 3: 创建 StepTree 组件**

```vue
<!-- src/webview/src/components/StepTree.vue -->
<script setup lang="ts">
import type { Step } from '../../../shared/types'
import StepItem from './StepItem.vue'

defineProps<{
  steps: Step[]
}>()
</script>

<template>
  <div class="space-y-2">
    <StepItem
      v-for="step in steps"
      :key="step.id"
      :step="step"
      :depth="0"
    />
  </div>
</template>
```

- [ ] **Step 4: 创建 StepItem 组件**

```vue
<!-- src/webview/src/components/StepItem.vue -->
<script setup lang="ts">
import { ref, computed } from 'vue'
import type { Step } from '../../../shared/types'
import { useRecordStore } from '../stores/record'
import { useExtension } from '../composables/useExtension'

const props = defineProps<{
  step: Step
  depth: number
}>()

const recordStore = useRecordStore()
const { executeStep, openFile } = useExtension()

const isExpanded = computed(() => recordStore.isStepExpanded(props.step.id))
const hasChildren = computed(() => props.step.children && props.step.children.length > 0)

const userInput = ref('')
const isExecuting = ref(false)
const result = computed(() => recordStore.getStepResult(props.step.id))

const toggleExpand = () => {
  recordStore.toggleStepExpanded(props.step.id)
}

const handleExecute = async () => {
  if (!userInput.value.trim()) return

  isExecuting.value = true
  executeStep({
    stepId: props.step.id,
    title: props.step.title,
    desc: props.step.desc,
    involvedFiles: props.step.involvedFiles,
    userRequirement: userInput.value,
  })
}

const handleOpenFile = (file: string) => {
  openFile(file)
}

const paddingLeft = computed(() => props.depth * 16)
</script>

<template>
  <div class="border border-border rounded">
    <!-- Step Header -->
    <div
      class="p-3 cursor-pointer hover:bg-input/50"
      :style="{ paddingLeft: `${paddingLeft + 12}px` }"
      @click="toggleExpand"
    >
      <div class="flex items-start gap-2">
        <span class="text-gray-400 mt-0.5">
          {{ isExpanded ? '▼' : '▶' }}
        </span>
        <div class="flex-1">
          <div class="font-medium text-sm">{{ step.title }}</div>
          <div class="text-xs text-gray-400 mt-1">{{ step.desc }}</div>
        </div>
      </div>
    </div>

    <!-- Expanded Content -->
    <div v-if="isExpanded" class="border-t border-border">
      <!-- Involved Files -->
      <div class="p-3 bg-input/30">
        <div class="text-xs text-gray-400 mb-1">📄 涉及文件:</div>
        <div class="flex flex-wrap gap-1">
          <span
            v-for="file in step.involvedFiles"
            :key="file"
            class="text-xs bg-primary/20 px-2 py-0.5 rounded cursor-pointer hover:bg-primary/30"
            @click.stop="handleOpenFile(file)"
          >
            {{ file }}
          </span>
        </div>
      </div>

      <!-- User Input -->
      <div class="p-3 border-t border-border">
        <div class="flex gap-2">
          <input
            v-model="userInput"
            type="text"
            placeholder="输入需求..."
            class="flex-1 text-xs"
            @click.stop
          />
          <button
            class="text-xs whitespace-nowrap"
            :disabled="!userInput.trim() || isExecuting"
            @click.stop="handleExecute"
          >
            {{ isExecuting ? '执行中...' : '发送AI' }}
          </button>
        </div>
      </div>

      <!-- Result -->
      <div
        v-if="result"
        class="p-3 border-t border-border bg-green-900/20"
      >
        <div class="text-xs text-gray-400 mb-1">AI 响应:</div>
        <pre class="text-xs whitespace-pre-wrap overflow-auto max-h-64">{{ result }}</pre>
      </div>

      <!-- Children -->
      <div v-if="hasChildren" class="border-t border-border">
        <StepItem
          v-for="child in step.children"
          :key="child.id"
          :step="child"
          :depth="depth + 1"
        />
      </div>
    </div>
  </div>
</template>
```

---

## Task 13: 构建和测试

**Files:**
- Create: `resources/icon.svg`

- [ ] **Step 1: 创建插件图标**

```svg
<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
</svg>
```

- [ ] **Step 2: 构建项目**

Run: `npm run compile`

Expected: 编译成功，生成 out/ 目录

- [ ] **Step 3: 按 F5 启动调试**

在 VSCode 中按 F5 启动扩展开发宿主，验证：
1. 侧边栏出现 FastPrompt 图标
2. 点击图标显示右侧面板
3. 右键文件/文件夹出现 "Open FastPrompt" 菜单项
4. 点击菜单项后，右侧面板显示选中路径

- [ ] **Step 4: 提交最终代码**

```bash
git add .
git commit -m "feat: complete FastPrompt VSCode extension implementation"
```

---

## 自检清单

**Spec 覆盖检查:**
- [x] 右键菜单触发 → Task 1, Task 8
- [x] 右侧面板显示文件信息 → Task 6, Task 11
- [x] 解析操作（模板选择、开始解析）→ Task 4, Task 5, Task 6, Task 11
- [x] 解析历史记录 → Task 4, Task 11
- [x] 可视化交互按钮 → Task 11
- [x] Webview 树形 JSON 渲染 → Task 12
- [x] 每个节点输入框 + 发送AI → Task 12
- [x] 数据存储 → Task 4
- [x] AI 调用 → Task 5
- [x] 通信机制 → Task 6, Task 7, Task 10

**占位符检查:** 无 TBD、TODO、待实现等占位符

**类型一致性检查:** 所有接口和类型引用一致
