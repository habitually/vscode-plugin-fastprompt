// 消息队列：存储在组件挂载前收到的消息
const messageQueue: Array<{ type: string; payload: any }> = []
let messageHandler: ((type: string, payload: any) => void) | null = null

// 全局消息监听器
if (typeof window !== 'undefined') {
  window.addEventListener('message', (event: MessageEvent) => {
    const message = event.data
    console.log('[Visualization] Received message:', message.type, message)

    if (messageHandler) {
      messageHandler(message.type, message.payload)
    } else {
      // 组件还没准备好，将消息存入队列
      messageQueue.push({ type: message.type, payload: message.payload })
    }
  })
}

// 注册消息处理器
export function registerMessageHandler(handler: (type: string, payload: any) => void) {
  messageHandler = handler
  // 处理队列中的消息
  messageQueue.forEach(msg => {
    handler(msg.type, msg.payload)
  })
  messageQueue.length = 0
}
