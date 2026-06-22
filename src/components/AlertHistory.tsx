import React, { useState, useEffect, useRef } from 'react';
import { AlertCircle, Play, Check, Trash2, Download, ExternalLink, RefreshCw, FileSpreadsheet, ShieldCheck, Sparkles, CheckSquare, Clock, Video, Activity } from 'lucide-react';
import { AlertIncident, AlertCategory } from '../types';

interface AlertHistoryProps {
  incidents: AlertIncident[];
  onResolveIncident: (id: string, note: string) => void;
  onClearIncidents: () => void;
}

export default function AlertHistory({ incidents, onResolveIncident, onClearIncidents }: AlertHistoryProps) {
  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(null);
  const [isPlayingClip, setIsPlayingClip] = useState<boolean>(false);
  const [clipSeconds, setClipSeconds] = useState<number>(0);
  const [auditNote, setAuditNote] = useState<string>('');
  
  const clipCanvasRef = useRef<HTMLCanvasElement>(null);
  const selectedIncident = incidents.find(i => i.id === selectedIncidentId);

  // Replay timeline multiplier
  useEffect(() => {
    let interval: any;
    if (isPlayingClip && selectedIncident) {
      setClipSeconds(0);
      interval = setInterval(() => {
        setClipSeconds(prev => {
          if (prev >= 10) {
            return 0; // infinite replay loop of the 10-second safety clip
          }
          return prev + 1;
        });
      }, 1000);
    } else {
      setClipSeconds(0);
    }
    return () => clearInterval(interval);
  }, [isPlayingClip, selectedIncidentId]);

  // Paint the 10-second clip rendering skeleton animation on canvas!
  useEffect(() => {
    if (!isPlayingClip || !selectedIncident) return;
    let animId: number;
    let frameAngle = 0;

    const renderClipFrame = () => {
      const canvas = clipCanvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Deep obsidian space
      ctx.fillStyle = '#090d16';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Playback OSD indicators
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(20, 20, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 9px font-mono';
      ctx.fillText(`REPLAY-HD (10s SECURE CLIP) | SEC: ${clipSeconds}s / 10s`, 30, 23);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.fillText(`INCIDENT_NODE: ${selectedIncident.streamName}`, 30, 36);

      // Draw mathematical wave or timeline bar at bottom
      ctx.fillStyle = 'rgba(30, 41, 59, 0.8)';
      ctx.fillRect(0, canvas.height - 15, canvas.width, 15);
      
      // Progress slider
      ctx.fillStyle = '#ef4444';
      const progressW = (clipSeconds / 10) * canvas.width;
      ctx.fillRect(0, canvas.height - 15, progressW, 15);

      ctx.fillStyle = '#fff';
      ctx.font = '8px font-mono';
      ctx.fillText(`-5s BEFORE | PRE-TRIGGER BUFFER | +5s AFTER EVENT`, 10, canvas.height - 5);

      // Act animation based on category
      frameAngle += 0.05;
      const swingY = Math.sin(frameAngle) * 10;

      if (selectedIncident.category === 'fall') {
        // Render toddler falling animation
        if (clipSeconds < 4) {
          // Normal walking before fall (-5s)
          drawSkeletonReplay(ctx, canvas.width / 2, 70, 'normal', '幼童ID:04 (站立游玩中)', '#10b981');
        } else {
          // Falling prone (+5s)
          drawSkeletonReplay(ctx, canvas.width / 2, 85, 'fallen', `幼童ID:04跌卧中 (第${clipSeconds-4}s平躺)`, '#ef4444');
          
          // Shockwave pulsing circles over incident
          ctx.strokeStyle = 'rgba(239, 68, 68, 0.2)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(canvas.width / 2, 110, (frameAngle % 3) * 15 + 10, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (selectedIncident.category === 'intrusion') {
        // Red staircase warning
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 1.5;
        ctx.moveTo(35, 110); ctx.lineTo(125, 110); ctx.stroke();
        ctx.fillStyle = 'rgba(239, 68, 68, 0.06)';
        ctx.fillRect(35, 110, 90, 40);

        const intrudeX = 25 + clipSeconds * 12;
        const color = intrudeX > 35 ? '#ef4444' : '#f97316';
        drawSkeletonReplay(ctx, intrudeX, 70, 'normal', `幼童ID:08 (${intrudeX > 35 ? '越线入侵!' : '走近通道'})`, color);
      } else if (selectedIncident.category === 'violence') {
        // Physical struggle
        drawSkeletonReplay(ctx, canvas.width / 2 - 30, 65, 'adult', '教职工 (大幅位移过激)', '#f97316');
        drawSkeletonReplay(ctx, canvas.width / 2 + 10, 75, 'fallen', '幼童 (受拉力拖拽中)', '#ef4444');
        
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(canvas.width / 2 - 10, 90);
        ctx.lineTo(canvas.width / 2 + 10, 90);
        ctx.stroke();
      } else {
        // General category safe or general target
        drawSkeletonReplay(ctx, canvas.width / 2, 70, 'normal', '目标安全活动监控', '#38bdf8');
      }

      animId = requestAnimationFrame(renderClipFrame);
    };

    renderClipFrame();
    return () => cancelAnimationFrame(animId);
  }, [isPlayingClip, selectedIncidentId, clipSeconds]);

  const drawSkeletonReplay = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    pose: 'normal' | 'fallen' | 'adult',
    label: string,
    color: string
  ) => {
    ctx.lineWidth = 2;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;

    let headY = y;
    let chestY = y + 14;
    let pelvisY = y + 28;
    let feetY = y + 46;

    if (pose === 'fallen') {
      headY = y + 35;
      chestY = y + 35;
      pelvisY = y + 35;
      feetY = y + 35;
    }

    // Head
    ctx.beginPath();
    ctx.arc(x, headY - 3, 3, 0, Math.PI * 2);
    ctx.fill();

    // Spine
    ctx.beginPath();
    ctx.moveTo(x, headY);
    ctx.lineTo(x, pelvisY);
    ctx.stroke();

    // Arms
    ctx.beginPath();
    if (pose === 'fallen') {
      ctx.moveTo(x - 20, chestY);
      ctx.lineTo(x + 20, chestY);
    } else {
      ctx.moveTo(x - 10, chestY);
      ctx.lineTo(x, chestY);
      ctx.lineTo(x + 10, chestY);
    }
    ctx.stroke();

    // Legs
    ctx.beginPath();
    if (pose === 'fallen') {
      ctx.moveTo(x, pelvisY);
      ctx.lineTo(x + 20, feetY);
    } else {
      ctx.moveTo(x, pelvisY);
      ctx.lineTo(x - 7, feetY);
      ctx.moveTo(x, pelvisY);
      ctx.lineTo(x + 7, feetY);
    }
    ctx.stroke();

    // Label
    ctx.font = '7px font-mono';
    ctx.fillText(label, x - 25, headY - 10);
  };

  const getCategoryTheme = (category: AlertCategory) => {
    switch (category) {
      case 'fall':
        return { text: '骨骼摔地', bg: 'bg-rose-50 text-rose-700 border-rose-100' };
      case 'intrusion':
        return { text: '越界入侵', bg: 'bg-red-50 text-red-700 border-red-100' };
      case 'violence':
        return { text: '行为过激', bg: 'bg-amber-50 text-amber-700 border-amber-100' };
      case 'out_of_post':
        return { text: '教师脱岗', bg: 'bg-purple-50 text-purple-700 border-purple-100' };
      case 'danger_item':
        return { text: '危险物品', bg: 'bg-yellow-50 text-yellow-700 border-yellow-105' };
      case 'stranger':
        return { text: '可疑徘徊', bg: 'bg-slate-50 text-slate-700 border-slate-105' };
      case 'abnormal_cry':
        return { text: '异常尖叫', bg: 'bg-sky-50 text-sky-700 border-sky-105' };
      case 'verbal_abuse':
        return { text: '言语过激', bg: 'bg-orange-50 text-orange-700 border-orange-105' };
      default:
        return { text: '常规警预', bg: 'bg-slate-50 text-slate-500 border-slate-100' };
    }
  };

  // Export spreadsheet text directly to verify the excel requirement
  const handleExportCSV = () => {
    if (incidents.length === 0) {
      alert('当前事故日志无数据，无法导出报表。');
      return;
    }

    let csvContent = '\uFEFF'; // BOM for Excel Chinese characters compatibility
    csvContent += '事件ID,触发时间,发生监控点,安全警告类型,高精确置信度,现场问题详述,审核核销状态,核销老师及消警意见\n';

    incidents.forEach(item => {
      const cat = getCategoryTheme(item.category).text;
      const statusLabel = item.status === 'resolved' ? '安全消除(Resolved)' : item.status === 'dismissed' ? '虚警豁免(Dismissed)' : '挂起待查(Pending)';
      const resolver = item.resolverName || '无';
      const note = item.resolutionNote ? item.resolutionNote.replace(/,/g, '，') : '无';
      
      csvContent += `"${item.id}","${item.timestamp}","${item.streamName}","${cat}","${item.confidence}%","${item.description}","${statusLabel}","${resolver}[${note}]"\n`;
    });

    // Create a temporary hidden link element to download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Kindergarten_AI_Safety_Incidents_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 flex flex-col h-full" id="alert-history-panel">
      
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-2">
        <div>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block font-mono">
            SECURE INTELLIGENT EVENT LOG & AUDIT
          </span>
          <h2 className="text-xl font-bold text-slate-800 flex items-center">
            <Video className="w-5 h-5 text-rose-500 mr-2" /> 智能化日志与前后十秒溯源中心
          </h2>
        </div>
        <div className="flex items-center space-x-1.5 self-end sm:self-auto">
          <button
            onClick={handleExportCSV}
            className="bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-semibold py-1.5 px-3 rounded-lg flex items-center transition"
            id="export-safety-log-btn"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 mr-1.5 text-emerald-600" />
            导出结构化 Excel 数据
          </button>
          <button
            onClick={onClearIncidents}
            className="bg-slate-50 border border-slate-200 text-slate-600 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-100 p-1.5 rounded-lg transition text-xs"
            title="清空挂载事件（演示清零）"
            id="clear-incidents-btn"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <p className="text-xs text-slate-500 leading-relaxed mb-6">
        系统实行 24 小时环状双向缓存。当 AI 捕捉到跌倒、入侵越界等高危事件的瞬间，会自动抽取<strong>事件触发前后 10 毫秒/十秒</strong>的高清骨架轨迹视频并结构化存档。
      </p>

      {incidents.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center p-12 text-center border-2 border-dashed border-slate-100 rounded-3xl bg-slate-50/50">
          <ShieldCheck className="w-12 h-12 text-slate-300 mb-2" />
          <p className="text-xs font-bold text-slate-400">当前防区守护状态绝对安全</p>
          <p className="text-[11px] text-slate-400 mt-1">您可以通过前两栏进行模拟危险发生，日志将在这里自动记录其“秒级回放”。</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 flex-1">
          
          {/* Table index listing of logs */}
          <div className="lg:col-span-3 flex flex-col space-y-3 max-h-[460px] overflow-y-auto pr-1">
            <h4 className="text-xs font-bold text-slate-600 uppercase tracking-wider px-1">安全警告日志</h4>
            
            <div className="space-y-2">
              {incidents.map((item) => {
                const isSelected = selectedIncidentId === item.id;
                const badges = getCategoryTheme(item.category);
                return (
                  <div
                    key={item.id}
                    onClick={() => {
                      setSelectedIncidentId(item.id);
                      setIsPlayingClip(true);
                      setAuditNote('');
                    }}
                    className={`p-3.5 rounded-2xl border text-xs cursor-pointer transition flex justify-between items-start ${
                      isSelected
                        ? 'bg-slate-900 border-slate-800 text-white shadow-md'
                        : item.status === 'resolved'
                        ? 'bg-emerald-50/30 border-emerald-100 hover:border-emerald-300 text-slate-700'
                        : 'bg-white border-slate-100 hover:border-slate-300 text-slate-700 animate-alert-glow'
                    }`}
                    id={`incident-card-${item.id}`}
                  >
                    <div className="flex-1 min-w-0 pr-2">
                      <div className="flex items-center space-x-2 mb-1.5">
                        <span className={`px-2 py-0.2 rounded font-bold text-[9px] ${badges.bg}`}>
                          {badges.text}
                        </span>
                        <span className={`text-[9px] font-mono ${isSelected ? 'text-slate-400' : 'text-slate-500'}`}>
                          {item.timestamp}
                        </span>
                      </div>
                      
                      <h4 className={`font-bold text-[11.5px] truncate mb-1 ${isSelected ? 'text-white' : 'text-slate-800'}`}>
                        {item.streamName}
                      </h4>
                      
                      <p className={`text-[10.5px] leading-relaxed line-clamp-2 ${isSelected ? 'text-slate-300' : 'text-slate-500'}`}>
                        {item.description}
                      </p>

                      {item.status === 'resolved' && (
                        <div className="mt-2 text-[9px] text-emerald-600 bg-emerald-500/10 px-2 py-0.5 rounded-lg inline-block">
                          核销老师: {item.resolverName} | 处理结果: {item.resolutionNote}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col items-end justify-between self-stretch shrink-0">
                      <span className={`text-[10px] font-mono font-bold px-1 rounded ${
                        item.confidence > 90 ? 'text-red-500 bg-red-500/10' : 'text-orange-500 bg-orange-500/10'
                      }`}>
                        CI: {item.confidence}%
                      </span>
                      {isSelected ? (
                        <span className="text-[10px] font-mono text-emerald-400 animate-pulse mt-3 flex items-center">
                          <Activity className="w-3.5 h-3.5 mr-0.5" /> 追溯播放中
                        </span>
                      ) : (
                        <span className="text-slate-400 hover:text-indigo-600 h-6 w-6 rounded-full bg-slate-50 hover:bg-indigo-50 flex items-center justify-center mt-3">
                          <Play className="w-3 h-3 fill-current text-slate-400" />
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Layer: Selected incident 10s clip player + verification note */}
          <div className="lg:col-span-2 bg-slate-50 rounded-2xl border border-slate-100 p-4 flex flex-col justify-between">
            {selectedIncident ? (
              <div className="flex flex-col h-full justify-between space-y-4">
                
                {/* 10s Replay Screen */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-[10.5px]">
                    <span className="font-bold text-slate-700">10秒断点事件溯源画面</span>
                    <button
                      onClick={() => setIsPlayingClip(!isPlayingClip)}
                      className="text-indigo-600 bg-indigo-50 hover:bg-slate-100 py-0.5 px-2 rounded border border-indigo-100 font-mono font-bold"
                      id="replay-video-toggle-btn"
                    >
                      {isPlayingClip ? '⏸️ 暂停重放' : '▶️ 重新回放'}
                    </button>
                  </div>

                  <div className="relative aspect-[16/10] bg-slate-950 rounded-xl overflow-hidden border border-slate-800">
                    <canvas
                      ref={clipCanvasRef}
                      width={320}
                      height={200}
                      className="w-full h-full object-cover rounded-xl"
                    />
                  </div>
                </div>

                {/* Audit Resolving controls */}
                <div className="bg-white border border-slate-150 rounded-xl p-3 text-xs space-y-3">
                  <div className="flex justify-between">
                    <span className="font-bold text-slate-700">应急处置消警审核 (M-01)</span>
                    <span className="text-[10px] text-indigo-600 font-mono">闭环率要求: 100%</span>
                  </div>

                  {selectedIncident.status === 'pending' ? (
                    <div className="space-y-2">
                      <textarea
                        rows={2}
                        placeholder="在此输入跟进处理报告（例如：王老师已抱起女童并送往校医室，确认为安全划伤，已发照片于孩子妈妈。）"
                        value={auditNote}
                        onChange={(e) => setAuditNote(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 p-2 text-slate-700 text-xs rounded-xl placeholder-slate-400 focus:outline-none focus:border-indigo-400"
                        id="audit-note-input"
                      />
                      <div className="flex space-x-2">
                        <button
                          onClick={() => {
                            onResolveIncident(selectedIncident.id, auditNote || '班级值班老师王雪丽确认已协调完毕消警。');
                            setAuditNote('');
                          }}
                          className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-1.5 px-2 rounded-xl text-[11px] flex items-center justify-center transition"
                          id="audit-resolve-btn"
                        >
                          <Check className="w-3.5 h-3.5 mr-1" />
                          消警闭环 (已妥善处理)
                        </button>
                        <button
                          onClick={() => {
                            onResolveIncident(selectedIncident.id, '经审核定级为镜头误判越线/测试警报豁免。');
                            setAuditNote('');
                          }}
                          className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold py-1.5 px-2 rounded-xl text-[11px] transition"
                          id="audit-dismiss-btn"
                        >
                          标记误报
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-emerald-50 border border-emerald-100 rounded-lg p-2.5 text-[11px] text-emerald-800 leading-snug">
                      <div className="font-bold flex items-center mb-1">
                        <ShieldCheck className="w-4 h-4 text-emerald-600 mr-1" />
                        安全闭环核算成功
                      </div>
                      处置消警原由：{selectedIncident.resolutionNote}
                    </div>
                  )}
                </div>

                {/* Meta specs */}
                <div className="text-[10px] text-slate-400 flex items-center justify-between border-t border-slate-200/60 pt-2 bg-slate-50/50">
                  <span className="font-mono">事件存档哈希: CV_{selectedIncident.id.toUpperCase()}</span>
                  <span>大小: 14.5MB H.265</span>
                </div>

              </div>
            ) : (
              <div className="py-24 text-center text-slate-400 text-xs">
                在左侧日志中点击选择任意异常事件线，即可在此重现该事件<strong>前后 10 秒骨干轨迹</strong>并填写处理报告。
              </div>
            )}
          </div>

        </div>
      )}

    </div>
  );
}
