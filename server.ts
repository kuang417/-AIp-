import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

// Standard ESM resolution inside Node.js
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize Gemini SDK with User-Agent telemetry
const apiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;
if (apiKey) {
  ai = new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const app = express();
const PORT = 3000;

// Increase limit to handle webcam frame uploads
app.use(express.json({ limit: '15mb' }));

// 1. HEALTHCHECK ENDPOINT
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', apiConfigured: !!apiKey });
});

// 2. REAL-TIME AI IMAGE SAFETY ANALYSIS (YOLO/Skeleton Simulation + Verification)
app.post('/api/safety-analyze', async (req: express.Request, res: express.Response) => {
  try {
    const { image, streamName, activeZone } = req.body;
    if (!image) {
      return res.status(400).json({ error: 'Missing image frame' });
    }

    if (!ai) {
      // Graceful fallback for demo if Gemini key is not set
      console.warn('GEMINI_API_KEY not configured. Simulating model results.');
      return res.json({
        unsafe: Math.random() > 0.6,
        category: 'fall',
        description: '[演示模拟] 检测到一名女童在活动室疑似跌倒，持续12秒未起。',
        confidence: 89,
        recommendedAction: '请值班老师王老师立即前往积木区确认幼儿状态。',
        detectedItems: ['child', 'blocks'],
      });
    }

    // Clean up base64 prefix
    const base64Data = image.replace(/^data:image\/\w+;base64,/, '');

    const prompt = `You are the core AI computer vision core of an intelligent Kindergarten Safety Management System.
Analyze this real-time camera snapshot from ${streamName || 'Classroom/Play Yard'}.
Active parameters/electronic fence configurations: ${activeZone || 'General Monitor'}.

We monitor several safety classifications:
1. Fall/injury (跌倒/摔伤) - child prone, laying down, hurt or unable to stand
2. Intrusion (危险区域入侵) - child entering forbidden zone (e.g. stairs, kitchen, pool, electric room, gate alone)
3. Violence/Abnormal behavior (体罚/暴力行为/推搡) - fighting, bullying, excessive crying, grabbing, physical punishment by teacher (pulling, dragging, slapping, lockdown)
4. Out-of-post state (教师离岗或脱岗) - classroom has children but NO adult teacher, or security desk is empty
5. Dangerous Item Left Behind (危险零散物品遗留) - sharp scissors, unsealed chemicals, medicine left within reach
6. Suspicious Stranger (陌生人徘徊或未授权尾随) - unauthorized stranger lurking around kindergarten fences.

Perform a deep safety visual analysis and output a structured JSON response.
Identify if there are any immediate security/safety violations or warnings. Be highly vigilant but avoid excessive false positives. If the image is standard, safe classroom play or empty safe room, respond with unsafe: false.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: [
        {
          inlineData: {
            mimeType: 'image/jpeg',
            data: base64Data,
          },
        },
        { text: prompt },
      ],
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          required: ['unsafe', 'category', 'description', 'confidence', 'recommendedAction', 'detectedItems'],
          properties: {
            unsafe: {
              type: Type.BOOLEAN,
              description: 'Whether any safety warning, violation, fall, intrusion, or risky behavior is detected.',
            },
            category: {
              type: Type.STRING,
              description: 'One of: fall, intrusion, violence, left_behind, danger_item, stranger, out_of_post, none',
            },
            description: {
              type: Type.STRING,
              description: 'Explanatory description of the detection in friendly conversational Simplified Chinese.',
            },
            confidence: {
              type: Type.INTEGER,
              description: 'Confidence level percentage (between 0 and 100).',
            },
            recommendedAction: {
              type: Type.STRING,
              description: 'Specific immediate action for the teacher/kindergarten in Simplified Chinese.',
            },
            detectedItems: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Key visible entities of interest, e.g. child, teacher, blocks, puddle, window.',
            },
          },
        },
      },
    });

    const responseText = response.text;
    res.json(JSON.parse(responseText || '{}'));
  } catch (error: any) {
    console.error('Gemini image safety analysis error:', error);
    res.status(500).json({ error: 'AI analysis failed', details: error.message });
  }
});

// 3. AI VOICE / LANGUAGE EVALUATION (Teacher behavioral check + children crying triggers)
app.post('/api/audio-analyze', async (req, res) => {
  try {
    const { transcript, audioEvent } = req.body;
    
    if (!ai) {
      return res.json({
        unsafe: transcript ? transcript.includes('傻') || transcript.includes('笨') : true,
        category: 'abnormal_noise',
        description: '[演示模拟] 捕捉到紧急尖叫声与异常分贝波动 (78dB)。',
        sentiment: 'Negative/Warning',
        confidence: 85,
        action: '班级广播提醒：请老师控制谈话态度并进行安抚。'
      });
    }

    const prompt = `You are an AI auditory monitoring agent for a kindergarten surveillance and behavior assessment platform.
Analyze the following environmental audio cues:
Transcript: "${transcript || 'None'}"
Acoustic Event description: "${audioEvent || 'None'}"

Identify:
1. Children's Cries: Is it regular crying/fussing or an "emergency high-pitched cry/screaming" (critical danger trigger)?
2. Teachers Behaviors: Is there abusive, rude or unprofessional language present in the transcripts (verbal abuse, harsh punishment, sarcasm, screaming at kids)?

Provide a detailed safety evaluation in JSON.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          required: ['unsafe', 'category', 'description', 'sentiment', 'confidence', 'action'],
          properties: {
            unsafe: { type: Type.BOOLEAN },
            category: { type: Type.STRING, description: 'abnormal_cry, teacher_abuse, ambient_scream, safe' },
            description: { type: Type.STRING, description: 'Evaluation in Chinese' },
            sentiment: { type: Type.STRING },
            confidence: { type: Type.INTEGER },
            action: { type: Type.STRING, description: 'Recommended safety broadcast response in Chinese' },
          }
        }
      }
    });

    res.json(JSON.parse(response.text || '{}'));
  } catch (error: any) {
    console.error('Audio analysis error:', error);
    res.status(500).json({ error: 'Acoustic trigger compilation failed' });
  }
});

