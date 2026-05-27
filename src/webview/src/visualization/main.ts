import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import '../style.css'

// 导入消息处理器模块，确保监听器尽早设置
import './messageHandler'

const app = createApp(App)
app.use(createPinia())
app.mount('#app')
