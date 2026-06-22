export type AlertCategory =
  | 'fall'          // 跌倒/摔伤检测
  | 'intrusion'     // 危险区域入侵
  | 'violence'      // 体罚/暴力/推搡行为
  | 'out_of_post'   // 教师离岗脱岗
  | 'danger_item'   // 危险物品遗留
  | 'stranger'      // 陌生人/可疑人员徘徊
  | 'abnormal_cry'  // 异常声音/紧急哭闹
  | 'verbal_abuse'  // 不当言行
  | 'fine';         // 安全放行 / 正常状态

export interface AlertIncident {
  id: string;
  timestamp: string;
  streamId: string;
  streamName: string;
  category: AlertCategory;
  description: string;
  confidence: number;
  status: 'pending' | 'resolved' | 'dismissed';
  resolverName?: string;
  resolutionNote?: string;
  resolvedAt?: string;
  videoDuration: number; // 默认前后10秒
  videoFrames: Array<{ x: number; y: number; label: string; joints?: any }>; // 用于完美回放10秒场景
  snapshot?: string; // Base64 or generated shape
}

export interface CameraStream {
  id: string;
  name: string;
  location: string;
  status: 'online' | 'offline';
  fps: number;
  resolution: string;
  protocol: 'RTSP' | 'RTMP' | 'FLV' | 'HLS' | 'Webcam';
  streamUrl: string;
  nlpPrompt: string; // 零训练自然语言算法规则定义
  activeZoneConfig: {
    enabled: boolean;
    points: Array<{ x: number; y: number }>; // 电子围栏自定义点
    zoneName: string;
  };
  currentPresetScene: 'classroom_standard' | 'playground_games' | 'stairs_danger' | 'canteen_hygiene';
}

export interface TeacherStatus {
  id: string;
  name: string;
  role: 'class_leader' | 'teacher' | 'caregiver' | 'security';
  avatarColor: string;
  assignedClass: string;
  presence: 'active' | 'playing_phone' | 'away' | 'offline';
  lastSeen: string;
  consecutiveAwaySeconds: number;
  verbalLog: string[];
}

export interface SecurityScorecard {
  safetyIndex: number; // 评分（最完美的指标）
  averageResponseMs: number; // 平均响应毫秒数 (<100ms for notifications)
  totalIncidentsCount: number;
  activeAlarmsCount: number;
  classroomsUnattendedCount: number;
}
