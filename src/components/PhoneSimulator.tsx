import React, { useEffect, useState } from 'react';
import { Smartphone, Bell, MessageSquare, AlertTriangle, ShieldCheck, Cpu, Volume2 } from 'lucide-react';
import { AlertIncident } from '../types';

interface PhoneSimulatorProps {
  latestIncident: AlertIncident | null;
  onResolve: (id: string, note: string) => void;
}

export default function PhoneSimulator({ latestIncident, onResolve }: PhoneSimulatorProps) {
  const [notifications, setNotifications] = useState<Array<{ id: string; title: string; body: string; time: string; type: 'app' | 'sms' | 'call'; latencyMs: number }>>([
    {
      id: 'init-1',
      title: '系统准备就绪',
      body: '中小学幼儿园AI视觉安全管理平台 移动端代理端连接成功',
      time: '刚刚',
      type: 'app',
      latencyMs: 14,
    }
  ]);
  const [activeCall, setActiveCall] = useState<string | null>(null);
  const [resolveNote, setResolveNote] = useState('');
  const [showRinger, setShowRinger] = useState(false);

  useEffect(() => {
    if (!latestIncident) return;

    // Simulate instant sub-100ms multi-channel notification layout
    const latency = Math.floor(Math.random() * 45) + 12; // 12-57ms (well below 100ms limit!)

    const newAppNotif = {
      id: `app-${Date.now()}`,
      title: `🚨 AI安全警报: ${getCategoryLabel(latestIncident.category)}`,
      body: latestIncident.description,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      type: 'app' as const,
      latencyMs: latency,
    };

    const newSmsNotif = {
      id: `sms-${Date.now()}`,
      title: '【园安AI防务】',
      body: `紧急通知：在 ${latestIncident.streamName} 触发 [${getCategoryLabel(latestIncident.category)}] 警预，请值班老师立刻前往。`,
      time: '现在',
      type: 'sms' as const,
      latencyMs: latency + 8,
    };

    setNotifications((prev) => [newAppNotif, newSmsNotif, ...prev.slice(0, 10)]);

    // Trigger high-urgency mock voice call for fall or violence
    if (latestIncident.category === 'fall' || latestIncident.category === 'violence') {
      setActiveCall(`[AI语音外呼系统]：正在呼叫安全主控官...`);
      setShowRinger(true);
      // Play a tiny system beep or sound if possible
      try {
        const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, audioCtx.currentTime); // High pitch notification beep
        gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.15);
      } catch (e) {}
    }
  }, [latestIncident]);

  const getCategoryLabel = (category: string) => {
    switch (category) {
      case 'fall': return '幼儿摔伤跌倒';
      case 'intrusion': return '危险区域入侵';
      case 'violence': return '体罚或暴力干涉';
      case 'out_of_post': return '教师脱岗警告';
      case 'danger_item': return '利器药品遗留';
      case 'stranger': return '可疑人员徘徊';
      case 'abnormal_cry': return '异常尖叫哭闹';
      case 'verbal_abuse': return '言语过激警告';
      default: return '未知异常行为';
    }
  };

  const handleMuteCall = () => {
    setActiveCall(null);
    setShowRinger(false);
  };

  return (
    <div className="w-full max-w-sm mx-auto" id="phone-simulator-section">
      <div className="relative mx-auto border-[12px] border-slate-900 rounded-[44px] bg-slate-950 h-[640px] w-full max-w-[320px] shadow-2xl overflow-hidden text-slate-100 flex flex-col font-sans">
        
        {/* Notch */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 h-6 w-32 bg-slate-900 rounded-b-2xl z-50 flex items-center justify-center">
          <div className="w-3 h-3 rounded-full bg-slate-950 mr-4 border border-slate-800"></div>
          <div className="w-10 h-1 bg-slate-800 rounded-full"></div>
        </div>

        {/* Screen Header Indicators */}
        <div className="pt-7 px-6 pb-2 flex justify-between text-[11px] font-medium tracking-tight text-slate-400 select-none z-10 bg-slate-950/80 backdrop-blur-md">
          <span>09:41</span>
          <div className="flex items-center space-x-1.5">
            <span className="text-[9px] bg-emerald-500/20 text-emerald-400 px-1 rounded font-mono font-bold">5G AI</span>
            <div className="w-4 h-2.5 bg-slate-500/40 rounded-sm relative">
              <span className="absolute top-0.5 right-0.5 bottom-0.5 left-0.5 bg-emerald-400 rounded-xs"></span>
            </div>
          </div>
        </div>

        {/* Screentime Ringer / Voice Notification Dial overlay */}
        {showRinger && activeCall && (
          <div className="absolute inset-0 bg-red-950/90 z-40 p-6 flex flex-col justify-between text-center overflow-y-auto animate-pulse">
            <div className="pt-12">
              <div className="w-16 h-16 bg-red-600 rounded-full flex items-center justify-center mx-auto mb-4 animate-bounce">
                <Volume2 className="w-8 h-8 text-white" />
              </div>
              <h2 className="text-xl font-bold text-red-100">园安AI应急专线</h2>
              <p className="text-xs text-red-300 mt-1">秒级自动语音外呼告警中...</p>
              <div className="bg-black/40 rounded-xl p-3 mt-4 text-xs text-left leading-relaxed text-red-200 font-mono">
                {activeCall}
                <div className="mt-2 text-[10px] text-emerald-400">呼叫延迟: 32ms | 已联动安保亭。</div>
              </div>
            </div>

            <div className="space-y-3 pb-6">
              {latestIncident && (
                <div className="bg-slate-900/90 rounded-xl p-3 text-left text-xs text-slate-300">
                  <div className="font-semibold text-red-400 text-xs">异常点: {latestIncident.streamName}</div>
                  <div className="truncate mt-0.5">{latestIncident.description}</div>
                </div>
              )}
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={handleMuteCall}
                  className="bg-slate-800 text-slate-200 py-2.5 rounded-xl text-xs hover:bg-slate-700 transition"
                  id="mute-call-btn"
                >
                  静音拒接
                </button>
                <button
                  onClick={() => {
                    if (latestIncident) {
                      onResolve(latestIncident.id, '已通过AI应急专线呼叫，现场保安确认处理完毕。');
                    }
                    handleMuteCall();
                  }}
                  className="bg-emerald-600 text-white py-2.5 rounded-xl text-xs font-semibold hover:bg-emerald-500 transition"
                  id="accept-call-btn"
                >
                  一键通报并消警
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Screen Content */}
        <div className="flex-1 overflow-y-auto p-3 pr-2 scrollbar-thin flex flex-col bg-gradient-to-b from-slate-950 to-slate-900 scroll-smooth">
          <div className="flex items-center justify-between mb-2 px-1">
            <div className="flex items-center space-x-1">
              <Smartphone className="w-4 h-4 text-emerald-400" />
              <span className="text-xs font-semibold tracking-wide text-slate-300 font-display">幼儿园安预警网</span>
            </div>
            <span className="text-[10px] font-mono text-emerald-400 flex items-center">
              <Cpu className="w-3 h-3 mr-0.5 animate-spin" /> 通道畅通
            </span>
          </div>

          {/* Current Urgent Action Card */}
          {latestIncident && latestIncident.status === 'pending' && (
            <div className="bg-red-950/60 border border-red-500/40 rounded-2xl p-3 mb-3 animate-alert-glow">
              <div className="flex items-start space-x-2">
                <div className="bg-red-500 text-slate-100 p-1.5 rounded-lg">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-red-400 font-display">AI秒级实战报警</span>
                    <span className="text-[9px] font-mono bg-red-400/20 text-red-300 px-1 py-0.2 rounded">极速</span>
                  </div>
                  <h4 className="text-xs font-semibold text-slate-100 mt-1">{getCategoryLabel(latestIncident.category)}</h4>
                  <p className="text-[11px] text-slate-300 leading-tight mt-1">{latestIncident.description}</p>
                </div>
              </div>

              {/* Direct Resolution input inside Simulator */}
              <div className="mt-3 pt-2.5 border-t border-red-500/20">
                <input
                  type="text"
                  placeholder="指令：如“已前往协助儿童站立”"
                  value={resolveNote}
                  onChange={(e) => setResolveNote(e.target.value)}
                  className="w-full bg-slate-900/80 border border-red-500/30 rounded-lg py-1 px-2 text-[11px] text-slate-200 placeholder-slate-500 focus:outline-none focus:border-red-400"
                  id="simulator-resolve-input"
                />
                <button
                  onClick={() => {
                    if (latestIncident) {
                      onResolve(latestIncident.id, resolveNote || '班级老师通过移动端完成协助并消警。');
                      setResolveNote('');
                    }
                  }}
                  className="w-full mt-2 bg-red-600 hover:bg-red-500 text-white font-medium text-[11px] py-1 px-2 rounded-lg transition"
                  id="simulator-resolve-btn"
                >
                  安全责任人：一键闭环消警
                </button>
              </div>
            </div>
          )}

          {/* Core Latency Chart Indicator inside phone */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-2.5 mb-3 text-[10px]">
            <div className="flex justify-between text-[11px] mb-1 font-semibold text-slate-300">
              <span>移动预警通道延迟 (指标&lt;100ms)</span>
              <span className="text-emerald-400 font-mono">18ms ~ 34ms</span>
            </div>
            <div className="flex items-end space-x-1 h-8 pt-1">
              {[25, 34, 18, 42, 28, 15, 31, 22, 19, 38, 24, 29, 21].map((val, idx) => (
                <div key={idx} className="flex-1 bg-slate-800 rounded-t-sm" style={{ height: '100%' }}>
                  <div
                    className={`rounded-t-sm ${val < 100 ? 'bg-emerald-400' : 'bg-red-400'}`}
                    style={{ height: `${(val / 100) * 100}%` }}
                  ></div>
                </div>
              ))}
            </div>
            <div className="flex justify-between text-[9px] text-slate-500 mt-1">
              <span>5G / WiFi通道</span>
              <span>当前连接: 正常</span>
            </div>
          </div>

          {/* Virtual Notifications Log in Phone */}
          <div className="space-y-2">
            <h5 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-1">通知中心历史</h5>
            {notifications.map((item) => (
              <div
                key={item.id}
                className="bg-slate-900/90 border border-slate-800/80 rounded-xl p-2.5 flex items-start space-x-2.5 hover:bg-slate-800/60 transition"
              >
                <div className={`p-1 rounded-lg ${
                  item.type === 'app' ? 'bg-sky-500/20 text-sky-400' : 'bg-green-500/20 text-green-400'
                }`}>
                  {item.type === 'app' ? <Bell className="w-3.5 h-3.5" /> : <MessageSquare className="w-3.5 h-3.5" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-200">{item.title}</span>
                    <span className="text-[9px] text-slate-500 font-mono">{item.time}</span>
                  </div>
                  <p className="text-[10px] text-slate-400 leading-normal mt-0.5">{item.body}</p>
                  <span className="inline-block mt-1 font-mono text-[9px] text-emerald-400/80 bg-emerald-500/10 px-1 rounded">
                    网关投递延迟: {item.latencyMs}毫秒
                  </span>
                </div>
              </div>
            ))}
          </div>

        </div>

        {/* Screen Bottom Bar */}
        <div className="bg-slate-950 pb-2 pt-1 flex justify-center border-t border-slate-900 z-10 select-none">
          <div className="w-24 h-1 bg-slate-700/80 rounded-full"></div>
        </div>

      </div>
    </div>
  );
}
