import * as vscode from 'vscode'
import { ExtensionMessage, WebviewMessage, Record as FastPromptRecord, Step } from '../shared/types'

/**
 * Sidebar View Provider - 左侧边栏展示
 */
export class SidebarViewProvider implements vscode.WebviewViewProvider {
  private static instance: SidebarViewProvider | undefined
  private _view: vscode.WebviewView | undefined
  private currentPath: string = ''
  private currentPathType: 'file' | 'folder' = 'folder'

  private constructor(private readonly context: vscode.ExtensionContext) {}

  public static getInstance(context: vscode.ExtensionContext): SidebarViewProvider {
    if (!SidebarViewProvider.instance) {
      SidebarViewProvider.instance = new SidebarViewProvider(context)
    }
    return SidebarViewProvider.instance
  }

  public resolveWebviewView(
    webviewView: vscode.WebviewView,
    _context: vscode.WebviewViewResolveContext,
    _token: vscode.CancellationToken
  ): void {
    this._view = webviewView

    webviewView.webview.options = {
      enableScripts: true,
      localResourceRoots: [this.context.extensionUri],
    }

    webviewView.webview.html = this._getHtmlForWebview(webviewView.webview)

    webviewView.webview.onDidReceiveMessage(async (data: WebviewMessage) => {
      await this._handleMessage(data)
    })

    // 初始化时设置默认路径为工作区根目录
    this._setDefaultPath()
  }

  /**
   * 设置默认路径为工作区根目录
   */
  private _setDefaultPath(): void {
    const workspaceFolders = vscode.workspace.workspaceFolders
    if (workspaceFolders && workspaceFolders.length > 0) {
      const workspaceRoot = workspaceFolders[0].uri.fsPath
      this.currentPath = workspaceRoot
      this.currentPathType = 'folder'
      this._sendMessage({ type: 'INIT', payload: { path: workspaceRoot, pathType: 'folder' } })
    }
  }

  public updatePath(path: string, pathType: 'file' | 'folder'): void {
    this.currentPath = path
    this.currentPathType = pathType
    if (this._view) {
      this._sendMessage({ type: 'INIT', payload: { path, pathType } })
    }
  }

  private async _handleMessage(message: WebviewMessage): Promise<void> {
    switch (message.type) {
      case 'GET_HISTORY_LIST': {
        const history = await this._getHistoryList(message.payload.template)
        this._sendMessage({ type: 'HISTORY_LIST', payload: history })
        break
      }

      case 'DOWNLOAD_SKILL': {
        await this._handleDownloadSkill(message.payload.template, message.payload.targetPath)
        break
      }

      case 'LOAD_HISTORY': {
        const record = await this._loadHistoryRecord(message.payload.recordId)
        if (record) {
          this._sendMessage({ type: 'LOAD_RECORD', payload: record })
        }
        break
      }

      case 'OPEN_FILE': {
        const uri = vscode.Uri.file(message.payload)
        vscode.commands.executeCommand('vscode.open', uri)
        break
      }

      case 'OPEN_VISUALIZATION': {
        await VisualizationPanel.open(this.context, message.payload.recordId)
        break
      }

      case 'SEND_TO_CHAT': {
        // 发送消息到 VSCode Chat
        await this._sendToChat(message.payload)
        break
      }

      case 'SELECT_PATH': {
        await this._handleSelectPath(message.payload.canSelectFiles, message.payload.canSelectFolders)
        break
      }

      case 'CHECK_SKILL': {
        await this._handleCheckSkill(message.payload.template)
        break
      }

      case 'EXECUTE_SKILL': {
        await this._handleExecuteSkill(message.payload.template, message.payload.targetPath)
        break
      }
    }
  }

  private async _sendToChat(payload: { stepId: string; title: string; desc: string; involvedFiles: string[]; userRequirement: string }): Promise<void> {
    // 生成优化后的 prompt
    const prompt = this._generatePrompt(payload)

    // 使用 VSCode Chat API 发送消息
    try {
      // 尝试使用 Chat API
      const chatExtension = vscode.extensions.getExtension('vscode.chat')
      if (chatExtension) {
        // 如果有 Chat API，使用它
        await vscode.commands.executeCommand('workbench.action.chat.open', prompt)
      } else {
        // 否则复制到剪贴板并提示用户
        await vscode.env.clipboard.writeText(prompt)
        vscode.window.showInformationMessage('Prompt 已复制到剪贴板，请粘贴到聊天框中')
      }
    } catch {
      // 如果 Chat API 不可用，复制到剪贴板
      await vscode.env.clipboard.writeText(prompt)
      vscode.window.showInformationMessage('Prompt 已复制到剪贴板，请粘贴到聊天框中')
    }
  }

