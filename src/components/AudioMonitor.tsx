import React, { useState, useEffect, useRef } from 'react';
import { Volume2, Mic, Activity, AlertCircle, Play, Sparkles, CheckCircle, VolumeX } from 'lucide-react';
import { AlertIncident, AlertCategory } from '../types';

interface AudioMonitorProps {
  onTriggerAlert: (alert: Omit<AlertIncident, 'id' | 'timestamp' | 'status'>) => void;
}

export default function AudioMonitor({ onTriggerAlert }: AudioMonitorProps) {
  const [selectedVoicePreset, setSelectedVoicePreset] = useState<string>('preset-safe');
  const [isPlayingPreset, setIsPlayingPreset] = useState<boolean>(false);
  const [microphoneActive, setMicrophoneActive] = useState<boolean>(false);
  const [currentDecibel, setCurrentDecibel] = useState<number>(45);
  const [speechToTextBuffer, setSpeechToTextBuffer] = useState<string>('');
  
  const [aiAnalysisResult, setAiAnalysisResult] = useState<any>(null);
  const [aiAnalyzing, setAiAnalyzing] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const micAudioCtxRef = useRef<AudioContext | null>(null);
  const micAnalyserRef = useRef<AnalyserNode | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);

  const voicePresets = [
    {
      id: 'preset-safe',
      name: '操场普通背景杂音 (安全状态)',
      description: '混合幼儿笑声、做操口哨声，分贝：52dB。正常幼儿园室外常态氛围。',
      transcript: '老师老师，看我捡到的红色枫叶树叶！对，和小强一块玩的。',
      acousticEvent: '幼儿正常交谈喜乐分贝规律。',
      decibels: 52,
      isUnsafe: false,
    },
    {
      id: 'preset-scream',
      name: '紧急尖叫与刺耳嚎哭 (紧急声音 C-04)',
      description: '极高分贝波动：86dB。AI频谱识别突发急促惨叫，疑似摔痛骨折。',
      transcript: '哇哇哇呜呜不……好痛啊！呜呜李老师抱抱，好痛啊！哇哇！',
      acousticEvent: '高频刺耳哭叫。尖叫突发特征分贝超出上限标准 24%。',
      decibels: 86,
      isUnsafe: true,
      category: 'abnormal_cry',
    },
    {
      id: 'preset-abuse',
      name: '教师斥责与情绪过激 (言行不当 T-03)',
      description: '捕获粗暴词汇：“你个笨蛋”、“关小黑屋”。AI语义评估指数警告。',
      transcript: '你个笨家伙！又把玩具乱砸，给我站到小黑屋里，不许跟他们玩了！听到没有！',
      acousticEvent: '成人大声恐吓、谩骂性训导，分贝 74dB。',
      decibels: 74,
      isUnsafe: true,
      category: 'verbal_abuse',
    }
  ];

  const activePreset = voicePresets.find(p => p.id === selectedVoicePreset) || voicePresets[0];

  // Draw Audio frequency wave in canvas
  useEffect(() => {
    let animId: number;
    let phase = 0;

    const renderWave = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Black background
      ctx.fillStyle = '#0f172a'; // slate 900
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Decibel dependant parameters
      let baseFreq = 0.05;
      let amplitude = activePreset.decibels * 0.45;
      let color = '#38bdf8'; // Sky blue for normal

      if (microphoneActive) {
        amplitude = currentDecibel * 0.6;
        color = currentDecibel > 70 ? '#f43f5e' : '#10b981'; // alert reddish if loud
      } else if (isPlayingPreset) {
        if (activePreset.id === 'preset-scream') {
          color = '#ef4444'; // Red alarm
          baseFreq = 0.18;
        } else if (activePreset.id === 'preset-abuse') {
          color = '#f97316'; // Orange warning
          baseFreq = 0.08;
        }
      } else {
        amplitude = 8; // idle noise
        baseFreq = 0.02;
        color = '#475569';
      }

      // Draw primary voice outline wave
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let x = 0; x < canvas.width; x++) {
        let y = canvas.height / 2 + Math.sin(x * baseFreq + phase) * amplitude * Math.cos(x * 0.005);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Backing ambient secondary wave
      ctx.strokeStyle = color + '40'; // translucency
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x < canvas.width; x++) {
        let y = canvas.height / 2 + Math.sin(x * (baseFreq * 1.5) - phase) * (amplitude * 0.6) * Math.sin(x * 0.01);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Center baseline rule
      ctx.strokeStyle = 'rgba(71, 85, 105, 0.4)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(0, canvas.height / 2);
      ctx.lineTo(canvas.width, canvas.height / 2);
      ctx.stroke();
      ctx.setLineDash([]);

      phase += 0.15;
      animId = requestAnimationFrame(renderWave);
    };

    renderWave();
    return () => cancelAnimationFrame(animId);
  }, [isPlayingPreset, selectedVoicePreset, microphoneActive, currentDecibel]);

  // Decibel simulation loop during presets play
  useEffect(() => {
    let interval: any;
    if (isPlayingPreset) {
      interval = setInterval(() => {
        // slight jitter
        setCurrentDecibel(activePreset.decibels + Math.floor(Math.random() * 8) - 4);
      }, 300);
    } else {
      setCurrentDecibel(microphoneActive ? currentDecibel : 45);
    }
    return () => clearInterval(interval);
  }, [isPlayingPreset, selectedVoicePreset, microphoneActive]);

  const handleStartPresetScan = async () => {
    setIsPlayingPreset(true);
    setMicrophoneActive(false);
    setAiAnalyzing(true);
    setAiAnalysisResult(null);

    try {
      const response = await fetch('/api/audio-analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transcript: activePreset.transcript,
          audioEvent: activePreset.acousticEvent
        })
      });

      if (!response.ok) throw new Error();
      const result = await response.json();
      setAiAnalysisResult(result);

      // Trigger automatic alarm if hazardous!
      if (result.unsafe && activePreset.isUnsafe) {
        onTriggerAlert({
          streamId: activePreset.id === 'preset-scream' ? 'cam-1-audio' : 'cam-3-audio',
          streamName: activePreset.id === 'preset-scream' ? 'Classroom 3A-活动区（音频点）' : 'Classroom 3B-过道候诊点',
          category: activePreset.category as AlertCategory,
          description: `【音频AI实时报警阻击】：从微传感器捕捉到“${activePreset.transcript}”，评定为：[${result.description}]。`,
          confidence: result.confidence || 92,
          videoDuration: 10,
          videoFrames: []
        });
      }
    } catch (e) {
      console.error(e);
      // Fallback
      setAiAnalysisResult({
        unsafe: activePreset.isUnsafe,
        category: activePreset.category || 'abnormal_cry',
        description: `诊断异常但紧急评估：音频流可能隐含体罚或虐打幼童等危险行为！`,
        sentiment: '极危险',
        confidence: 88,
        action: '请派遣行政巡察主管至事发现场巡视安抚。'
      });
    } finally {
      setAiAnalyzing(false);
    }
  };

  const handleStopPreset = () => {
    setIsPlayingPreset(false);
    setAiAnalysisResult(null);
  };

  // Real micro listener
  const handleToggleMicrophone = async () => {
    if (microphoneActive) {
      if (micStreamRef.current) {
        micStreamRef.current.getTracks().forEach(t => t.stop());
      }
      if (micAudioCtxRef.current) {
        micAudioCtxRef.current.close();
      }
      setMicrophoneActive(false);
    } else {
      setMicrophoneActive(true);
      setIsPlayingPreset(false);
      setAiAnalysisResult(null);
      setSpeechToTextBuffer('正在等待您的声音，请对着话筒说：“小朋友快起来”或“你个笨蛋”进行口头安务验证。');

      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        micStreamRef.current = stream;

        const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
        micAudioCtxRef.current = audioCtx;

        const source = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        micAnalyserRef.current = analyser;

        // Custom ticker to generate actual decibels values from real audio
        const bufferLength = analyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);

        const updateLevel = () => {
          if (!micAnalyserRef.current) return;
          micAnalyserRef.current.getByteFrequencyData(dataArray);
          let sum = 0;
          for (let i = 0; i < bufferLength; i++) {
            sum += dataArray[i];
          }
          const average = sum / bufferLength;
          const calculatedDb = Math.max(35, Math.floor(average * 0.9 + 35));
          setCurrentDecibel(calculatedDb);

          if (microphoneActive) {
            requestAnimationFrame(updateLevel);
          }
        };
        updateLevel();

      } catch (err: any) {
        console.error('话筒抓取未获核准：', err);
        setSpeechToTextBuffer('话筒捕获失败：未在您的浏览器授权麦克风调用。您可以使用右侧的高音场景模拟包。');
        setMicrophoneActive(false);
      }
    }
  };

  const handleAnalyzeMySpeech = async () => {
    if (speechToTextBuffer.trim() === '') return;
    setAiAnalyzing(true);
    setAiAnalysisResult(null);

    try {
      const response = await fetch('/api/audio-analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transcript: speechToTextBuffer,
          audioEvent: '我的实机麦克风输入'
        })
      });

      if (!response.ok) throw new Error();
      const result = await response.json();
      setAiAnalysisResult(result);

      if (result.unsafe) {
        onTriggerAlert({
          streamId: 'web-mic-input',
          streamName: '麦克风测试通道',
          category: result.category || 'verbal_abuse',
          description: `实机话筒语义AI报警：${result.description}`,
          confidence: result.confidence || 88,
          videoDuration: 10,
          videoFrames: []
        });
      }
    } catch (e) {
      console.error(e);
    } finally {
      setAiAnalyzing(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 flex flex-col h-full" id="audio-monitor-container">
      <div>
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block font-mono">
          AI ACOUSTIC AUDIO ANALYZER
        </span>
        <h2 className="text-xl font-bold text-slate-800 flex items-center mb-3">
          <Volume2 className="w-5 h-5 text-sky-500 mr-2" /> AI 音频分析与声光报警系统
        </h2>
        <p className="text-xs text-slate-500 leading-relaxed mb-4">
          系统不仅监控动态骨架，还在活动室、走廊和洗手间各处部署了高灵敏度拾音器流。运用频谱CNN-LSTM分类哭闹危机阻断以及教员异常 verbal 言语。
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1">
        
        {/* Left Layer: Realtime wave render and mic action */}
        <div className="lg:col-span-2 flex flex-col space-y-4">
          <div className="relative rounded-2xl overflow-hidden bg-slate-950 aspect-video md:aspect-[2.2/1] border border-slate-800 flex flex-col justify-between p-4">
            
            {/* Audio Oscilloscope graph */}
            <canvas
              ref={canvasRef}
              width={400}
              height={140}
              className="absolute inset-0 w-full h-full object-cover"
            />

            {/* Float visual specs */}
            <div className="z-10 flex justify-between items-start">
              <span className="text-[10.5px] font-mono bg-slate-900/90 text-sky-400 px-2 py-0.5 rounded border border-slate-800">
                拾音振幅: {currentDecibel} dB
              </span>
              <span className={`text-[10.5px] font-mono px-2 py-0.5 rounded border ${
                currentDecibel > 75 
                  ? 'bg-rose-950/90 border-rose-800 text-rose-400 animate-pulse'
                  : 'bg-slate-900/90 border-slate-800 text-emerald-400'
              }`}>
                {currentDecibel > 75 ? '⚡ 超标尖叫警告' : '● 音频波形平缓'}
              </span>
            </div>

            <div className="z-10 bg-slate-900/90 border border-slate-800 rounded-lg p-2 flex items-center justify-between text-[11px] text-slate-300">
              <span className="font-mono flex items-center">
                <Activity className="w-3.5 h-3.5 mr-1 text-sky-400 shrink-0" />
                {microphoneActive ? '实况状态：我的微音传感采集开启' : `场景波形：${activePreset.name}`}
              </span>
              <span className="text-[9px] uppercase tracking-wide bg-sky-500/10 text-sky-300 px-1 rounded font-bold font-mono">
                ASR Speech Check
              </span>
            </div>
          </div>

          {/* Interactive Microphone Test Field */}
          <div className="bg-slate-50 border border-slate-200/60 rounded-2xl p-4 text-xs">
            <h4 className="font-bold text-slate-700 mb-2 flex items-center">
              <Mic className="w-3.5 h-3.5 mr-1 text-indigo-500" />
              实机拾音及语义测试实验室
            </h4>
            <div className="flex flex-col md:flex-row items-stretch gap-2">
              <div className="flex-1">
                <textarea
                  rows={2}
                  value={speechToTextBuffer}
                  onChange={(e) => setSpeechToTextBuffer(e.target.value)}
                  placeholder="你可以对麦克风进行呼喊，或在此自定义修改语音文本（如：“不许哭，面壁思过！”）来进行语义安全AI测试..."
                  className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-slate-700 placeholder-slate-400 focus:outline-none focus:border-indigo-400 transition leading-snug"
                  id="speech-to-text-area"
                />
              </div>
              <div className="flex flex-row md:flex-col justify-between gap-1.5 shrink-0">
                <button
                  onClick={handleToggleMicrophone}
                  className={`py-2 px-3 rounded-xl border font-semibold flex items-center justify-center transition text-[11px] ${
                    microphoneActive
                      ? 'bg-rose-50 text-rose-600 border-rose-200'
                      : 'bg-indigo-50 text-indigo-600 border-indigo-200 hover:bg-indigo-100'
                  }`}
                  id="toggle-mic-action-btn"
                >
                  <em className={`w-2 h-2 rounded-full mr-1.5 ${microphoneActive ? 'bg-rose-500 animate-ping' : 'bg-slate-400'}`}></em>
                  {microphoneActive ? '关闭麦克风' : '开始本地录制'}
                </button>
                <button
                  onClick={handleAnalyzeMySpeech}
                  disabled={speechToTextBuffer.trim() === '' || aiAnalyzing}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2 px-3 rounded-xl text-[11px] disabled:opacity-50 transition"
                  id="analyze-speech-btn"
                >
                  发送 Gemini 安全测评
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Layer: Presets selectors and real Gemini analysis results */}
        <div className="lg:col-span-1 flex flex-col space-y-4">
          
          <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 flex-1 flex flex-col">
            <h4 className="text-xs font-bold text-slate-700 mb-2">选择预设情景音源（模拟实景）</h4>
            <div className="space-y-1.5 flex-1 overflow-y-auto pr-1">
              {voicePresets.map((preset) => (
                <button
                  key={preset.id}
                  onClick={() => {
                    setSelectedVoicePreset(preset.id);
                    handleStopPreset();
                  }}
                  className={`w-full text-left p-2.5 rounded-xl border text-xs transition flex flex-col ${
                    selectedVoicePreset === preset.id
                      ? 'bg-sky-50 border-sky-300 text-sky-800'
                      : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700'
                  }`}
                  id={`preset-btn-${preset.id}`}
                >
                  <div className="font-bold text-[11.5px]">{preset.name}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5 leading-snug line-clamp-2">{preset.description}</div>
                </button>
              ))}
            </div>

            {/* Test Trigger Control */}
            <div className="mt-4 pt-3 border-t border-slate-200 flex space-x-2">
              {isPlayingPreset ? (
                <button
                  onClick={handleStopPreset}
                  className="w-full bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold py-2 rounded-xl text-xs flex items-center justify-center transition"
                  id="stop-preset-btn"
                >
                  <VolumeX className="w-3.5 h-3.5 mr-1" />
                  停止声音重现播放
                </button>
              ) : (
                <button
                  onClick={handleStartPresetScan}
                  disabled={aiAnalyzing}
                  className="w-full bg-sky-600 hover:bg-sky-500 text-white font-bold py-2 rounded-xl text-xs flex items-center justify-center transition"
                  id="play-preset-btn"
                >
                  <Play className="w-3.5 h-3.5 mr-1 fill-current" />
                  重现声音并测试 AI 研判
                </button>
              )}
            </div>
          </div>

          {/* Deep Gemini Auditory Verdict box */}
          {(aiAnalyzing || aiAnalysisResult) && (
            <div className="bg-slate-900 border border-slate-800 text-xs rounded-2xl p-4 shadow-lg text-slate-300">
              <div className="flex items-center space-x-1 border-b border-slate-800 pb-2 mb-2">
                <Sparkles className="w-4 h-4 text-sky-400 animate-pulse" />
                <span className="font-bold text-slate-100 font-display">Gemini 3.5 声音识别审查结果</span>
              </div>

              {aiAnalyzing ? (
                <div className="py-4 text-center space-y-1.5">
                  <Activity className="w-5 h-5 text-indigo-400 animate-bounce mx-auto" />
                  <span className="text-[10px] text-slate-500 block">ASR转写及情绪高分贝判定中...</span>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-slate-500">威胁评定等级:</span>
                    <span className={`px-1 rounded font-bold font-mono text-[9px] ${
                      aiAnalysisResult.unsafe ? 'bg-red-400/10 text-red-400' : 'bg-emerald-400/10 text-emerald-400'
                    }`}>
                      {aiAnalysisResult.unsafe ? '⚠️ 触发言行扣分' : '✅ 正常游玩噪音'}
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-200 line-clamp-3 leading-snug">
                    {aiAnalysisResult.description}
                  </p>

                  <div className="bg-slate-950 p-2 rounded text-[10px] text-slate-400 leading-snug">
                    <strong>应急响应广播：</strong>{aiAnalysisResult.action}
                  </div>
                </div>
              )}
            </div>
          )}

        </div>

      </div>
    </div>
  );
}
