import type { AssistantSnapshot } from '@/lib/assistantData';
import { snapshotToPrompt } from '@/lib/assistantData';

const GROQ_API_KEY = process.env.EXPO_PUBLIC_GROQ_API_KEY || '';
const GROQ_API_URL = 'https://api.groq.com/openai/v1';

interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface GroqChatResponse {
  choices: {
    message: {
      content: string;
    };
  }[];
}

interface GroqTranscriptionResponse {
  text: string;
}

export interface AssistantResponse {
  text: string;
  action?: 'navigate' | 'schedule' | 'availability' | 'appointments' | 'cancel' | 'stats' | 'theme' | 'none';
  params?: {
    tab?: string;
    theme?: string;
    segment?: 'barberia' | 'spa';
    service_name?: string;
    staff_name?: string;
    date?: string;
    time?: string;
    notes?: string;
  };
}

export async function transcribeAudio(audioUri: string): Promise<string> {
  if (!GROQ_API_KEY) {
    throw new Error('GROQ_API_KEY no configurada');
  }

  const formData = new FormData();
  formData.append('file', {
    uri: audioUri,
    type: 'audio/m4a',
    name: 'audio.m4a',
  } as unknown as Blob);
  formData.append('model', 'whisper-large-v3');
  formData.append('language', 'es');

  const response = await fetch(`${GROQ_API_URL}/audio/transcriptions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${GROQ_API_KEY}`,
    },
    body: formData,
  });

  if (!response.ok) {
    throw new Error(`Error de transcripcion: ${response.status}`);
  }

  const data: GroqTranscriptionResponse = await response.json();
  return data.text;
}

export async function chatWithAssistant(
  userMessage: string,
  context: {
    userName: string;
    segment: string;
    currentTab: string;
    completedServices: number;
    freeServicesAvailable: number;
    snapshot: AssistantSnapshot;
  }
): Promise<AssistantResponse> {
  if (!GROQ_API_KEY) {
    throw new Error('GROQ_API_KEY no configurada');
  }

  const systemPrompt = `Eres Manager AI. Hablas en espanol natural, amable y concreto.
Usuario: ${context.userName}. Segmento: ${context.segment}. Pestana actual: ${context.currentTab}.
Servicios completados: ${context.completedServices}. Servicios gratis disponibles: ${context.freeServicesAvailable}.

DATOS REALES:
${snapshotToPrompt(context.snapshot)}

Reglas:
- Usa solo DATOS REALES para citas, servicios, profesionales y horarios.
- Las horas ya estan en America/Bogota. No conviertas zona horaria.
- Para agendar, si faltan servicio, fecha o hora, pregunta solo lo faltante.
- Si tienes servicio, fecha YYYY-MM-DD y hora HH:mm, action debe ser "schedule".
- Convierte "hoy", "manana" o dias de semana usando now_local.
- Maximo 2 oraciones.

Responde SIEMPRE JSON valido:
{
  "text": "respuesta al usuario",
  "action": "navigate|schedule|availability|appointments|cancel|stats|theme|none",
  "params": {
    "tab": "resumen|citas|galeria|ajustes",
    "theme": "dark|light|toggle",
    "segment": "barberia|spa",
    "service_name": "nombre servicio",
    "staff_name": "nombre profesional",
    "date": "YYYY-MM-DD",
    "time": "HH:mm",
    "notes": "nota opcional"
  }
}`;

  const messages: ChatMessage[] = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userMessage },
  ];

  const response = await fetch(`${GROQ_API_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${GROQ_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages,
      temperature: 0.05,
      max_tokens: 260,
      response_format: { type: 'json_object' },
    }),
  });

  if (!response.ok) {
    throw new Error(`Error de chat: ${response.status}`);
  }

  const data: GroqChatResponse = await response.json();
  const content = data.choices[0]?.message?.content || '{}';

  try {
    return JSON.parse(content) as AssistantResponse;
  } catch {
    return { text: content, action: 'none' };
  }
}
