import React, { useState } from 'react';
import { UserCheck, Phone, ShieldAlert, BadgeCheck, Smartphone, Eye, Send, Radio, Sparkles, Clock, MapPin, AlertTriangle } from 'lucide-react';
import { TeacherStatus } from '../types';

interface TeacherMonitorProps {
  onSimulateViolenceTrigger: () => void;
}

export default function TeacherMonitor({ onSimulateViolenceTrigger }: TeacherMonitorProps) {
  const [teachers, setTeachers] = useState<TeacherStatus[]>([
    {
      id: 'staff-1',
      name: '李小梅老师',
      role: 'class_leader',
      avatarColor: 'bg-indigo-500',
      assignedClass: '小班 (一班)',
      presence: 'active',
      lastSeen: '10秒前在小活动角',
      consecutiveAwaySeconds: 0,
      verbalLog: ['小朋友们洗洗小手吃午点啦。', '大家不要推，慢慢排队。']
    },
    {
      id: 'staff-2',
      name: '王雪丽老师',
      role: 'teacher',
      avatarColor: 'bg-teal-500',
      assignedClass: '中班 (三班)',
      presence: 'playing_phone',
      lastSeen: '2分钟前在绘本角',
      consecutiveAwaySeconds: 45,
      verbalLog: ['随便看下故事书吧。', '别打扰老师。']
    },
    {
      id: 'staff-3',
      name: '张国强主管',
      role: 'security',
      avatarColor: 'bg-slate-700',
      assignedClass: '一号大门治安亭',
      presence: 'away',
      lastSeen: '120秒前在侧门巡护',
      consecutiveAwaySeconds: 120,
      verbalLog: []
    },
    {
      id: 'staff-4',
      name: '刘桂兰阿姨',
      role: 'caregiver',
      avatarColor: 'bg-amber-500',
      assignedClass: '大班 (二班)',
      presence: 'active',
      lastSeen: '5秒前在盥洗室',
      consecutiveAwaySeconds: 0,
      verbalLog: ['水杯慢慢放好。']
    }
  ]);

  const [activeBroadcastText, setActiveBroadcastText] = useState('');
  const [sentBroadcasts, setSentBroadcasts] = useState<string[]>([
    '全通广播：请各班老师严格遵守带班制度，离开教室必须安排备用带班交接。'
  ]);

  const handleSendBroadcast = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeBroadcastText.trim() === '') return;
    setSentBroadcasts(prev => [activeBroadcastText, ...prev]);
    setActiveBroadcastText('');
  };

  const getPresenceBadgeColor = (presence: string) => {
    switch (presence) {
      case 'active':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'playing_phone':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'away':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      default:
        return 'bg-slate-50 text-slate-500 border-slate-200';
    }
  };

  const getPresenceLabel = (presence: string) => {
    switch (presence) {
      case 'active': return '带班中 (常态监护)';
      case 'playing_phone': return '低头玩手机 (分心预警)';
      case 'away': return '未守位脱岗 (严重异常)';
      default: return '离线状态';
    }
  };

  const handleChangePresence = (teacherId: string, presence: any) => {
    setTeachers(prev => prev.map(t => {
      if (t.id === teacherId) {
        return {
          ...t,
          presence,
          consecutiveAwaySeconds: presence === 'away' ? 60 : 0
        };
      }
      return t;
    }));
  };

  return (
    <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 flex flex-col h-full" id="teacher-monitor-panel">
      
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-4">
        <div>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block font-mono">
            STAFF CONDUCT & PRESENCE TRACKING
          </span>
          <h2 className="text-xl font-bold text-slate-800 flex items-center">
            <UserCheck className="w-5 h-5 text-indigo-600 mr-2" /> 师德言行与岗位规范监控
          </h2>
        </div>
        <div className="mt-2 md:mt-0 flex items-center space-x-2">
          {/* Quick incident trigger for staff physical behavior checking */}
          <button
            onClick={onSimulateViolenceTrigger}
            className="bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold py-1.5 px-3 rounded-lg flex items-center transition"
            id="trigger-violence-drill-btn"
          >
            <ShieldAlert className="w-4 h-4 mr-1.5 text-amber-600 animate-pulse" />
            模拟体罚过激拉扯警报
          </button>
        </div>
      </div>

      <p className="text-xs text-slate-500 leading-relaxed mb-6">
        AI对画面中成人（教职工/保安）的在岗状态进行分析，检测玩手机（超12秒持续低头）、空堂脱岗。同时通过骨骼分析检测对儿童的推搡拉扯等异常体罚规范事件，规范园所日常教学行为。
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1">
        
        {/* Left Side: Teacher lists dashboard */}
        <div className="lg:col-span-2 space-y-4">
          <h3 className="text-sm font-bold text-slate-700 flex items-center">
            <Clock className="w-4 h-4 text-slate-500 mr-1.5" /> 实时教职工遵规在岗看板
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {teachers.map((t) => (
              <div
                key={t.id}
                className="bg-white border border-slate-100 rounded-2xl p-4 flex flex-col justify-between hover:shadow-md transition relative overflow-hidden"
              >
                <div>
                  <div className="flex items-center space-x-3 mb-2.5">
                    <div className={`w-9 h-9 rounded-full ${t.avatarColor} text-white flex items-center justify-center font-bold text-sm`}>
                      {t.name.slice(0, 1)}
                    </div>
                    <div>
                      <div className="flex items-center space-x-1.5">
                        <h4 className="text-xs font-bold text-slate-800">{t.name}</h4>
                        <span className="text-[9px] bg-slate-100 text-slate-600 px-1 rounded">{t.assignedClass}</span>
                      </div>
                      <span className="text-[10px] text-slate-400 capitalize">{t.role === 'class_leader' ? '带班班长' : t.role === 'teacher' ? '专业教师' : t.role === 'caregiver' ? '保育员' : '正门保安'}</span>
                    </div>
                  </div>

                  <div className="space-y-1 mt-2 mb-3">
                    <div className="flex justify-between items-center text-[10.5px]">
                      <span className="text-slate-500">在岗状态评分:</span>
                      <span className={`px-2 py-0.5 rounded-full border text-[9px] font-bold ${getPresenceBadgeColor(t.presence)}`}>
                        {getPresenceLabel(t.presence)}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-[10.5px]">
                      <span className="text-slate-500">AI定位历史:</span>
                      <span className="text-slate-600 truncate max-w-[150px]">{t.lastSeen}</span>
                    </div>
                  </div>
                </div>

                {/* Simulated controls inside UI to change behavior for testing */}
                <div className="border-t border-slate-50 pt-2.5 mt-2 flex items-center justify-between">
                  <span className="text-[10px] text-slate-400">切换模拟状态：</span>
                  <div className="flex space-x-1">
                    <button
                      onClick={() => handleChangePresence(t.id, 'active')}
                      className={`text-[9px] px-1.5 py-0.5 rounded transition ${t.presence === 'active' ? 'bg-emerald-500 text-white font-bold' : 'bg-slate-100 text-slate-600'}`}
                      id={`simulate-active-btn-${t.id}`}
                    >
                      执勤
                    </button>
                    <button
                      onClick={() => handleChangePresence(t.id, 'playing_phone')}
                      className={`text-[9px] px-1.5 py-0.5 rounded transition ${t.presence === 'playing_phone' ? 'bg-amber-500 text-white font-bold' : 'bg-slate-100 text-slate-600'}`}
                      id={`simulate-phone-btn-${t.id}`}
                    >
                      玩手机
                    </button>
                    <button
                      onClick={() => handleChangePresence(t.id, 'away')}
                      className={`text-[9px] px-1.5 py-0.5 rounded transition ${t.presence === 'away' ? 'bg-rose-500 text-white font-bold' : 'bg-slate-100 text-slate-600'}`}
                      id={`simulate-away-btn-${t.id}`}
                    >
                      擅出
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Behavior Normative statistics block */}
          <div className="bg-slate-50 border border-slate-200/50 rounded-2xl p-4">
            <h4 className="text-xs font-bold text-slate-700 mb-2 flex items-center">
              <BadgeCheck className="w-4 h-4 mr-1 text-emerald-500" />
              师资规范化检查标准 (T01 - T05)
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[10.5px]">
              <div className="bg-white p-2.5 rounded-xl border border-slate-200/60">
                <div className="font-bold text-slate-700">T-01 离岗警戒度</div>
                <p className="text-slate-400 leading-normal mt-0.5">教室内无成年人执勤多于30秒将直接触发系统通告报警并外呼派工。</p>
              </div>
              <div className="bg-white p-2.5 rounded-xl border border-slate-200/60">
                <div className="font-bold text-slate-700">T-02 暴力肢体监控</div>
                <p className="text-slate-400 leading-normal mt-0.5">YOLO动作捕捉骨骼轨迹识别拖、抱拽、用力按推、拍击等。判定即警。</p>
              </div>
              <div className="bg-white p-2.5 rounded-xl border border-slate-200/60">
                <div className="font-bold text-slate-700">T-04 低头手机监测</div>
                <p className="text-slate-400 leading-normal mt-0.5">多传感器结合判定教师是否长时间（超60秒）玩手机处于全分心状态。</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Virtual sound broadcasting center and administrative notifications */}
        <div className="lg:col-span-1 flex flex-col space-y-4">
          
          {/* Admin voice broadcast tool */}
          <div className="bg-indigo-950/80 border border-indigo-400/40 text-white rounded-3xl p-4 shadow-xl">
            <div className="flex items-center space-x-1.5 text-indigo-300 font-bold mb-3">
              <Radio className="w-4.5 h-4.5 animate-pulse" />
              <span>智能云语音广播喊话终端</span>
            </div>

            <p className="text-[11px] text-indigo-200 leading-relaxed mb-4">
              园长/主管可通过移动或管理站对各路监控点进行实况喊话干预。文字将实时合成优质语音播放并震动教师移动手环。
            </p>

            <form onSubmit={handleSendBroadcast} className="space-y-3">
              <input
                type="text"
                placeholder="键入广播词，如“请王老师离开手机专注于小朋友”"
                value={activeBroadcastText}
                onChange={(e) => setActiveBroadcastText(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-2.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-400"
                id="broadcast-input-field"
              />
              <button
                type="submit"
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2 rounded-xl text-xs flex items-center justify-center transition"
                id="send-broadcast-btn"
              >
                <Send className="w-3.5 h-3.5 mr-1" />
                推行声控广播合成
              </button>
            </form>
          </div>

          {/* Broadcast history feed */}
          <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 flex-1 overflow-y-auto">
            <h4 className="text-xs font-bold text-slate-600 mb-2">发送日志记录:</h4>
            <div className="space-y-2">
              {sentBroadcasts.map((log, index) => (
                <div key={index} className="bg-white p-2.5 rounded-xl border border-slate-200 text-[10.5px] text-slate-700">
                  <div className="flex justify-between text-[9px] text-slate-400 mb-1 font-mono">
                    <span>通道: 合成音频网口 1</span>
                    <span>广播成功</span>
                  </div>
                  <p className="leading-relaxed">{log}</p>
                </div>
              ))}
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
