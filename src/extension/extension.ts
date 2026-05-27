import * as vscode from 'vscode'
import { SidebarViewProvider } from './webviewProvider'

export function activate(context: vscode.ExtensionContext): void {
  console.log('FastPrompt extension is now active')

  const sidebarProvider = SidebarViewProvider.getInstance(context)

  // 注册 Sidebar View Provider
  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider(
      'fastprompt.sidebar',
      sidebarProvider,
      {
        webviewOptions: {
          retainContextWhenHidden: true,
        },
      }
    )
  )

  // 注册打开可视化面板的命令
  context.subscriptions.push(
    vscode.commands.registerCommand('fastprompt.openVisualization', (uri?: vscode.Uri) => {
      if (uri) {
        // 如果从右键菜单触发，使用文件路径
        const path = uri.fsPath
        const isFolder = !uri.path.includes('.') || uri.path.split('/').pop()?.includes('.') === false
        sidebarProvider.updatePath(path, isFolder ? 'folder' : 'file')
      }
    })
  )
}

export function deactivate(): void {
  console.log('FastPrompt extension is now deactivated')
}
