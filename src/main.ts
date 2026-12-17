import { createApp } from 'vue';
import App from './App.vue';
import './style.css';
import './motion.css';
import './ambient.css';
import './telegram.css';
import {prepareTelegramSdk} from './core/telegram';
void prepareTelegramSdk().then(()=>createApp(App).mount('#app'));
