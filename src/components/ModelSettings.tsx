import React, { useState } from 'react';
import { 
  Cpu, Sliders, Shield, Sparkles, Check, Play, RefreshCw, 
  Settings, AlertTriangle, HelpCircle, HardDrive, Target, Info, Zap 
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ModelSettingsProps {
  onTriggerAlert?: (newAlert: any) => void;
}

export default function ModelSettings({ onTriggerAlert }: ModelSettingsProps) {
  // 1. YOLOv9 Settings State
  const [yoloConf, setYoloConf] = useState<number>(0.50);
  const [yoloIou, setYoloIou] = useState<number>(0.45);
  const [activeHardware, setActiveHardware] = useState<string>('edge-npu');
  const [detectionClasses, setDetectionClasses] = useState({
    child: true,
    teacher: true,
    dangerous_tools: true,
    liquid_spills: true,
    unauthorized_person: true,
  });

  // 2. Gemini Settings State
  const [geminiModel, setGeminiModel] = useState<string>('gemini-3.5-flash');
  const [temperature, setTemperature] = useState<number>(0.3);
  const [samplingRate, setSamplingRate] = useState<string>('event-driven');
  const [maxTokens, setMaxTokens] = useState<number>(1024);
  const [systemDirective, setSystemDirective] = useState<string>(
    '你是一名拥有二十年幼教守护经验的顶级AI合规官。核心任务是通过识别流中的姿态骨骼变化，分辨哪些属于幼儿顽皮跌倒但无伤大雅自主爬起，哪些属于脱扣骨折式致残级仰摔；检测室内并排老师是否在频繁刷手机、是否有空堂玩忽留白，维护人身防护屏障。'
  );

  // 3. Decision Pipeline Selection
  const [pipelineMode, setPipelineMode] = useState<string>('hybrid-cascade');

  // 4. Interactive Simulation Sandbox States
  const [selectedScenario, setSelectedScenario] = useState<string>('scenario-fall');
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [simulationStep, setSimulationStep] = useState<number>(0);
  const [simLogs, setSimLogs] = useState<string[]>([]);
  const [simOutput, setSimOutput] = useState<{
    yoloDetected: string[];
    geminiReasoning: string;
    actionResult: string;
    alertIssued: boolean;
  } | null>(null);

  const toggleClass = (key: keyof typeof detectionClasses) => {
    setDetectionClasses(prev => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  // Run the sandbox simulation logic
  const handleRunSimulation = () => {
    setIsSimulating(true);
    setSimulationStep(1);
    setSimLogs([]);
    setSimOutput(null);

    const logs: string[] = [];
    
    // Step 1: YOLO Trigger
    setTimeout(() => {
      logs.push(`[YOLOv9] 🧠 开始拉取物理流分析，激活硬件: ${activeHardware === 'edge-npu' ? '边缘算力 NPU-FP16 核心' : activeHardware === 'remote-gpu' ? '云端 NVIDIA TensorRT 加速器' : '多路摄像头联合解包网卡'}`);
      logs.push(`[YOLOv9] 🎯 执行目标物理边界筛选，最低置信度阈值: ${yoloConf}`);
      
      let detected: string[] = [];
      if (selectedScenario === 'scenario-fall') {
        detected = ['child (ID:06) - conf: 0.94', 'teacher (无局部绑定)'];
        logs.push(`[YOLOv9] 🚨 检测到高危动作特征: 'child' 模型关键关节骨骼弯曲角瞬间由165°压缩至35°，发生于地板附近！`);
      } else if (selectedScenario === 'scenario-stairs') {
        detected = ['child (ID:12) - conf: 0.88'];
        logs.push(`[YOLOv9] 🚨 检测到空间重合特征: 'child' Bounding Box 边缘高度与 '南侧黄色危险线' 虚拟框点集重合，置信度 ${yoloConf + 0.1}`);
      } else if (selectedScenario === 'scenario-scissors') {
        detected = ['child (ID:03) - conf: 0.91', 'hazardous_item (锋利教具) - conf: 0.76'];
        logs.push(`[YOLOv9] 🚨 检测到类别耦合特征: 'hazardous_item' 与 'child' 目标距离小于20厘米，触发一级关注阈值`);
      } else {
        detected = ['teacher (ID:15) - conf: 0.97', 'teacher (ID:16) - conf: 0.98'];
        logs.push(`[YOLOv9] ✅ 检测到常规状态: 两位主副老师共同在场，未偏离主定位，未探测到人脸脱扣，骨骼运动频率正常`);
      }

      setSimLogs([...logs]);
      setSimulationStep(2);
    }, 800);

    // Step 2: Gemini Cognitive Inspection
    setTimeout(() => {
      const logs2 = [...logs];
      logs2.push(`[System] 🔀 基于 [大小模型协同联动策略: ${pipelineMode === 'hybrid-cascade' ? '大小微链式过滤模型' : pipelineMode === 'gemini-only' ? '全幅帧分析模型' : '单YOLO模式'}] 触发高维度推理`);
      
      if (pipelineMode === 'yolo-only') {
        logs2.push(`[Decision] ⚠️ YOLO 独立决策开启：忽略 Gemini 深层语义检验，直接进入预警生成管线。`);
      } else {
        logs2.push(`[Gemini API] 📨 图像帧流剪切发送，搭载系统守则: "${systemDirective.slice(0, 36)}..."`);
        logs2.push(`[Gemini API] ⚡ 调用大模型 ${geminiModel} 引擎推断，温度设置 ${temperature}...`);
      }
      setSimLogs([...logs2]);
      setSimulationStep(3);
    }, 1600);

    // Step 3: Combined Summary Result Output
    setTimeout(() => {
      let finalResult = {
        yoloDetected: [] as string[],
        geminiReasoning: '',
        actionResult: '',
        alertIssued: false,
      };

      if (selectedScenario === 'scenario-fall') {
        finalResult = {
          yoloDetected: ['儿童 (ID:06)', '地板区域坐标点'],
          geminiReasoning: `根据多模态影像解析得出：画面左下角的儿童失去重心急速倒地，头骨与地板有疑似撞击，随后长达8秒未能自主翻身或抬头，而右侧老师正在低头整理纸张发生视线盲区。此情况深度契合安全守则中的“重摔不起与脱岗失防”判定标准。`,
          actionResult: `🚨 产生致命防务突破高危警告！立刻联派中班老师穿戴式智能手环爆震，启动现场声光警哨播放：“前方有小朋友绊摔，请老师即刻前往救护支援！”`,
          alertIssued: true,
        };
      } else if (selectedScenario === 'scenario-stairs') {
        finalResult = {
          yoloDetected: ['儿童 (ID:12)', '危险红线交叉线'],
          geminiReasoning: `该名儿童脱离了集体队列，目前正单独尝试攀爬上层台阶的安全防护护栏，周围10米内无任何教工视察跟随。属于重度“探头越界危险越级”侵入隐患，存在高度翻落几率。`,
          actionResult: `🚨 生成危险动作限制警报。向手环同步发送越线振动，同时触发阶梯下扬声器本地广播：“小朋友，前面是危险楼梯哦，请赶紧回到教室里去。”`,
          alertIssued: true,
        };
      } else if (selectedScenario === 'scenario-scissors') {
        finalResult = {
          yoloDetected: ['儿童 (ID:03)', '尖锐物件 (管制剪刀)'],
          geminiReasoning: `大模型图像理解判定该儿童已经拿取了原本应存放在高空收纳柜上的非安全银色金属锋利尖头教具剪刀，并伴有高速奔跑与戳刺同伴动作（温度参数 = ${temperature} 研判结论）。虽然孩子无主观恶意，但动作极其失控。`,
          actionResult: `🚨 告警：不安全锋利教具近身操控警报。推送主控大屏幕，闪烁深红色风险，触发警讯提醒当值教师前往收回危险教具。`,
          alertIssued: true,
        };
      } else {
        finalResult = {
          yoloDetected: ['老师 (ID:15)', '老师 (ID:16)', '全体儿童'],
          geminiReasoning: `画面呈现健康的幼教教学互动状态。两位教师相得益彰地在阅读角辅助孩子进行绘本引导，视线轮换周期极速饱满，无任何手机逗留及背向空置死角。此为完美模范场景。`,
          actionResult: `✅ 状态绿灯：指标完全合规。不触发任何系统警报，保留常规合规检测历史日志并增加当周师德安全信用分 0.1 分。`,
          alertIssued: false,
        };
      }

      setSimOutput(finalResult);
      setIsSimulating(false);
      setSimulationStep(0);

      // Trigger actual system warning in the app log database if alertIssued is set!
      if (finalResult.alertIssued && onTriggerAlert) {
        onTriggerAlert({
          streamId: 'sim-dev-stream',
          streamName: selectedScenario === 'scenario-fall' ? 'Classroom 3A-模拟坠落' : selectedScenario === 'scenario-stairs' ? '南跑梯-模拟越界' : 'Classroom 3B-教具沙盒',
          category: selectedScenario === 'scenario-fall' ? 'fall' : selectedScenario === 'scenario-stairs' ? 'intrusion' : 'danger_item',
          description: `【沙盒规则模拟触发警告】YOLO与大模型联合判定：${finalResult.geminiReasoning}`,
          confidence: Math.round((yoloConf + 0.4) * 100 > 98 ? 98 : (yoloConf + 0.45) * 100),
          videoDuration: 10,
          videoFrames: []
        });
      }
    }, 2400);
  };

  const handleSaveAllConfig = () => {
    alert(
      `【大小模型协同中枢】：模型参数修改已完全保存！\n\n` +
      `● YOLOv9 最低置信度: ${yoloConf}\n` +
      `● YOLOv9 NMS边缘重叠阈值: ${yoloIou}\n` +
      `● 多模态模型: ${geminiModel} (温度 ${temperature})\n` +
      `● 决策决策管线规则: ${pipelineMode === 'hybrid-cascade' ? '大小微链式协同审计架构' : '全量帧Gemini模型极化审计'}\n\n` +
      `已重新连接边缘网关，即日起对流式视频中所有特征框架自适应重载！`
    );
  };

  return (
    <div className="bg-slate-950 border border-slate-800 rounded-3xl p-6 shadow-xl " id="model-settings-container">
      
      {/* Tab Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 bg-indigo-500/10 text-indigo-400 rounded-xl border border-indigo-500/20">
              <Sliders className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-md md:text-lg font-bold text-white tracking-tight flex items-center gap-1.5">
                AI模型智调与大小模型联动决策系统
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                可高度定制 YOLO 物理高频定位网络 与 高级 LMM 语义防务系统的协同联动参数、置信度阈值及零代码自然语言守则
              </p>
            </div>
          </div>
        </div>
        <button
          onClick={handleSaveAllConfig}
          className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition duration-200 cursor-pointer flex items-center gap-1.5 shadow-lg shadow-indigo-500/10"
        >
          <Zap className="w-4 h-4" />
          保存当前并同步到边缘节点
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-6">
        
        {/* Left column: Parameters control panel (7 units in width) */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Section 1: YOLOv9 Bounding-Box Detection Engine settings */}
          <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-5" id="yolo-settings-block">
            <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2 mb-4">
              <span className="w-1.5 h-3 bg-emerald-500 rounded-sm"></span>
              YOLOv9-Edge 轻量级目标与姿态网络参数
            </h3>

            <div className="space-y-4">
              {/* Conf track */}
              <div>
                <div className="flex justify-between items-center text-xs mb-1">
                  <span className="text-slate-400 font-medium">目标置信度阈值 (Confidence Score Threshold)</span>
                  <span className="font-mono text-emerald-400 font-semibold">{yoloConf.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min="0.10"
                  max="0.95"
                  step="0.05"
                  value={yoloConf}
                  onChange={(e) => setYoloConf(parseFloat(e.target.value))}
                  className="w-full accent-emerald-500 cursor-pointer h-1 bg-slate-800 rounded-lg appearance-none"
                />
                <p className="text-[10px] text-slate-500 mt-1">
                  阈值越低识别更敏感（捕获轻微绊倒，但可能生成虚警），越高则要求只有高度确信时才向下端激活大模型。
                </p>
              </div>

              {/* IOU track */}
              <div>
                <div className="flex justify-between items-center text-xs mb-1">
                  <span className="text-slate-400 font-medium">非极大值抑制重叠抑制 (IOU NMS Threshold)</span>
                  <span className="font-mono text-emerald-400 font-semibold">{yoloIou.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min="0.20"
                  max="0.85"
                  step="0.05"
                  value={yoloIou}
                  onChange={(e) => setYoloIou(parseFloat(e.target.value))}
                  className="w-full accent-emerald-500 cursor-pointer h-1 bg-slate-800 rounded-lg appearance-none"
                />
                <p className="text-[10px] text-slate-500 mt-1">
                  控制相邻两个重合外接矩形框是否被判定为同一实体。较低的数值可有效过滤重影干扰，强化特定幼儿实体卡口追踪。
                </p>
              </div>

              {/* Hardware Accelerator selection */}
              <div>
                <label className="text-xs font-medium text-slate-400 block mb-2">算力编译后端架构</label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveHardware('edge-npu')}
                    className={`py-2 px-3 rounded-lg border text-xs text-left transition flex flex-col justify-between ${
                      activeHardware === 'edge-npu'
                        ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400'
                        : 'border-slate-800 bg-slate-900/50 hover:bg-slate-800 text-slate-300'
                    }`}
                  >
                    <span className="font-bold flex items-center gap-1">
                      <HardDrive className="w-3.5 h-3.5" />
                      RK3588 NPU
                    </span>
                    <span className="text-[9px] text-slate-500 mt-1">边缘推理低消耗 (INT8)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveHardware('remote-gpu')}
                    className={`py-2 px-3 rounded-lg border text-xs text-left transition flex flex-col justify-between ${
                      activeHardware === 'remote-gpu'
                        ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400'
                        : 'border-slate-800 bg-slate-900/50 hover:bg-slate-800 text-slate-300'
                    }`}
                  >
                    <span className="font-bold flex items-center gap-1">
                      <Cpu className="w-3.5 h-3.5" />
                      NVIDIA Jetson
                    </span>
                    <span className="text-[9px] text-slate-500 mt-1">云网协同自适应 (FP16)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveHardware('dual-ipc')}
                    className={`py-2 px-3 rounded-lg border text-xs text-left transition flex flex-col justify-between ${
                      activeHardware === 'dual-ipc'
                        ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400'
                        : 'border-slate-800 bg-slate-900/50 hover:bg-slate-800 text-slate-300'
                    }`}
                  >
                    <span className="font-bold flex items-center gap-1">
                      <Target className="w-3.5 h-3.5" />
                      IPC Unit
                    </span>
                    <span className="text-[9px] text-slate-500 mt-1">工控机多路解码 (FP32)</span>
                  </button>
                </div>
              </div>

              {/* Class target selectors */}
              <div>
                <label className="text-xs font-semibold text-slate-400 block mb-2">流追踪目标类别选择</label>
                <div className="flex flex-wrap gap-2">
                  {[
                    { key: 'child', label: '幼儿身体/面部' },
                    { key: 'teacher', label: '教辅人员肢态' },
                    { key: 'dangerous_tools', label: '外来锐物/教具' },
                    { key: 'liquid_spills', label: '地面液态残留 (溢水)' },
                    { key: 'unauthorized_person', label: '非授权涉黑外来人士' },
                  ].map((item) => {
                    const typedKey = item.key as keyof typeof detectionClasses;
                    const isChecked = detectionClasses[typedKey];
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => toggleClass(typedKey)}
                        className={`flex items-center gap-1 px-3 py-1.5 rounded-full border text-xs transition ${
                          isChecked
                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400 font-semibold'
                            : 'bg-slate-900/80 border-slate-800 text-slate-500'
                        }`}
                      >
                        {isChecked && <Check className="w-3 h-3" />}
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

            </div>
          </div>

          {/* Section 2: Gemini Cognitive Engine Custom Tuning */}
          <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-5" id="gemini-settings-block">
            <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2 mb-4">
              <span className="w-1.5 h-3 bg-indigo-500 rounded-sm"></span>
              Gemini Pro / Flash 大模型逻辑认知偏好定义
            </h3>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                {/* Model pick */}
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-400">大模型推理引擎</label>
                  <select
                    value={geminiModel}
                    onChange={(e) => setGeminiModel(e.target.value)}
                    className="w-full text-xs bg-slate-900 border border-slate-800 rounded-lg p-2.5 focus:border-indigo-500 outline-none text-slate-200"
                  >
                    <option value="gemini-3.5-flash">Gemini 3.5 Flash [毫秒低时延首选]</option>
                    <option value="gemini-3.5-pro">Gemini 3.5 Pro [极致逻辑深度推脑]</option>
                    <option value="gemini-1.5-flash">Gemini 1.5 Flash [低功耗版本]</option>
                  </select>
                </div>

                {/* Event Sampling Frequency */}
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-400">大模型流视频帧审核周期</label>
                  <select
                    value={samplingRate}
                    onChange={(e) => setSamplingRate(e.target.value)}
                    className="w-full text-xs bg-slate-900 border border-slate-800 rounded-lg p-2.5 focus:border-indigo-500 outline-none text-slate-200"
                  >
                    <option value="event-driven">YOLO触发引导式 [高能省流，极力推荐]</option>
                    <option value="1s">每1秒抽取分析 [宽带密集, 绝对无死角]</option>
                    <option value="3s">每3秒抽取分析 [均衡运算性能]</option>
                    <option value="5s">每5秒抽取分析 [高容忍度安全模式]</option>
                  </select>
                </div>
              </div>

              {/* Temperature */}
              <div>
                <div className="flex justify-between items-center text-xs mb-1">
                  <span className="text-slate-400 font-medium">生成多样性与严苛度 (Temperature)</span>
                  <span className="font-mono text-indigo-400 font-semibold">{temperature.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min="0.1"
                  max="1.0"
                  step="0.1"
                  value={temperature}
                  onChange={(e) => setTemperature(parseFloat(e.target.value))}
                  className="w-full accent-indigo-500 cursor-pointer h-1 bg-slate-800 rounded-lg appearance-none"
                />
                <p className="text-[10px] text-slate-500 mt-1">
                  数值越低结果越精炼、客观、遵循规范指南；数值越高推理更有同情心与创造性，但在关键事件上容易发散。
                </p>
              </div>

              {/* System Directive Instructions */}
              <div className="space-y-1">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-medium text-slate-400">大模型全局行为对白守则定义 (System Instruction)</label>
                  <span className="text-[9px] text-slate-500 uppercase">Master Controller</span>
                </div>
                <textarea
                  rows={3}
                  value={systemDirective}
                  onChange={(e) => setSystemDirective(e.target.value)}
                  className="w-full text-xs bg-slate-900 border border-slate-800 rounded-lg p-3 text-slate-300 focus:border-indigo-500 outline-none resize-none leading-relaxed"
                  placeholder="请输入全局自然语言行为规定..."
                />
                <p className="text-[10px] text-slate-500 leading-normal">
                  该文本将作为 System Instruction 写入大模型长上下文开头。通过修改这些自然语言，无需写任何代码就能给幼儿园一键挂载全新的合规法则。
                </p>
              </div>
            </div>
          </div>

          {/* Section 3: Dual-Model Cooperation Style Option */}
          <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-5" id="cooperation-settings-block">
            <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2 mb-3">
              <span className="w-1.5 h-3 bg-teal-500 rounded-sm"></span>
              协同决策计算管线模式 (Dual-Engine Coupling Model)
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {[
                {
                  id: 'hybrid-cascade',
                  title: '大小微链式协同审计',
                  desc: 'YOLO作为前哨锁帧, 抓取可疑度帧推送至 Gemini 执行专家裁决。省流85%，误报率极低。',
                  color: 'border-indigo-500 text-indigo-400 bg-indigo-500/10',
                },
                {
                  id: 'gemini-only',
                  title: '极化全帧多模态',
                  desc: '忽略YOLO前置，全路流直接灌注大语言视觉网络。理解极其深邃，但极其消耗网络带宽与Token。',
                  color: 'border-violet-500 text-violet-400 bg-violet-500/10',
                },
                {
                  id: 'yolo-only',
                  title: '传统单一物理检测',
                  desc: '仅使用YOLO物理逻辑(红线越界、重心坐标), 彻底跳过大模型。无网络时亦可流畅离线运作。',
                  color: 'border-emerald-500 text-emerald-400 bg-emerald-500/10',
                },
              ].map((pipe) => {
                const isSelected = pipelineMode === pipe.id;
                return (
                  <button
                    key={pipe.id}
                    type="button"
                    onClick={() => setPipelineMode(pipe.id)}
                    className={`p-3 text-left rounded-xl border text-xs flex flex-col justify-between transition ${
                      isSelected ? pipe.color : 'border-slate-800 bg-slate-900/30 hover:bg-slate-900/60 text-slate-400'
                    }`}
                  >
                    <div>
                      <span className="font-extrabold block text-slate-200 mb-1.5">{pipe.title}</span>
                      <span className="text-[10px] text-slate-400 leading-normal block">{pipe.desc}</span>
                    </div>
                    {isSelected && (
                      <span className="mt-3 text-[10px] font-bold uppercase flex items-center gap-1">
                        <span className="w-1.5 h-1.5 bg-current rounded-full animate-pulse"></span>
                        已作为主流水线路由
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

        </div>

        {/* Right column: Sandbox test & real-time simulation output panel (5 units in width) */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Section 4: AI Sandbox Testing Dashboard */}
          <div className="bg-slate-900 border border-indigo-900/30 rounded-2xl p-5 flex flex-col justify-between h-full" id="real-time-sandbox-block">
            
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-4">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-indigo-400 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-400 animate-spin" />
                  大模型决策沙盒演变诊断 (AI Sandbox Tester)
                </h4>
                <span className="px-2 py-0.5 rounded-full bg-slate-950 text-indigo-400 font-mono text-[9px] border border-indigo-500/10">
                  SANDBOX // READY
                </span>
              </div>

              <p className="text-[11px] text-slate-400 leading-relaxed mb-4">
                选择一个测试案例，让沙盒依据你此时设定的 [YOLO参数] 和 [Gemini 行为守则] 模拟运行，检查逻辑输出。
              </p>

              {/* Presets selectors */}
              <div className="space-y-2 mb-5">
                {[
                  { id: 'scenario-fall', label: '模拟【跌倒不醒】: 儿童爬滑滑梯摔倒且未能起身', badge: '跌倒骨骼险情' },
                  { id: 'scenario-stairs', label: '模拟【阶梯越界】: 儿童越过南台阶安全栏门上楼', badge: '入网围栏入侵' },
                  { id: 'scenario-scissors', label: '模拟【锋利近身】: 幼儿把玩未回收的金属美工剪刀', badge: '危险尖锐限制' },
                  { id: 'scenario-normal', label: '模拟【合规授课】: 老师高质互动, 无任何违规行为', badge: '完全合规模范' },
                ].map((scen) => {
                  const isActive = selectedScenario === scen.id;
                  return (
                    <button
                      key={scen.id}
                      type="button"
                      onClick={() => {
                        if (isSimulating) return;
                        setSelectedScenario(scen.id);
                        setSimOutput(null);
                        setSimLogs([]);
                      }}
                      disabled={isSimulating}
                      className={`w-full p-3 rounded-xl border text-left text-xs transition flex items-center justify-between ${
                        isActive
                          ? 'border-indigo-500 bg-indigo-500/10 text-slate-100 font-bold'
                          : 'border-slate-800 bg-slate-950/60 hover:bg-slate-900/60 text-slate-400'
                      }`}
                    >
                      <span className="truncate">{scen.label}</span>
                      <span className={`px-2 py-0.5 text-[9px] rounded-md shrink-0 font-medium ${
                        isActive ? 'bg-indigo-600 text-white' : 'bg-slate-900 text-slate-500'
                      }`}>
                        {scen.badge}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Sandbox Logs Terminal */}
              <div className="bg-slate-950 rounded-xl border border-slate-800 p-3 h-52 overflow-y-auto font-mono text-[10px] space-y-1.5 text-slate-300">
                <div className="text-slate-500 italic">// 决策中心控制台流水线日志记录:</div>
                
                {simLogs.map((log, index) => (
                  <div key={index} className="animate-fadeIn">{log}</div>
                ))}

                {isSimulating && (
                  <div className="flex items-center gap-2 text-indigo-400 italic pt-1 animate-pulse">
                    <RefreshCw className="w-3 h-3 animate-spin" />
                    算盘推演运行中, 大模型深层研判中 ({simulationStep}/3)...
                  </div>
                )}

                {!isSimulating && simLogs.length === 0 && (
                  <div className="text-slate-600 text-center py-12 italic">
                    暂未发起沙盒诊断。请在上方选定演练案例，点击下方按钮激活。
                  </div>
                )}
              </div>

              {/* Diagnostic Evaluation Card */}
              {simOutput && (
                <div className="mt-4 bg-slate-950 border border-emerald-950 rounded-xl p-3 space-y-2 animate-fadeIn">
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span className="text-indigo-400">大模型推理研判书 (Cognition Output)</span>
                    <span className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase ${
                      simOutput.alertIssued ? 'bg-rose-500/20 text-rose-400' : 'bg-green-500/20 text-green-400'
                    }`}>
                      {simOutput.alertIssued ? '🔥 突防警报' : '🟢 完全无险'}
                    </span>
                  </div>

                  <div className="text-[11px] text-slate-300 leading-relaxed font-sans bg-slate-900/80 p-2.5 rounded border border-slate-800">
                    <span className="font-semibold text-slate-400 block mb-1">【智能语义裁断】:</span>
                    {simOutput.geminiReasoning}
                  </div>

                  <div className="text-[11px] leading-relaxed font-sans text-indigo-300 bg-indigo-950/40 p-2.5 rounded border border-indigo-950">
                    <span className="font-bold text-indigo-200 block mb-1">【防化联动命令】:</span>
                    {simOutput.actionResult}
                  </div>
                </div>
              )}
            </div>

            {/* Simulated Action trigger button */}
            <div className="pt-4 mt-4 border-t border-slate-800">
              <button
                type="button"
                onClick={handleRunSimulation}
                disabled={isSimulating}
                className="w-full bg-slate-100 hover:bg-white text-slate-950 font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-2 transition disabled:opacity-50"
              >
                <Play className="w-4 h-4 fill-current" />
                {isSimulating ? '沙盒智脑分析推理中...' : '开始模拟大模型研判 (AI Sandbox Inference)'}
              </button>
            </div>

          </div>
        </div>

      </div>

      {/* Info Notice footer */}
      <div className="mt-6 p-4 bg-slate-900 border border-slate-800 rounded-2xl flex gap-2 text-xs text-slate-500">
        <Info className="w-4.5 h-4.5 text-indigo-400 shrink-0 mt-0.5" />
        <div>
          <span className="font-bold text-slate-400">无训练自适应认知科学说明：</span>
          该系统内置了双模型层控防备管线。小模型负责每秒30帧物理外接矩形框(Bboxes)追踪，高精度的<b>无数据集微调特征大模型</b>随时接收带有具体“自然语言规定”的 System Instruct，根据实时图像信息得出主客观多维度审判，具备真正通识社会常识（理解孩子为什么哭、理解老师是在拖拽还是扶起孩子），大幅度降低虚假冗余报警率。
        </div>
      </div>

    </div>
  );
}
