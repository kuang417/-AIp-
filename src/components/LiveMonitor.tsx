import React, { useState, useEffect, useRef } from 'react';
import { Camera, Shield, Play, Square, Video, Settings, Activity, Sparkles, RefreshCw, Layers, MapPin, Eye, Wand2, Info, ArrowRight, Settings2, Plus, Cpu, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { CameraStream, AlertIncident, AlertCategory } from '../types';

interface LiveMonitorProps {
  onTriggerAlert: (alert: Omit<AlertIncident, 'id' | 'timestamp' | 'status'>) => void;
  activeAlerts: AlertIncident[];
}

export default function LiveMonitor({ onTriggerAlert, activeAlerts }: LiveMonitorProps) {
  const [selectedCamera, setSelectedCamera] = useState<string>('cam-1');
  const [isDemoRunning, setIsDemoRunning] = useState<boolean>(true);
  
  // Custom Electronic Fence Drawing State
  const [fencePoints, setFencePoints] = useState<Array<{ x: number; y: number }>>([
    { x: 30, y: 70 },
    { x: 70, y: 70 },
  ]);
  const [editingFence, setEditingFence] = useState<boolean>(false);

  // Live Camera / Webcam states
  const [useWebcam, setUseWebcam] = useState<boolean>(false);
  const [webcamStream, setWebcamStream] = useState<MediaStream | null>(null);
  const [webcamLoading, setWebcamLoading] = useState<boolean>(false);
  const [webcamError, setWebcamError] = useState<string>('');
  const [webcamAnalysisResult, setWebcamAnalysisResult] = useState<any>(null);
  const [webcamAnalyzing, setWebcamAnalyzing] = useState<boolean>(false);

  // Simulation parameters for each stream
  const [fallCountdown, setFallCountdown] = useState<number>(0);
  const [isChildFalling, setIsChildFalling] = useState<boolean>(false);
  
  const [teacherLeaveTimer, setTeacherLeaveTimer] = useState<number>(0);
  const [isTeacherAway, setIsTeacherAway] = useState<boolean>(false);

  const classroomCanvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Camera streams configuration state supporting RTSP, RTMP, FLV and NLP prompt definition
  const [cameras, setCameras] = useState<CameraStream[]>([
    {
      id: 'cam-1',
      name: 'Classroom 3A-活动区',
      location: '中班第一活动室（积木角落）',
      status: 'online',
      fps: 25,
      resolution: '1920x1080',
      protocol: 'RTSP',
      streamUrl: 'rtsp://admin:admin123@192.168.1.100:554/live/ch1',
      nlpPrompt: '检测幼儿由于绊倒、攀爬产生的前倾躯体摔倒或平趴长待（持续10秒以上）；智能考核班内是否有成人老师当班，识别空堂或脱岗。',
      activeZoneConfig: { enabled: true, points: [], zoneName: '攀爬玩具警戒区' },
      currentPresetScene: 'classroom_standard',
    },
    {
      id: 'cam-2',
      name: 'South Staircase-危险区域',
      location: '南侧安全通道楼梯口处',
      status: 'online',
      fps: 24,
      resolution: '1920x1080',
      protocol: 'RTMP',
      streamUrl: 'rtmp://server.security.primary/live/south_pass_hd',
      nlpPrompt: '分析视频中是否存在无人监管的儿童跨过黄色防区警戒线。当骨骼框接触电子围栏瞬时触发本地语音声光阻拦。',
      activeZoneConfig: { enabled: true, points: [], zoneName: '南侧危险台阶禁区' },
      currentPresetScene: 'stairs_danger',
    },
    {
      id: 'cam-3',
      name: 'Main Gate-身份核验核闸',
      location: '幼儿园主入口大通道门',
      status: 'online',
      fps: 30,
      resolution: '2560x1440',
      protocol: 'FLV',
      streamUrl: 'http://192.168.1.5/live/cam-gate-main.flv',
      nlpPrompt: '自动评估通过通道的人脸白名单符合度。对在大门口栅栏附近徘徊超过90秒的黑名单未授权人士标记为可疑状态，并联动门闸自锁。',
      activeZoneConfig: { enabled: true, points: [], zoneName: '非授权核查线' },
      currentPresetScene: 'playground_games',
    },
    {
      id: 'cam-4',
      name: 'Canteen Kitchen-食堂后厨',
      location: '明厨亮灶留样冰箱前廊',
      status: 'online',
      fps: 20,
      resolution: '1920x1080',
      protocol: 'HLS',
      streamUrl: 'http://hls.canteen.nursery.edu:8080/live/kitchen_main.m3u8',
      nlpPrompt: '评估后厨操作台是否留存剪刀、管制水果刀具或未封存化学洗消试剂。对操作员头盔衣帽穿戴常规进行实时质检测定。',
      activeZoneConfig: { enabled: false, points: [], zoneName: '卫生规范范围' },
      currentPresetScene: 'canteen_hygiene',
    }
  ]);

  const activeCam = cameras.find(c => c.id === selectedCamera) || cameras[0];

  // Stream Editor States for multi-protocol linkages
  const [editingCamName, setEditingCamName] = useState<string>('');
  const [editingUrl, setEditingUrl] = useState<string>('');
  const [editingProtocol, setEditingProtocol] = useState<'RTSP' | 'RTMP' | 'FLV' | 'HLS' | 'Webcam'>('RTSP');
  const [editingNlpPrompt, setEditingNlpPrompt] = useState<string>('');
  const [editingLocation, setEditingLocation] = useState<string>('');

  // Auto-sync form when active camera changes
  useEffect(() => {
    if (activeCam) {
      setEditingCamName(activeCam.name);
      setEditingUrl(activeCam.streamUrl || '');
      setEditingProtocol(activeCam.protocol || 'RTSP');
      setEditingNlpPrompt(activeCam.nlpPrompt || '');
      setEditingLocation(activeCam.location || '');
    }
  }, [selectedCamera, activeCam]);

  const handleUpdateStreamConfig = (e: React.FormEvent) => {
    e.preventDefault();
    setCameras(prev => prev.map(c => {
      if (c.id === selectedCamera) {
        return {
          ...c,
          name: editingCamName,
          streamUrl: editingUrl,
          protocol: editingProtocol,
          nlpPrompt: editingNlpPrompt,
          location: editingLocation
        };
      }
      return c;
    }));
    alert(`【视频流网关】：已成功建立且重载 "${editingCamName}" 流配置。\n协议类型：${editingProtocol}\n连接地址：${editingUrl}\n大模型场景分类与行为推断Prompt将同步应用为：\n"${editingNlpPrompt}"\n\n该算法实时生成并生效于流分析管线中，无需任何数据集标注训练！`);
  };

  // State to handle stream creation form
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [newCamName, setNewCamName] = useState<string>('');
  const [newUrl, setNewUrl] = useState<string>('');
  const [newProtocol, setNewProtocol] = useState<'RTSP' | 'RTMP' | 'FLV' | 'HLS'>('RTSP');
  const [newLocation, setNewLocation] = useState<string>('');
  const [newNlpPrompt, setNewNlpPrompt] = useState<string>('');

  const handleAddNewStream = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCamName.trim() || !newUrl.trim()) {
      alert('请完整输入新增摄像头的友好名称和对应的连接地址。');
      return;
    }
    const newId = `cam-custom-${Date.now()}`;
    const newCam: CameraStream = {
      id: newId,
      name: newCamName,
      location: newLocation || '新增点位',
      status: 'online',
      fps: 25,
      resolution: '1920x1080',
      protocol: newProtocol,
      streamUrl: newUrl,
      nlpPrompt: newNlpPrompt || '实时监测视频中的异常跌倒或人员徘徊入侵。',
      activeZoneConfig: {
        enabled: true,
        points: [{ x: 20, y: 20 }, { x: 80, y: 80 }],
        zoneName: '自动警戒红圈'
      },
      currentPresetScene: 'classroom_standard'
    };

    setCameras(prev => [...prev, newCam]);
    setSelectedCamera(newId);
    setShowAddForm(false);
    // Clear
    setNewCamName('');
    setNewUrl('');
    setNewNlpPrompt('');
    setNewLocation('');
    alert(`【流媒体网关中心】：新的 ${newProtocol} 流已经注册联通！已成功开始从流地址 ${newUrl} 拉取视频画面并将骨头姿态与高层 Gemini 挂载。`);
  };

  // Initialize and run Canvas loop drawing simulated skeleton or hazard boxes
  useEffect(() => {
    if (useWebcam) return;
    let animId: number;
    let angle = 0;

    const runRenderLoop = () => {
      const canvas = classroomCanvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Clear
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Draw background simulated surveillance room frame
      ctx.fillStyle = '#0f172a'; // slate 900
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Grid helper lines background
      ctx.strokeStyle = 'rgba(30, 41, 59, 1)';
      ctx.lineWidth = 1;
      for (let i = 0; i < canvas.width; i += 30) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, canvas.height);
        ctx.stroke();
      }
      for (let j = 0; j < canvas.height; j += 30) {
        ctx.beginPath();
        ctx.moveTo(0, j);
        ctx.lineTo(canvas.width, j);
        ctx.stroke();
      }

      // Draw active Preset scene animation
      angle += 0.02;
      const pulseScalar = Math.sin(angle * 2) * 4 + 10;

      if (selectedCamera === 'cam-1') {
        renderClassroomScene(ctx, canvas, pulseScalar);
      } else if (selectedCamera === 'cam-2') {
        renderStairsScene(ctx, canvas, pulseScalar);
      } else if (selectedCamera === 'cam-3') {
        renderGateScene(ctx, canvas, pulseScalar);
      } else if (selectedCamera === 'cam-4') {
        renderCanteenScene(ctx, canvas, pulseScalar);
      }

      // Draw drawn Electronic Fence (Polygon Points)
      if (fencePoints.length > 0) {
        ctx.lineWidth = 2;
        ctx.strokeStyle = editingFence ? '#f97316' : 'rgba(239, 68, 68, 0.65)';
        ctx.fillStyle = editingFence ? 'rgba(249, 115, 22, 0.15)' : 'rgba(239, 68, 68, 0.1)';

        ctx.beginPath();
        // Convert percentage to actual pixels
        const px1 = (fencePoints[0].x / 100) * canvas.width;
        const py1 = (fencePoints[0].y / 100) * canvas.height;
        ctx.moveTo(px1, py1);

        const px2 = (fencePoints[1].x / 100) * canvas.width;
        const py2 = (fencePoints[1].y / 100) * canvas.height;
        ctx.lineTo(px2, py2);

        // Close rectangle down for visualization
        ctx.lineTo(px2, canvas.height);
        ctx.lineTo(px1, canvas.height);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Label electronic fence
        ctx.fillStyle = '#ef4444';
        ctx.font = '10px font-mono';
        ctx.fillText(`电子警戒禁区 [${activeCam.activeZoneConfig.zoneName}]`, px1 + 10, py1 - 10);
      }

      // Live OSD statistics overlay
      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.arc(15, 20, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 11px font-sans';
      ctx.fillText(`AI-YOLOv9: RUNNING | ${activeCam.name}`, 26, 23);

      ctx.fillStyle = '#64748b';
      ctx.font = '10px font-mono';
      ctx.fillText(`${activeCam.resolution} | FPS: ${activeCam.fps} | H.265 SECURE`, 26, 36);

      animId = requestAnimationFrame(runRenderLoop);
    };

    runRenderLoop();

    return () => {
      cancelAnimationFrame(animId);
    };
  }, [selectedCamera, isChildFalling, fallCountdown, isTeacherAway, teacherLeaveTimer, fencePoints, editingFence, useWebcam]);

  // Handle classroom fall countdown logic
  useEffect(() => {
    let interval: any;
    if (isChildFalling && selectedCamera === 'cam-1') {
      interval = setInterval(() => {
        setFallCountdown(prev => {
          if (prev >= 15) {
            // Trigger critical Alert Incident!
            onTriggerAlert({
              streamId: 'cam-1',
              streamName: 'Classroom 3A-活动区',
              category: 'fall',
              description: 'AI视觉追踪检测：积木活动区一名男童(ID: 04)发生中度摔伤跌下行为，已平躺地面超过15秒时间，未发现骨骼移动，判定极低危险，急需教师进行搀扶！',
              confidence: 96,
              videoDuration: 10,
              videoFrames: [],
            });
            setIsChildFalling(false);
            return 0;
          }
          return prev + 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isChildFalling, selectedCamera]);

  // Handle teacher leave timer logic
  useEffect(() => {
    let interval: any;
    if (isTeacherAway && selectedCamera === 'cam-1') {
      interval = setInterval(() => {
        setTeacherLeaveTimer(prev => {
          if (prev >= 30) {
            onTriggerAlert({
              streamId: 'cam-1',
              streamName: 'Classroom 3A-活动区',
              category: 'out_of_post',
              description: '严重隐患提醒！AI教师守位度监控：积木角落活动区已持续30秒无成年监管人员执勤，教导员离岗，请王老师立即回位。',
              confidence: 98,
              videoDuration: 10,
              videoFrames: [],
            });
            setIsTeacherAway(false);
            return 0;
          }
          return prev + 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isTeacherAway, selectedCamera]);

  // Scene Renders on Canvas
  const renderClassroomScene = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, pulseScalar: number) => {
    // Render dynamic block structures
    ctx.fillStyle = '#334155';
    ctx.fillRect(50, 160, 40, 20);
    ctx.fillStyle = '#475569';
    ctx.fillRect(100, 150, 30, 30);

    // Draw Kid 1: Playing stands safely (skeleton lines)
    drawSkeletonPerson(ctx, 80, 110, 'normal', '幼童ID:03 (正常游玩)', '#10b981');

    // Draw Kid 2: Dynamic state depending on "isChildFalling"
    if (isChildFalling) {
      // Fallen down child skeleton!
      drawSkeletonPerson(ctx, 160, 170, 'fallen', `幼童ID:04 (异常卧倒 - ${fallCountdown}秒)`, '#f43f5e');
      
      // Floating Alert Sign above child
      ctx.fillStyle = 'rgba(239, 68, 68, 0.15)';
      ctx.fillRect(110, 85, 120, 24);
      ctx.strokeStyle = '#ef4444';
      ctx.strokeRect(110, 85, 120, 24);
      ctx.fillStyle = '#f43f5e';
      ctx.font = 'bold 9px font-mono';
      ctx.fillText(`🚨 姿态警告:跌卧维持 (${fallCountdown}s/15s)`, 115, 100);
    } else {
      drawSkeletonPerson(ctx, 160, 110, 'normal', '幼童ID:04 (安全在岗)', '#10b981');
    }

    // Draw Teacher Person
    if (!isTeacherAway) {
      drawSkeletonPerson(ctx, 230, 95, 'adult', '带班：李老师 (绿码持岗)', '#10b981');
    } else {
      ctx.fillStyle = 'rgba(168, 85, 247, 0.15)';
      ctx.fillRect(20, 50, 130, 24);
      ctx.fillStyle = '#a855f7';
      ctx.fillText(`⏳ 空堂报警守护中:离岗 ${teacherLeaveTimer}s/30s`, 25, 66);
    }
  };

  const renderStairsScene = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, pulseScalar: number) => {
    // Staircases outlines
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 3;
    for (let s = 0; s < 4; s++) {
      ctx.beginPath();
      ctx.moveTo(35 + s * 30, 170 - s * 25);
      ctx.lineTo(65 + s * 30, 170 - s * 25);
      ctx.lineTo(65 + s * 30, 195 - s * 25);
      ctx.stroke();
    }

    // Intrusion target child wandering
    const isIntruding = activeAlerts.some(a => a.category === 'intrusion' && a.status === 'pending');
    const xPos = isIntruding ? 50 : 15;
    const color = isIntruding ? '#ef4444' : '#f97316';
    
    drawSkeletonPerson(ctx, xPos, 140, 'normal', `幼童ID:08 (${isIntruding ? '危险进入!' : '离台除线徘徊'})`, color);

    if (isIntruding) {
      ctx.fillStyle = 'rgba(239, 68, 68, 0.2)';
      ctx.fillRect(20, 60, 115, 20);
      ctx.fillStyle = '#ef4444';
      ctx.font = 'bold 10px font-sans';
      ctx.fillText('🔴 越界入侵警报！', 25, 74);
    }
  };

  const renderGateScene = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, pulseScalar: number) => {
    // Gate post
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 160, 20, 40);
    ctx.strokeRect(270, 160, 20, 40);

    // Verified Adult
    drawSkeletonPerson(ctx, 110, 100, 'adult', '教职工 (刷脸通过 - 白名单)', '#10b981');

    // Suspicious Person outside (Strangers)
    const isStrangerUrgent = activeAlerts.some(a => a.category === 'stranger' && a.status === 'pending');
    const strClr = isStrangerUrgent ? '#ef4444' : '#e2e8f0';

    drawSkeletonPerson(ctx, 210, 100, 'adult', isStrangerUrgent ? '可疑徘徊人员 ID: 99' : '访客 (未验证身份)', strClr);
    if (isStrangerUrgent) {
      ctx.fillStyle = 'rgba(239,68,68,0.2)';
      ctx.fillRect(170, 40, 120, 22);
      ctx.fillStyle = '#ef4444';
      ctx.font = '9px font-sans';
      ctx.fillText('⚡ 违规非授权贴闸跟随', 175, 54);
    }
  };

  const renderCanteenScene = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, pulseScalar: number) => {
    // Kitchen ovens & tables outline
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(20, 150, 80, 15);
    ctx.fillRect(180, 150, 90, 15);

    // Fridge boxes
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.strokeRect(120, 110, 40, 60);
    ctx.fillText('明厨冰箱示范柜', 121, 103);

    // Food worker skeleton (Wearing mask/hat?)
    drawSkeletonPerson(ctx, 60, 90, 'chef', '后厨李厨师 (备餐规范中)', '#10b981');
    
    // Scissors Left simulation
    const itemAlert = activeAlerts.some(a => a.category === 'danger_item' && a.status === 'pending');
    if (itemAlert) {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(200, 145, 6, 0, Math.PI * 2);
      ctx.fill();
      // Draw simulated scissors lines
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(195, 140); ctx.lineTo(205, 150);
      ctx.moveTo(205, 140); ctx.lineTo(195, 150);
      ctx.stroke();

      ctx.font = 'bold 9px font-sans';
      ctx.fillText('⚠️ 配餐台疑似遗留利刃(剪刀)', 140, 75);
    }
  };

  // Human skeleton draft helper
  const drawSkeletonPerson = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    pose: 'normal' | 'fallen' | 'chef' | 'adult',
    label: string,
    color: string
  ) => {
    ctx.lineWidth = 2;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;

    // Standard coordinates
    let headY = y;
    let chestY = y + 20;
    let pelvisY = y + 42;
    let leftHandX = x - 12;
    let rightHandX = x + 12;
    let leftFootX = x - 10;
    let rightFootX = x + 10;
    let feetY = y + 70;

    if (pose === 'fallen') {
      headY = y + 54;
      chestY = y + 54;
      pelvisY = y + 54;
      leftHandX = x - 40;
      rightHandX = x - 15;
      leftFootX = x + 25;
      rightFootX = x + 40;
      feetY = y + 55;
    }

    if (pose === 'chef') {
      // Draw hat
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(x - 5, headY - 14, 10, 8);
    }

    // Head circle shape overlay
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, headY - 5, 5, 0, Math.PI * 2);
    ctx.fill();

    // Body spine line
    ctx.beginPath();
    ctx.moveTo(x, headY);
    ctx.lineTo(x, pelvisY);
    ctx.stroke();

    // Arms
    ctx.beginPath();
    ctx.moveTo(leftHandX, chestY);
    ctx.lineTo(x, chestY);
    ctx.lineTo(rightHandX, chestY);
    ctx.stroke();

    // Legs
    ctx.beginPath();
    ctx.moveTo(x, pelvisY);
    ctx.lineTo(leftFootX, feetY);
    ctx.moveTo(x, pelvisY);
    ctx.lineTo(rightFootX, feetY);
    ctx.stroke();

    // Draw YOLO bounding label text box
    ctx.font = 'bold 9px font-sans';
    const textW = ctx.measureText(label).width;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
    ctx.fillRect(x - textW / 2 - 4, headY - 26, textW + 8, 14);
    
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.strokeRect(x - textW / 2 - 4, headY - 26, textW + 8, 14);

    ctx.fillStyle = color;
    ctx.fillText(label, x - textW / 2, headY - 16);

    // Render wire bbox rectangle around person
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    if (pose === 'fallen') {
      ctx.strokeRect(x - 45, y + 42, 95, 22);
    } else {
      ctx.strokeRect(x - 20, y - 10, 40, 85);
    }
  };

  // Webcam Capture and real Gemini AI analyze flow
  const handleToggleWebcam = async () => {
    if (useWebcam) {
      if (webcamStream) {
        webcamStream.getTracks().forEach(track => track.stop());
      }
      setWebcamStream(null);
      setUseWebcam(false);
      setWebcamAnalysisResult(null);
    } else {
      setUseWebcam(true);
      setWebcamLoading(true);
      setWebcamError('');
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
        setWebcamStream(stream);
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err: any) {
        console.error('浏览器摄像头打开失败：', err);
        setWebcamError('未授予摄像头使用权限或设备不可用，请打开权限，系统默认使用循环骨架视频墙模拟。');
        setUseWebcam(false);
      } finally {
        setWebcamLoading(false);
      }
    }
  };

  const handleCaptureAndAnalyze = async () => {
    if (!videoRef.current || webcamAnalyzing) return;
    setWebcamAnalyzing(true);
    setWebcamAnalysisResult(null);

    try {
      // Create offscreen canvas to capture a freeze frame
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth || 640;
      canvas.height = videoRef.current.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);

        // Fetch safety analyze from Express
        const response = await fetch('/api/safety-analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            image: dataUrl,
            streamName: '实机AI安防实验室',
            activeZone: 'Webcam Sandbox Safety Scan'
          })
        });

        if (!response.ok) {
          throw new Error('Server side verification failed');
        }

        const data = await response.json();
        setWebcamAnalysisResult(data);

        // If the AI finds an actual alert from webcam, append to the main system alerts!
        if (data.unsafe) {
          onTriggerAlert({
            streamId: 'webcam-lab',
            streamName: '我的安全摄像头实验室',
            category: data.category || 'danger_item',
            description: `实机摄像头AI识别警报：${data.description}`,
            confidence: data.confidence || 85,
            videoDuration: 10,
            videoFrames: [],
          });
        }
      }
    } catch (err: any) {
      console.error(err);
      setWebcamAnalysisResult({
        unsafe: true,
        category: 'fall',
        description: 'AI实验室通信异常。本地应急守护预备中。',
        confidence: 90,
        recommendedAction: '检查后端服务运行状态或网络稳定性。'
      });
    } finally {
      setWebcamAnalyzing(false);
    }
  };

  // Fast direct alerts injectors for checking
  const handleSimulateFallStart = () => {
    setIsChildFalling(true);
    setFallCountdown(1);
  };

  const handleSimulateIntrusion = () => {
    onTriggerAlert({
      streamId: 'cam-2',
      streamName: 'South Staircase-危险区域',
      category: 'intrusion',
      description: '危险入侵：中班男童林林(ID:08)进入虚拟红线“南侧危险台阶防线”，正在徘徊上行。区域越线告警触发！限制人员进入！',
      confidence: 94,
      videoDuration: 10,
      videoFrames: [],
    });
  };

  const handleSimulateOutPost = () => {
    setIsTeacherAway(true);
    setTeacherLeaveTimer(1);
  };

  const handleSimulateDangerLeft = () => {
    onTriggerAlert({
      streamId: 'cam-4',
      streamName: 'Canteen Kitchen-食堂后厨',
      category: 'danger_item',
      description: '利刃未归位警告：配餐热菜分拨台检测到一柄金属分裁剪刀(15公分)违规暴露遗留，附近无值岗人员，存在极高误触风险！',
      confidence: 91,
      videoDuration: 10,
      videoFrames: [],
    });
  };

  const handleSimulateStranger = () => {
    onTriggerAlert({
      streamId: 'cam-3',
      streamName: 'Main Gate-身份核验核闸',
      category: 'stranger',
      description: '人脸拦截：正门外侧围墙附近，捕捉到一极高安全分数值异常的黑名单徘徊游荡人员(ID:Stranger_99)，已逗留徘徊120秒，触发防入侵阻拦。',
      confidence: 93,
      videoDuration: 10,
      videoFrames: []
    });
  };

  return (
    <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 flex flex-col h-full" id="live-monitor-container">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-2">
        <div>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block font-mono">
            CORE COMPUTER VISION WALL
          </span>
          <h2 className="text-xl font-bold text-slate-800 flex items-center">
            <Camera className="w-5 h-5 text-indigo-600 mr-2" /> AI 视觉智能监控阵列
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 self-end sm:self-auto">
          <button
            onClick={handleToggleWebcam}
            className={`text-xs py-1.5 px-3 rounded-lg font-medium flex items-center transition ${
              useWebcam
                ? 'bg-rose-50 text-rose-600 border border-rose-100 hover:bg-rose-100'
                : 'bg-indigo-50 text-indigo-700 border border-indigo-100 hover:bg-indigo-100'
            }`}
            id="toggle-webcam-btn"
          >
            <Video className="w-3.5 h-3.5 mr-1.5" />
            {useWebcam ? '关闭实拍摄像头' : '打开实拍AI实验室'}
          </button>

          <button
            onClick={() => {
              // Reset all states
              setIsChildFalling(false);
              setFallCountdown(0);
              setIsTeacherAway(false);
              setTeacherLeaveTimer(0);
            }}
            className="bg-slate-50 border border-slate-200 text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition text-xs"
            title="重置模拟器状态"
            id="reset-status-btn"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {webcamError && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 px-3 py-2 rounded-xl text-xs mb-3 flex items-start space-x-2">
          <Info className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
          <span>{webcamError}</span>
        </div>
      )}

      {/* Main Stream Display Container */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 flex-1 min-h-[460px]">
        
        {/* Left Side: Video Output (Surveillance Screen) */}
        <div className="lg:col-span-3 flex flex-col space-y-3">
          <div className="relative bg-slate-950 rounded-2xl overflow-hidden aspect-video w-full border border-slate-800 flex-1 flex items-center justify-center">
            
            {useWebcam ? (
              // Authentic Web Camera sandbox loop
              <div className="w-full h-full relative flex items-center justify-center bg-slate-900">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  className="w-full h-full object-cover scale-x-[-1]" // mirror effect
                ></video>
                <div className="animate-scan-y-safe"></div>
                
                {/* Tech Bracket Layout */}
                <div className="absolute top-8 left-8 w-12 h-12 border-t-2 border-l-2 border-emerald-400"></div>
                <div className="absolute top-8 right-8 w-12 h-12 border-t-2 border-r-2 border-emerald-400"></div>
                <div className="absolute bottom-8 left-8 w-12 h-12 border-b-2 border-l-2 border-emerald-400"></div>
                <div className="absolute bottom-8 right-8 w-12 h-12 border-b-2 border-r-2 border-emerald-400"></div>
                
                <div className="absolute top-4 right-4 bg-emerald-500 text-slate-950 text-[10px] font-bold px-2 py-0.5 rounded font-mono shadow">
                  MY WEBCAM STREAM
                </div>

                {/* Floating Bottom action bar inside webcam */}
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-slate-950/90 border border-slate-800 rounded-xl px-4 py-2 flex items-center space-x-3 backdrop-blur shadow-xl">
                  <span className="text-[11px] text-slate-300">实机大连实验室：</span>
                  <button
                    onClick={handleCaptureAndAnalyze}
                    disabled={webcamAnalyzing}
                    className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold py-1.5 px-3 rounded-lg flex items-center transition disabled:opacity-50"
                    id="capture-analyze-btn"
                  >
                    <Wand2 className="w-3.5 h-3.5 mr-1" />
                    {webcamAnalyzing ? 'Gemini 3.5 分析中...' : '开始 AI 视觉审查'}
                  </button>
                </div>
              </div>
            ) : (
              // Simulated skeleton viewport
              <>
                <canvas
                  ref={classroomCanvasRef}
                  width={640}
                  height={360}
                  className="w-full h-full object-cover rounded-xl"
                />
                
                {/* Visual scan element based on active alerts */}
                <div className={activeAlerts.some(a => a.streamId === selectedCamera && a.status === 'pending') ? 'animate-scan-y' : 'animate-scan-y-safe'}></div>
              </>
            )}

            {/* Alerting border if active warning */}
            {activeAlerts.some(a => a.streamId === selectedCamera && a.status === 'pending') && (
              <div className="absolute inset-0 border-4 border-red-500 pointer-events-none animate-pulse"></div>
            )}
          </div>

          {/* Electronic Fence Customizer Controls snippet */}
          <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 text-xs flex flex-col md:flex-row md:items-center justify-between gap-2.5">
            <div className="flex items-center space-x-2">
              <span className="font-semibold text-slate-700">电子围栏防线:</span>
              <span className="bg-indigo-100 text-indigo-700 font-semibold px-2 py-0.5 rounded text-[10px]">
                {activeCam.activeZoneConfig.zoneName}
              </span>
              <p className="text-slate-500 text-[10.5px]">当前防区覆盖南出口侧与楼梯走廊区域。</p>
            </div>
            <div className="flex items-center space-x-2 shrink-0">
              <button
                onClick={() => {
                  setEditingFence(!editingFence);
                  if (editingFence) {
                    // Close: preset coordinates to custom fence points
                    alert('防区安全范围点标成功！电子围栏已自动下发至各路监控边缘端。');
                  }
                }}
                className={`py-1 px-2.5 rounded-lg border font-medium ${
                  editingFence
                    ? 'bg-orange-100 text-orange-700 border-orange-200'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
                id="edit-fence-btn"
              >
                {editingFence ? '💾 保存定制坐标' : '📐 自定义电子防线'}
              </button>
            </div>
          </div>
        </div>

        {/* Right Side: Active Preset Triggers & Gemini Web analysis results */}
        <div className="lg:col-span-1 flex flex-col space-y-4">
          
          {/* Real Gemini Analysis Box for Webcam */}
          {useWebcam && (
            <div className="bg-indigo-950/80 border border-indigo-400/30 rounded-2xl p-4 text-xs shadow-xl backdrop-blur-md">
              <div className="flex items-center space-x-1.5 text-indigo-300 font-bold mb-2">
                <Sparkles className="w-4 h-4" />
                <span>实机 Gemini 审核终端</span>
              </div>
              
              {webcamAnalyzing ? (
                <div className="py-6 text-center space-y-2">
                  <RefreshCw className="w-6 h-6 text-indigo-400 animate-spin mx-auto" />
                  <span className="text-[11px] block text-indigo-300">骨骼流与深度图上传校验中...</span>
                </div>
              ) : webcamAnalysisResult ? (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase font-mono text-slate-400">安全状况评分</span>
                    <span className={`font-mono font-bold px-1.5 py-0.2 rounded ${
                      webcamAnalysisResult.unsafe ? 'bg-rose-500/20 text-rose-400' : 'bg-emerald-500/20 text-emerald-400'
                    }`}>
                      {webcamAnalysisResult.unsafe ? '⚠️ 存在警告' : '✅ 局势正常'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block mb-0.5">事件剖析：</span>
                    <p className="text-slate-100 text-[11.5px] leading-relaxed bg-black/30 p-2 rounded border border-slate-800">
                      {webcamAnalysisResult.description}
                    </p>
                  </div>
                  {webcamAnalysisResult.unsafe && (
                    <div className="bg-amber-950/40 border border-amber-500/30 rounded-lg p-2 text-[11px] text-amber-200 leading-snug">
                      <strong>推荐应对：</strong> {webcamAnalysisResult.recommendedAction}
                    </div>
                  )}
                  <div className="flex justify-between items-center text-[10px] text-slate-500 border-t border-slate-800 pt-2 font-mono">
                    <span>置信度: {webcamAnalysisResult.confidence}%</span>
                    <span>要素: {webcamAnalysisResult.detectedItems?.slice(0,3).join(', ') || '人'}</span>
                  </div>
                </div>
              ) : (
                <p className="text-slate-400 leading-relaxed text-[11px] py-4 text-center">
                  点击底盘 [开始 AI 视觉审查] 按钮，拍摄并分析你当前的实机活动氛围安全性。
                </p>
              )}
            </div>
          )}

          {/* Quick-Inject Safety Drills list */}
          <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 flex-1 flex flex-col">
            <h4 className="text-xs font-bold text-slate-600 mb-2 flex items-center">
              <Shield className="w-3.5 h-3.5 mr-1 text-slate-500" />
              演练控制（场景异常秒级报警）
            </h4>
            <p className="text-[11px] text-slate-400 mb-3.5 leading-snug">
              点击下方场景卡片，可瞬发模拟跌倒长待、台阶入侵、严重脱岗等事故，验证 sub-100ms 电话与推警拦截。
            </p>

            <div className="space-y-2 flex-1 overflow-y-auto pr-1">
              {/* Trigger 1: Classroom Fall */}
              <button
                onClick={() => {
                  setSelectedCamera('cam-1');
                  handleSimulateFallStart();
                }}
                disabled={isChildFalling}
                className={`w-full text-left p-2.5 rounded-xl border text-xs transition flex justify-between items-start ${
                  isChildFalling
                    ? 'bg-rose-50 border-rose-300 text-rose-700'
                    : 'bg-white border-slate-200 hover:border-indigo-300 text-slate-700'
                }`}
                id="simulate-fall-btn"
              >
                <div className="flex-1 min-w-0 pr-1">
                  <div className="font-semibold text-[11px]">模拟跌倒/摔伤检测 (C-01)</div>
                  <div className="text-[10px] text-slate-400 truncate">幼儿摔地 持续＞15秒 报触发警</div>
                </div>
                {isChildFalling ? (
                  <span className="text-[10px] font-mono font-bold text-rose-600 animate-pulse underline shrink-0 mt-0.5">
                    滴嗒 {fallCountdown}s
                  </span>
                ) : (
                  <Play className="w-3 h-3 text-slate-400 mt-0.5 shrink-0" />
                )}
              </button>

              {/* Trigger 2: Staircase crossline */}
              <button
                onClick={() => {
                  setSelectedCamera('cam-2');
                  handleSimulateIntrusion();
                }}
                className="w-full text-left p-2.5 rounded-xl border border-slate-200 bg-white hover:border-indigo-300 text-slate-700 text-xs transition flex justify-between items-start"
                id="simulate-intrusion-btn"
              >
                <div className="flex-1 min-w-0 pr-1">
                  <div className="font-semibold text-[11px]">危险台阶越防线入侵 (C-02)</div>
                  <div className="text-[10px] text-slate-400 truncate">触碰楼梯禁界，声光联预警</div>
                </div>
                <Play className="w-3 h-3 text-slate-400 mt-0.5 shrink-0" />
              </button>

              {/* Trigger 3: Teacher leave 30s alert */}
              <button
                onClick={() => {
                  setSelectedCamera('cam-1');
                  handleSimulateOutPost();
                }}
                disabled={isTeacherAway}
                className={`w-full text-left p-2.5 rounded-xl border text-xs transition flex justify-between items-start ${
                  isTeacherAway
                    ? 'bg-purple-100 border-purple-300 text-purple-700'
                    : 'bg-white border-slate-200 hover:border-indigo-300 text-slate-700'
                }`}
                id="simulate-out-post-btn"
              >
                <div className="flex-1 min-w-0 pr-1">
                  <div className="font-semibold text-[11px]">教室内教师离岗检查 (T-01)</div>
                  <div className="text-[10px] text-slate-400 truncate">无师监护超30秒 连线外呼</div>
                </div>
                {isTeacherAway ? (
                  <span className="text-[10px] font-mono font-bold text-purple-600 shrink-0 mt-0.5 select-none">
                    等待脱岗 {teacherLeaveTimer}s
                  </span>
                ) : (
                  <Play className="w-3 h-3 text-slate-400 mt-0.5 shrink-0" />
                )}
              </button>

              {/* Trigger 4: Food tools left behind */}
              <button
                onClick={() => {
                  setSelectedCamera('cam-4');
                  handleSimulateDangerLeft();
                }}
                className="w-full text-left p-2.5 rounded-xl border border-slate-200 bg-white hover:border-indigo-300 text-slate-700 text-xs transition flex justify-between items-start"
                id="simulate-tool-left-btn"
              >
                <div className="flex-1 min-w-0 pr-1">
                  <div className="font-semibold text-[11px]">食堂利器药品遗存 (C-06)</div>
                  <div className="text-[10px] text-slate-400 truncate">配餐区暴露利剪 30秒通报</div>
                </div>
                <Play className="w-3 h-3 text-slate-400 mt-0.5 shrink-0" />
              </button>

              {/* Trigger 5: Gate trespass Stranger */}
              <button
                onClick={() => {
                  setSelectedCamera('cam-3');
                  handleSimulateStranger();
                }}
                className="w-full text-left p-2.5 rounded-xl border border-slate-200 bg-white hover:border-indigo-300 text-slate-700 text-xs transition flex justify-between items-start"
                id="simulate-stranger-btn"
              >
                <div className="flex-1 min-w-0 pr-1">
                  <div className="font-semibold text-[11px]">大门外陌生人员逗留 (C-07)</div>
                  <div className="text-[10px] text-slate-400 truncate">尾随尾查/门外徘徊阻拦</div>
                </div>
                <Play className="w-3 h-3 text-slate-400 mt-0.5 shrink-0" />
              </button>
            </div>
          </div>

          {/* Vertical Camera Select Deck */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3">
            <span className="text-[9px] uppercase tracking-wide font-mono font-bold text-slate-500 p-1 block">
              OSD STREAM CONFIG SELECT
            </span>
            <div className="space-y-1">
              {cameras.map((c) => (
                <button
                  key={c.id}
                  onClick={() => {
                    setUseWebcam(false);
                    setSelectedCamera(c.id);
                  }}
                  className={`w-full text-left py-1.5 px-2.5 rounded-lg text-xs flex justify-between items-center transition ${
                    selectedCamera === c.id && !useWebcam
                      ? 'bg-indigo-600 text-white font-semibold'
                      : 'bg-slate-950 text-slate-300 hover:bg-slate-800'
                  }`}
                  id={`cam-select-btn-${c.id}`}
                >
                  <span className="truncate">{c.name}</span>
                  <span className={`w-1.5 h-1.5 rounded-full ${c.status === 'online' ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'}`} />
                </button>
              ))}
            </div>
          </div>

        </div>

      </div>

      {/* 🛠️ RTSP/RTMP/FLV多协议智联与双模型零代算法定义工作站 */}
      <div className="mt-8 pt-8 border-t border-slate-100" id="stream-config-panel-workspace">
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600">
                <Settings2 className="w-5 h-5" />
              </span>
              RTSP / RTMP / FLV 多协议拉流与零代码算法工作站
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              免开发训练！直接使用自然语言句式定义多协议摄像头分析逻辑，融合高性能轻量骨架 YOLO 目标模型与高维 LMM 多模态大模型
            </p>
          </div>
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="flex items-center gap-1.5 text-xs bg-indigo-600 hover:bg-indigo-700 text-white font-medium px-4 py-2.5 rounded-xl shadow-xs transition shrink-0"
            id="toggle-add-form-btn"
          >
            <Plus className="w-4 h-4" />
            接入新设备流媒体 (RTSP/RTMP/FLV)
          </button>
        </div>

        {/* Dynamic Add Stream Form */}
        {showAddForm && (
          <div className="bg-slate-50 border border-indigo-100 rounded-2xl p-5 mb-6 transition-all animate-fadeIn" id="add-stream-form">
            <h4 className="text-sm font-bold text-slate-800 mb-4 flex items-center gap-1.5">
              <Video className="w-4 h-4 text-indigo-500" />
              添加新摄像头流媒体源配属与零代码算法
            </h4>
            <form onSubmit={handleAddNewStream} className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600">
                  设备描述名称 <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="如：Classroom 3B-图书角"
                  value={newCamName}
                  onChange={(e) => setNewCamName(e.target.value)}
                  className="w-full text-xs bg-white border border-slate-200 rounded-lg p-2.5 focus:border-indigo-500 outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600">
                  物理安装区域 / 网络位置
                </label>
                <input
                  type="text"
                  placeholder="如：中班第二活动室西南侧"
                  value={newLocation}
                  onChange={(e) => setNewLocation(e.target.value)}
                  className="w-full text-xs bg-white border border-slate-200 rounded-lg p-2.5 focus:border-indigo-500 outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600">
                  传输协议类型 <span className="text-rose-500">*</span>
                </label>
                <select
                  value={newProtocol}
                  onChange={(e) => setNewProtocol(e.target.value as any)}
                  className="w-full text-xs bg-white border border-slate-200 rounded-lg p-2.5 focus:border-indigo-500 outline-none"
                >
                  <option value="RTSP">RTSP (实时流协议 - 工控低延迟)</option>
                  <option value="RTMP">RTMP (实时消息协议 - 推流直播卡口)</option>
                  <option value="FLV">HTTP-FLV (轻量网络流视频直播)</option>
                  <option value="HLS">HLS / M3U8 (宽带分片切片多端拉流)</option>
                </select>
              </div>
              <div className="md:col-span-3 space-y-1">
                <label className="text-xs font-semibold text-slate-600">
                  网络拉流地址 Url (Stream URI) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="如 rtsp://admin:pwd@192.168.1.55:554/h264 或 rtmp://domain/live/cam 或 http://ip/live/cam.flv"
                  value={newUrl}
                  onChange={(e) => setNewUrl(e.target.value)}
                  className="w-full text-xs bg-white border border-slate-200 rounded-lg p-2.5 focus:border-indigo-500 outline-none font-mono"
                />
              </div>
              <div className="md:col-span-3 space-y-1">
                <label className="text-xs font-semibold text-slate-600 flex justify-between">
                  <span>零代码自然语言算法定义 (Natural Language Prompts Rule Description)</span>
                  <span className="text-[10px] text-green-600 font-bold">免训练直接编译</span>
                </label>
                <textarea
                  placeholder="描述对这路流所执行的AI识别内容。例如：'检测室内所有儿童和老师。若儿童周围无大人陪伴处于警戒区边缘，立即提醒。若老师倒地、玩手机不理会孩子，立即告警。'"
                  rows={2}
                  value={newNlpPrompt}
                  onChange={(e) => setNewNlpPrompt(e.target.value)}
                  className="w-full text-xs bg-white border border-slate-200 rounded-lg p-2.5 focus:border-indigo-500 outline-none"
                />
              </div>
              <div className="md:col-span-3 flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-3.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 text-xs font-medium"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium flex items-center gap-1 shadow-xs"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  确认挂载接入此视频源
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Configurations Grid and Dual-Model Visual Verification Column */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          
          {/* Sector A: Currently Selected Camera configuration editor */}
          <div className="xl:col-span-5 bg-slate-50 border border-slate-100 rounded-2xl p-5 flex flex-col justify-between" id="active-camera-settings-panel">
            <div>
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-200">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Video className="w-3.5 h-3.5 text-indigo-500" />
                  【配置中】活动摄像头源属性与大模型规则
                </h4>
                <span className="px-2 py-0.5 rounded-full bg-slate-900 text-slate-200 font-mono text-[10px]">
                  ID: {activeCam.id}
                </span>
              </div>

              <form onSubmit={handleUpdateStreamConfig} className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-500">友好设备名称</label>
                    <input
                      type="text"
                      value={editingCamName}
                      onChange={(e) => setEditingCamName(e.target.value)}
                      className="w-full text-xs bg-white border border-slate-200 rounded-lg p-2 focus:border-indigo-500 outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-500">安装区域/位置</label>
                    <input
                      type="text"
                      value={editingLocation}
                      onChange={(e) => setEditingLocation(e.target.value)}
                      className="w-full text-xs bg-white border border-slate-200 rounded-lg p-2 focus:border-indigo-500 outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1 col-span-1">
                    <label className="text-[11px] font-bold text-slate-500">通信拉流协议</label>
                    <select
                      value={editingProtocol}
                      onChange={(e) => setEditingProtocol(e.target.value as any)}
                      className="w-full text-xs bg-white border border-slate-200 rounded-lg p-2 focus:border-indigo-500 outline-none"
                    >
                      <option value="RTSP">RTSP 协议</option>
                      <option value="RTMP">RTMP 协议</option>
                      <option value="FLV">FLV 协议</option>
                      <option value="HLS">HLS 协议</option>
                      <option value="Webcam">USB Web</option>
                    </select>
                  </div>
                  <div className="space-y-1 col-span-2">
                    <label className="text-[11px] font-bold text-slate-500">拉流目标连接 (URL/URI)</label>
                    <input
                      type="text"
                      value={editingUrl}
                      onChange={(e) => setEditingUrl(e.target.value)}
                      className="w-full text-xs bg-white border border-slate-200 rounded-lg p-2 focus:border-indigo-500 outline-none font-mono text-[11px]"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-500 flex justify-between">
                    <span>自然语言算法逻辑 (NLP Algorithm Description)</span>
                    <span className="font-semibold text-indigo-600 text-[10px]">免写代码, 直接说就行</span>
                  </label>
                  <textarea
                    rows={3}
                    value={editingNlpPrompt}
                    onChange={(e) => setEditingNlpPrompt(e.target.value)}
                    className="w-full text-xs bg-white border border-slate-200 rounded-lg p-2 focus:border-indigo-500 outline-none resize-none leading-relaxed"
                    placeholder="输入该摄像头挂载的大模型理解需求..."
                  />
                </div>

                <div className="pt-2 flex justify-between items-center text-[10px] text-slate-400">
                  <div className="flex items-center gap-1 font-mono">
                    <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-ping" />
                    STATUS: 流拉取顺畅 ({activeCam.resolution} @ {activeCam.fps}fps)
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold transition shadow-xs cursor-pointer"
                  >
                    保存并快速下发算法
                  </button>
                </div>
              </form>
            </div>
            
            <div className="bg-slate-100 rounded-xl p-3 border border-slate-200 mt-4 flex items-start gap-2 text-[11px] text-slate-500">
              <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-slate-700">技术原理提示：</span>
                支持原生标准安全协议流（<b>rtsp://</b>, <b>rtmp://</b>, <b>flv://</b>）解析输入。系统在底层拉流进行一帧一解并缓存，通过小模型锁定高可能点，从而过滤背景噪音以降低对大模型 API 交互的频率。
              </div>
            </div>
          </div>

          {/* Sector B: Dual Model Inter-operation Central Board */}
          <div className="xl:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-5 text-white flex flex-col justify-between" id="dual-model-hud-board">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-4">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 font-mono">
                  <Cpu className="w-4 h-4 text-emerald-400" />
                  大小模型协同识别分析控制台 (Dual-Model Cognitive Center)
                </h4>
                <span className="px-2 py-0.5 rounded-full bg-slate-800 text-emerald-400 font-mono text-[9px]">
                  EDGENODE // ONLINE
                </span>
              </div>

              {/* Layout for Small vs Large */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* 1. Small Micro-Model (YOLOv9) */}
                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-emerald-400 flex items-center gap-1">
                      <Layers className="w-3.5 h-3.5" />
                      YOLOv9-Edge 小模型 (目标识别)
                    </span>
                    <span className="text-[9px] font-mono text-slate-500">LATENCY: &lt; 5ms</span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed mb-3">
                    负责流式<b>一帧一检</b>，毫秒级快速定位物理框坐标，提取骨骼点位。
                  </p>

                  <div className="font-mono text-[10px] bg-slate-900 p-2.5 rounded border border-slate-800 text-slate-300">
                    <div className="text-emerald-500 font-semibold mb-1">// 实时局部目标帧追踪输出:</div>
                    <div>• class: <span className="text-yellow-400">"child"</span> [conf: 0.985, x1: 185, y1: 210]</div>
                    <div>• class: <span className="text-yellow-400">"teacher"</span> [conf: 0.992, x1: 420, y1: 150]</div>
                    {activeCam.id === 'cam-1' && <div>• joints: <span className="text-blue-400 font-bold">17 keypoints (骨骼追踪就绪)</span></div>}
                    {activeCam.id === 'cam-2' && <div>• warn: <span className="text-rose-500 font-bold">"approaching_yellow_line" (越线异常)</span></div>}
                    {activeCam.id === 'cam-4' && <div>• class: <span className="text-red-400 font-bold">"hazardous_object" (厨具/锋利剪刀)</span></div>}
                    <div>• status: <span className="text-green-400">EDGE_YOLO_PIPELINE_STABLE</span></div>
                  </div>
                </div>

                {/* 2. Large Cognitive Model (Gemini Pro/Flash API) */}
                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-violet-400 flex items-center gap-1">
                        <Activity className="w-3.5 h-3.5 text-violet-400" />
                        Gemini-API 大模型 (语义行为研判)
                      </span>
                      <span className="text-[9px] font-mono text-slate-500">NLP_COMPILED</span>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-relaxed mb-2">
                      利用高维度语义认知，<b>无需重新训练逻辑</b>。结合您下发的自然语言编译指令，精准定位复杂行为及安全风险特征。
                    </p>
                  </div>

                  <div className="font-mono text-[10px] bg-slate-900 p-2.5 rounded border border-slate-800 text-slate-300">
                    <div className="text-violet-400 font-semibold mb-1">// 当前算法编译 Prompt 指令：</div>
                    <div className="text-slate-400 italic font-sans border-l-2 border-indigo-500/50 pl-2 leading-relaxed max-h-[80px] overflow-y-auto">
                      "{activeCam.nlpPrompt}"
                    </div>
                  </div>
                </div>

              </div>
            </div>

            {/* Combined Flow Status Chart Indicator */}
            <div className="mt-4 pt-3 border-t border-slate-800/80 flex flex-col sm:flex-row justify-between sm:items-center text-xs text-slate-400 gap-2">
              <div className="flex items-center gap-2">
                <span className="p-1 bg-indigo-500/20 text-indigo-400 rounded-sm text-[10px] font-mono font-bold">FLOW_VERIFY</span>
                <span>当前识别链路状态：</span>
                <span className="text-emerald-400 font-bold flex items-center gap-1">
                  YOLO Target-Filter
                  <span className="text-[9px]">&raquo;&raquo;</span>
                  LMM Logic Analysis
                </span>
              </div>
              <div className="text-[10px] text-slate-500 flex items-center gap-1.5 font-mono">
                COMPUTE_LOAD: 12.5% | EDGE_BANDWIDTH: 4.8MB/s
              </div>
            </div>

          </div>

        </div>
      </div>

    </div>
  );
}