  private async _handleSelectPath(canSelectFiles: boolean, canSelectFolders: boolean): Promise<void> {
    const options: vscode.OpenDialogOptions = {
      canSelectFiles,
      canSelectFolders,
      canSelectMany: false,
      openLabel: '选择',
    }

    const uris = await vscode.window.showOpenDialog(options)

    if (uris && uris.length > 0) {
      const selectedUri = uris[0]
      const path = selectedUri.fsPath
      const pathType = (await vscode.workspace.fs.stat(selectedUri)).type === vscode.FileType.Directory
        ? 'folder'
        : 'file'

      this.currentPath = path
      this.currentPathType = pathType

      this._sendMessage({ type: 'PATH_SELECTED', payload: { path, pathType } })
    }
  }

  private _generatePrompt(payload: { stepId: string; title: string; desc: string; involvedFiles: string[]; userRequirement: string }): string {
    const filesList = payload.involvedFiles.map(f => `- ${f}`).join('\n')

    return `## 任务：${payload.title}

### 任务描述
${payload.desc}

### 涉及文件
${filesList}

### 用户需求
${payload.userRequirement}

### 要求
请根据上述任务描述和用户需求，对涉及的文件进行相应的修改或优化。`
  }

  private async _getHistoryList(template: string): Promise<{ id: string; name: string; createdAt: string }[]> {
    const workspaceFolders = vscode.workspace.workspaceFolders
    if (!workspaceFolders || workspaceFolders.length === 0) {
      return []
    }

    const workspaceRoot = workspaceFolders[0].uri

    // 根据模板确定历史记录目录
    const historyDirMap: Record<string, string> = {
      'vue-router': 'fastprompt/docs/vue-router',
      'api-interface': 'fastprompt/docs/api-interface',
    }

    const historyDir = historyDirMap[template]
    if (!historyDir) {
      return []
    }

    const historyPath = vscode.Uri.joinPath(workspaceRoot, historyDir)

    try {
      const files = await vscode.workspace.fs.readDirectory(historyPath)
      const historyItems: { id: string; name: string; createdAt: string }[] = []

      for (const [name, fileType] of files) {
        if (name.endsWith('.json') && fileType === vscode.FileType.File) {
          try {
            const filePath = vscode.Uri.joinPath(historyPath, name)
            const content = await vscode.workspace.fs.readFile(filePath)
            const record = JSON.parse(new TextDecoder().decode(content)) as FastPromptRecord

            historyItems.push({
              id: record.id || name.replace('.json', ''),
              name: record.targetPath || name.replace('.json', ''),
              createdAt: record.createdAt || new Date().toISOString(),
            })
          } catch {
            // 如果解析失败，使用文件名作为记录
            historyItems.push({
              id: name.replace('.json', ''),
              name: name.replace('.json', ''),
              createdAt: new Date().toISOString(),
            })
          }
        }
      }

      return historyItems.sort((a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      )
    } catch {
      return []
    }
  }

  private async _loadHistoryRecord(recordId: string): Promise<FastPromptRecord | undefined> {
    const workspaceFolders = vscode.workspace.workspaceFolders
    if (!workspaceFolders || workspaceFolders.length === 0) {
      return undefined
    }

    const workspaceRoot = workspaceFolders[0].uri

    // 尝试在各个模板目录中查找
    const searchDirs = ['fastprompt/docs/vue-router', 'fastprompt/docs/api-interface']

    for (const dir of searchDirs) {
      const historyPath = vscode.Uri.joinPath(workspaceRoot, dir)
      try {
        const files = await vscode.workspace.fs.readDirectory(historyPath)
        for (const [name] of files) {
          if (name.includes(recordId) || name === `${recordId}.json`) {
            const filePath = vscode.Uri.joinPath(historyPath, name)
            const content = await vscode.workspace.fs.readFile(filePath)
            return JSON.parse(new TextDecoder().decode(content)) as FastPromptRecord
          }
        }
      } catch {
        continue
      }
    }

    return undefined
  }

  private async _handleDownloadSkill(template: string, targetPath: string): Promise<void> {
    try {
      // 获取工作区根目录
      const workspaceFolders = vscode.workspace.workspaceFolders
      if (!workspaceFolders || workspaceFolders.length === 0) {
        this._sendMessage({ type: 'ERROR', payload: { message: '没有打开的工作区' } })
        return
      }

      const workspaceRoot = workspaceFolders[0].uri

      // 根据 template 确定要下载的 skill 文件
      const skillMap: Record<string, { skillName: string; skillFile: string }> = {
        'vue-router': { skillName: 'analyze-vue-route', skillFile: 'SKILL.md' },
        'api-interface': { skillName: 'analyze-api', skillFile: 'SKILL.md' },
      }

      const skillInfo = skillMap[template]
      if (!skillInfo) {
        this._sendMessage({ type: 'ERROR', payload: { message: `未知的模板: ${template}` } })
        return
      }

      // 目标目录: fastprompt/skills/{skillName}/
      const targetDir = vscode.Uri.joinPath(workspaceRoot, 'fastprompt', 'skills', skillInfo.skillName)

      // 确保目录存在
      try {
        await vscode.workspace.fs.stat(targetDir)
      } catch {
        await vscode.workspace.fs.createDirectory(targetDir)
      }

      // 读取插件中的 skill 文件
      const skillSourcePath = vscode.Uri.joinPath(
        this.context.extensionUri,
        'src',
        'skills',
        skillInfo.skillName,
        skillInfo.skillFile
      )

      let skillContent: Uint8Array
      try {
        skillContent = await vscode.workspace.fs.readFile(skillSourcePath)
      } catch {
        // 如果文件不存在，创建一个默认的 skill 文件
        const defaultContent = this._getDefaultSkillContent(skillInfo.skillName, targetPath)
        skillContent = Buffer.from(defaultContent, 'utf-8')
      }

      // 写入目标文件
      const targetFilePath = vscode.Uri.joinPath(targetDir, skillInfo.skillFile)
      await vscode.workspace.fs.writeFile(targetFilePath, skillContent)

      // 通知 webview
      this._sendMessage({
        type: 'SKILL_DOWNLOADED',
        payload: { skillName: skillInfo.skillName, path: targetFilePath.fsPath }
      })

      // 显示成功消息
      vscode.window.showInformationMessage(`Skill "${skillInfo.skillName}" 已下载到 fastprompt/skills/${skillInfo.skillName}/`)

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '下载失败'
      this._sendMessage({ type: 'ERROR', payload: { message: errorMessage } })
    }
  }

  private _getDefaultSkillContent(skillName: string, targetPath: string): string {
    return `---
name: ${skillName}
description: 分析目标目录的代码结构
---

# ${skillName}

## 目标路径

${targetPath}

## 使用说明

请在实际使用时替换此文件为具体的 skill 内容。
`
  }

  private async _handleCheckSkill(template: string): Promise<void> {
    const workspaceFolders = vscode.workspace.workspaceFolders
    if (!workspaceFolders || workspaceFolders.length === 0) {
      this._sendMessage({ type: 'SKILL_STATUS', payload: { template, exists: false } })
      return
    }

    const workspaceRoot = workspaceFolders[0].uri

    const skillMap: Record<string, { skillName: string; skillFile: string }> = {
      'vue-router': { skillName: 'analyze-vue-route', skillFile: 'SKILL.md' },
      'api-interface': { skillName: 'analyze-api', skillFile: 'SKILL.md' },
    }

    const skillInfo = skillMap[template]
    if (!skillInfo) {
      this._sendMessage({ type: 'SKILL_STATUS', payload: { template, exists: false } })
      return
    }

    const skillPath = vscode.Uri.joinPath(workspaceRoot, 'fastprompt', 'skills', skillInfo.skillName, skillInfo.skillFile)

    try {
      await vscode.workspace.fs.stat(skillPath)
      this._sendMessage({ type: 'SKILL_STATUS', payload: { template, exists: true, path: skillPath.fsPath } })
    } catch {
      this._sendMessage({ type: 'SKILL_STATUS', payload: { template, exists: false } })
    }
  }

  private async _handleExecuteSkill(template: string, targetPath: string): Promise<void> {
    const workspaceFolders = vscode.workspace.workspaceFolders
    if (!workspaceFolders || workspaceFolders.length === 0) {
      this._sendMessage({ type: 'ERROR', payload: { message: '没有打开的工作区' } })
      return
    }

    const workspaceRoot = workspaceFolders[0].uri

    const skillMap: Record<string, { skillName: string; skillFile: string }> = {
      'vue-router': { skillName: 'analyze-vue-route', skillFile: 'SKILL.md' },
      'api-interface': { skillName: 'analyze-api', skillFile: 'SKILL.md' },
    }

    const skillInfo = skillMap[template]
    if (!skillInfo) {
      this._sendMessage({ type: 'ERROR', payload: { message: `未知的模板: ${template}` } })
      return
    }

    const skillPath = vscode.Uri.joinPath(workspaceRoot, 'fastprompt', 'skills', skillInfo.skillName, skillInfo.skillFile)

    try {
      const content = await vscode.workspace.fs.readFile(skillPath)
      const skillContent = new TextDecoder().decode(content)

      // 构建发送到 Chat 的 prompt
      const prompt = `${skillContent}

---

目标路径: ${targetPath}`

      // 尝试直接打开 Chat 并携带消息
      try {
        // 方式1: 使用 workbench.action.chat.open 命令，携带 query 参数
        // 在 prompt 前添加 /new 命令来清除上下文
        const clearPrompt = `\n\n${prompt}`

        await vscode.commands.executeCommand('workbench.action.chat.open', {
          query: clearPrompt
        })

        // 发送成功消息
        this._sendMessage({ type: 'SUCCESS', payload: { message: '已打开 Chat 并填充内容' } })
      } catch (error) {
        // 如果方式1失败，尝试方式2: 复制到剪贴板并打开 Chat
        console.log('[FastPrompt] workbench.action.chat.open failed, trying fallback:', error)

        await vscode.env.clipboard.writeText(prompt)

        try {
          // 打开 Chat 视图
          await vscode.commands.executeCommand('workbench.panel.chat.view.copilot.focus')

          // 发送成功消息
          this._sendMessage({ type: 'SUCCESS', payload: { message: '内容已复制，请粘贴到 Chat' } })

          vscode.window.showInformationMessage('Skill 内容已复制到剪贴板，请在 Chat 中粘贴 (Ctrl/Cmd+V)')
        } catch {
          // 如果 Chat 不可用，提示用户
          this._sendMessage({ type: 'SUCCESS', payload: { message: '内容已复制到剪贴板' } })
          vscode.window.showInformationMessage('Skill 内容已复制到剪贴板，请粘贴到聊天框中')
        }
      }
    } catch {
      this._sendMessage({ type: 'ERROR', payload: { message: 'Skill 文件不存在，请先下载' } })
    }
  }

  private _sendMessage(message: ExtensionMessage): void {
    this._view?.webview.postMessage(message)
  }

  private _getHtmlForWebview(webview: vscode.Webview): string {
    const scriptUri = webview.asWebviewUri(
      vscode.Uri.joinPath(this.context.extensionUri, 'out', 'webview', 'sidebar', 'index.js')
    )
    const cspSource = webview.cspSource

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${cspSource} 'unsafe-inline'; script-src ${cspSource} 'unsafe-eval';">
      </head>
      <body style="background:#1e1e1e;color:#d4d4d4;margin:0;padding:12px;">
        <div id="app">Loading...</div>
        <script src="${scriptUri}"></script>
      </body>
      </html>
    `
  }
}

/**
 * Visualization Panel - 中间区域展示的可视化面板
 */
export class VisualizationPanel {
  private static currentPanel: VisualizationPanel | undefined
  private panel: vscode.WebviewPanel | undefined
  private currentRecord: FastPromptRecord | undefined

  private constructor(
    private readonly context: vscode.ExtensionContext,
    private readonly extensionUri: vscode.Uri
  ) {}

  public static async open(context: vscode.ExtensionContext, recordId: string): Promise<void> {
    const workspaceFolders = vscode.workspace.workspaceFolders
    if (!workspaceFolders || workspaceFolders.length === 0) {
      vscode.window.showErrorMessage('没有打开的工作区')
      return
    }

    const workspaceRoot = workspaceFolders[0].uri
    const searchDirs = ['fastprompt/docs/vue-router', 'fastprompt/docs/api-interface']

    let record: FastPromptRecord | undefined
    for (const dir of searchDirs) {
      const historyPath = vscode.Uri.joinPath(workspaceRoot, dir)
      try {
        const files = await vscode.workspace.fs.readDirectory(historyPath)
        for (const [name] of files) {
          if (name.includes(recordId) || name === `${recordId}.json`) {
            const filePath = vscode.Uri.joinPath(historyPath, name)
            const content = await vscode.workspace.fs.readFile(filePath)
            record = JSON.parse(new TextDecoder().decode(content)) as FastPromptRecord
            break
          }
        }
      } catch {
        continue
      }
      if (record) break
    }

    if (!record) {
      vscode.window.showErrorMessage('无法加载历史记录')
      return
    }

    // 如果面板已存在，显示并更新数据
    if (VisualizationPanel.currentPanel) {
      VisualizationPanel.currentPanel.panel?.reveal(vscode.ViewColumn.One)
      VisualizationPanel.currentPanel._sendMessage({ type: 'LOAD_RECORD', payload: record })
      VisualizationPanel.currentPanel.currentRecord = record
      return
    }

    // 创建新面板
    VisualizationPanel.currentPanel = new VisualizationPanel(context, context.extensionUri)
    VisualizationPanel.currentPanel.currentRecord = record
    VisualizationPanel.currentPanel._createPanel(record)
  }

  private _createPanel(record: FastPromptRecord): void {
    this.panel = vscode.window.createWebviewPanel(
      'fastprompt.visualization',
      `FastPrompt - ${record.id}`,
      vscode.ViewColumn.One,
      {
        enableScripts: true,
        retainContextWhenHidden: true,
      }
    )

    this.panel.webview.html = this._getVisualizationHtml(this.panel.webview)

    this.panel.webview.onDidReceiveMessage(async (data: WebviewMessage) => {
      if (data.type === 'OPEN_FILE') {
        const uri = vscode.Uri.file(data.payload)
        vscode.commands.executeCommand('vscode.open', uri)
      } else if (data.type === 'SEND_TO_CHAT') {
        await this._sendToChat(data.payload)
      }
    })

    this.panel.onDidDispose(() => {
      VisualizationPanel.currentPanel = undefined
    })

    // 发送记录数据
    setTimeout(() => {
      this._sendMessage({ type: 'LOAD_RECORD', payload: record })
    }, 100)
  }

  private async _sendToChat(payload: { stepId: string; title: string; desc: string; involvedFiles: string[]; userRequirement: string }): Promise<void> {
    const prompt = this._generatePrompt(payload)

    try {
      await vscode.commands.executeCommand('workbench.action.chat.open', prompt)
    } catch {
      await vscode.env.clipboard.writeText(prompt)
      vscode.window.showInformationMessage('Prompt 已复制到剪贴板，请粘贴到聊天框中')
    }
  }

  private _generatePrompt(payload: { stepId: string; title: string; desc: string; involvedFiles: string[]; userRequirement: string }): string {
    const filesList = payload.involvedFiles.map(f => `- ${f}`).join('\n')

    return `## 任务：${payload.title}

### 任务描述
${payload.desc}

### 涉及文件
${filesList}

### 用户需求
${payload.userRequirement}

### 要求
请根据上述任务描述和用户需求，对涉及的文件进行相应的修改或优化。`
  }

  private _sendMessage(message: ExtensionMessage): void {
    this.panel?.webview.postMessage(message)
  }

  private _getVisualizationHtml(webview: vscode.Webview): string {
    const scriptUri = webview.asWebviewUri(
      vscode.Uri.joinPath(this.extensionUri, 'out', 'webview', 'visualization', 'index.js')
    )
    const cspSource = webview.cspSource

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${cspSource} 'unsafe-inline'; script-src ${cspSource} 'unsafe-eval';">
      </head>
      <body style="background:#1e1e1e;color:#d4d4d4;margin:0;padding:0;height:100vh;overflow:hidden;">
        <div id="app">Loading...</div>
        <script src="${scriptUri}"></script>
      </body>
      </html>
    `
  }
}

// 导出类型保持兼容
export { Step }
