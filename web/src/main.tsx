import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import "./styles/mobile.css";
import "./styles/z-index.css";
import { initResponsive } from "./utils/responsive";
import { initiOSWhiteScreenRecovery } from "./hooks/useMapResize";
import { startHeartbeat, onHeartbeatCrash } from "./monitoring/heartbeat";
import { triggerRecovery } from "./monitoring/crashRecovery";

// 初始化响应式（rem 动态计算）
initResponsive();

// 初始化 iOS 白屏恢复
initiOSWhiteScreenRecovery();

// 初始化 Heartbeat 健康检测
startHeartbeat();

// Heartbeat 超时时触发 Crash 恢复
onHeartbeatCrash(() => {
  triggerRecovery();
});

createRoot(document.getElementById("root")!).render(<App />);