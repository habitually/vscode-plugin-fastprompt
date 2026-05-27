import * as vscode from 'vscode'
import { Record, HistoryItem } from '../../shared/types'

const RECORDS_DIR = '.fastprompt/records'

export class Storage {
  constructor(_context: vscode.ExtensionContext) {}


  private getWorkspaceRoot(): vscode.Uri | undefined {
    const workspaceFolders = vscode.workspace.workspaceFolders
    return workspaceFolders?.[0]?.uri
  }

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
}
