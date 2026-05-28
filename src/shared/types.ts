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
 * Extension -> Webview 消息类型
 */
export type ExtensionMessage =
  | { type: 'INIT'; payload: { path: string; pathType: 'file' | 'folder' } }
  | { type: 'LOAD_RECORD'; payload: Record }
  | { type: 'HISTORY_LIST'; payload: HistoryItem[] }
  | { type: 'ERROR'; payload: { message: string } }
  | { type: 'SUCCESS'; payload: { message: string } }
  | { type: 'SKILL_DOWNLOADED'; payload: { skillName: string; path: string } }
  | { type: 'PATH_SELECTED'; payload: { path: string; pathType: 'file' | 'folder' } }
  | { type: 'SKILL_STATUS'; payload: { template: string; exists: boolean; path?: string } }

/**
 * Webview -> Extension 消息类型
 */
export type WebviewMessage =
  | { type: 'DOWNLOAD_SKILL'; payload: { template: string; targetPath: string } }
  | { type: 'LOAD_HISTORY'; payload: { recordId: string } }
  | { type: 'GET_HISTORY_LIST'; payload: { template: string } }
  | { type: 'OPEN_FILE'; payload: string }
  | { type: 'OPEN_VISUALIZATION'; payload: { recordId: string } }
  | { type: 'SEND_TO_CHAT'; payload: { stepId: string; title: string; desc: string; involvedFiles: string[]; userRequirement: string } }
  | { type: 'SELECT_PATH'; payload: { canSelectFiles: boolean; canSelectFolders: boolean } }
  | { type: 'CHECK_SKILL'; payload: { template: string } }
  | { type: 'EXECUTE_SKILL'; payload: { template: string; targetPath: string } }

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
  skillFile: string
}