// 4. GENERATE SUMMARY INCIDENT REPORTS
app.post('/api/generate-summary', async (req, res) => {
  try {
    const { events } = req.body;
    if (!ai) {
      return res.json({
        report: `【演示模拟数据汇总报告】\n\n本周共触发安全预警 5 次。主要是户外活动跌倒与教师离岗30秒触发的超期告警。所有告警均在15秒内响应完毕。总体校园安全指标：优秀（98.2分）。`
      });
    }

    const prompt = `Based on the following list of active safety events and warnings triggered in the kindergarten:
${JSON.stringify(events, null, 2)}

Compile a professional, authoritative Kindergarten AI Safety Weekly Summary Report (幼儿园AI视觉安全管理周报) in Chinese.
Organize into sections:
1. 安全态势评估 (Overall Safety State Evaluation)
2. 异常事件深度复盘 (Detailed retrospectives of incidents)
3. 教师在岗与言行监督分析 (Teacher Post and Conduct Assessment)
4. 管理改进与防范策略建议 (Actionable corrections & strategy updates for the nursery school principal).

Use highly polished display text layout formatting. Make it detailed, supportive, and administrative.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
    });

    res.json({ report: response.text });
  } catch (error: any) {
    console.error('Summary generator error:', error);
    res.status(500).json({ error: 'Report synthesis failed' });
  }
});

// 5. VITE DEV SERVER OR STATIC SERVING MIDDLEWARE Setup
async function launchServer() {
  if (process.env.NODE_ENV !== 'production') {
    console.log('Running in Development mode with Vite middleware...');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    console.log('Running in Production mode...');
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Express application active on host 0.0.0.0 port ${PORT}`);
  });
}

launchServer();
