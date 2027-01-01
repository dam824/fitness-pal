import { createApp } from 'vue'
import App from './Portal.vue'
import './style.css'
createApp(App).mount('#app')
if (import.meta.env.PROD && 'serviceWorker' in navigator)
  navigator.serviceWorker.register('/sw.js').catch(() => {})
