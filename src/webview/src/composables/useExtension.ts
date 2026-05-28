import { ref, reactive } from 'vue'
import type { ExtensionMessage, WebviewMessage } from '../../../shared/types'

// 全局单例
let vscodeApi: { postMessage: (message: WebviewMessage) => void } | null = null
const messageHandlers = new Map<string, (payload: unknown) => void>()
const globalCurrentPath = ref<string>('')
const globalCurrentPathType = ref<'file' | 'folder'>('folder')
const globalIsLoading = ref(false)
const globalError = ref<string | null>(null)
const globalSkillStatus = reactive<Record<string, { exists: boolean; path?: string }>>({})

function getVsCodeApi(): { postMessage: (message: WebviewMessage) => void } {
  if (vscodeApi) return vscodeApi

  // 检查是否在浏览器环境中
  if (typeof globalThis !== 'undefined' && typeof (globalThis as any).acquireVsCodeApi === 'function') {
    vscodeApi = (globalThis as any).acquireVsCodeApi()
  } else {
    // 创建 mock API
    const mockApi: { postMessage: (message: WebviewMessage) => void } = {
      postMessage: (message: WebviewMessage) => {
        console.log('[Mock] postMessage:', message)
      },
    }
    vscodeApi = mockApi
  }
  return vscodeApi
}

// 全局消息处理
let isListenerAdded = false

function setupGlobalListener() {
  if (isListenerAdded) return
  isListenerAdded = true

  if (typeof globalThis !== 'undefined' && typeof (globalThis as any).addEventListener === 'function') {
    (globalThis as any).addEventListener('message', (event: MessageEvent) => {
      const message = event.data as ExtensionMessage
      console.log('[Webview] Received message:', message.type, message)

      switch (message.type) {
        case 'INIT':
          globalCurrentPath.value = message.payload.path
          globalCurrentPathType.value = message.payload.pathType
          break
        case 'PATH_SELECTED':
          globalCurrentPath.value = message.payload.path
          globalCurrentPathType.value = message.payload.pathType
          break
        case 'SKILL_STATUS':
          globalSkillStatus[message.payload.template] = {
            exists: message.payload.exists,
            path: message.payload.path,
          }
          break
        case 'SUCCESS':
          globalIsLoading.value = false
          // 可以在这里添加成功提示的逻辑
          console.log('[Webview] Success:', message.payload.message)
          break
        case 'ERROR':
          globalIsLoading.value = false
          globalError.value = message.payload.message
          // 自动清除错误提示（5秒后）
          setTimeout(() => {
            globalError.value = null
          }, 5000)
          break
      }

      // 调用注册的处理器
      const handler = messageHandlers.get(message.type)
      if (handler) {
        handler(message.payload)
      }
    })
  }
}

export function useExtension() {
  getVsCodeApi()
  setupGlobalListener()

  const sendMessage = (message: WebviewMessage) => {
    console.log('[Webview] Sending message:', message)
    getVsCodeApi().postMessage(message)
  }

  const onMessage = (type: string, handler: (payload: unknown) => void) => {
    messageHandlers.set(type, handler)
  }

  const downloadSkill = (template: string, targetPath: string) => {
    globalIsLoading.value = true
    globalError.value = null
    sendMessage({ type: 'DOWNLOAD_SKILL', payload: { template, targetPath } })
  }

  const getHistoryList = (template: string) => {
    sendMessage({ type: 'GET_HISTORY_LIST', payload: { template } })
  }

  const loadHistory = (recordId: string) => {
    sendMessage({ type: 'LOAD_HISTORY', payload: { recordId } })
  }

  const openFile = (path: string) => {
    sendMessage({ type: 'OPEN_FILE', payload: path })
  }

  const openVisualization = (recordId: string) => {
    sendMessage({ type: 'OPEN_VISUALIZATION', payload: { recordId } })
  }

  const sendToChat = (payload: { stepId: string; title: string; desc: string; involvedFiles: string[]; userRequirement: string }) => {
    sendMessage({ type: 'SEND_TO_CHAT', payload })
  }

  const clearError = () => {
    globalError.value = null
  }

  const selectPath = (canSelectFiles: boolean = true, canSelectFolders: boolean = true) => {
    sendMessage({ type: 'SELECT_PATH', payload: { canSelectFiles, canSelectFolders } })
  }

  const checkSkill = (template: string) => {
    sendMessage({ type: 'CHECK_SKILL', payload: { template } })
  }

  const executeSkill = (template: string, targetPath: string) => {
    globalIsLoading.value = true
    globalError.value = null
    sendMessage({ type: 'EXECUTE_SKILL', payload: { template, targetPath } })

    // 3秒后重置 loading 状态（如果没有错误）
    setTimeout(() => {
      globalIsLoading.value = false
    }, 3000)
  }

  return {
    currentPath: globalCurrentPath,
    currentPathType: globalCurrentPathType,
    isLoading: globalIsLoading,
    error: globalError,
    skillStatus: globalSkillStatus,
    sendMessage,
    onMessage,
    downloadSkill,
    getHistoryList,
    loadHistory,
    openFile,
    openVisualization,
    sendToChat,
    clearError,
    selectPath,
    checkSkill,
    executeSkill,
  }
}
