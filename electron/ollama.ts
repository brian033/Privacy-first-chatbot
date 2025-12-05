import { Ollama } from 'ollama';

const ollama = new Ollama({ host: 'http://127.0.0.1:11434' });

export async function checkOllamaConnection(): Promise<boolean> {
  try {
    await ollama.list();
    return true;
  } catch (error) {
    console.error('Ollama connection failed:', error);
    return false;
  }
}

export async function getModels(): Promise<string[]> {
  try {
    const response = await ollama.list();
    return response.models.map(m => m.name);
  } catch (error) {
    console.error('Failed to list models:', error);
    return [];
  }
}

export async function sanitizeText(text: string, model?: string): Promise<any> {
  try {
    const response = await ollama.chat({
      model: model || process.env.OLLAMA_MODEL || 'llama3.2',
      options: {
        temperature: 0.1, // 很重要！去識別化需要精準，不需要創意
      },
      messages: [
        {
          role: 'system',
          content: `You are a strict privacy protection assistant for a mental health app.
Your GOAL is to de-identify personal data (PII) while preserving the EMOTIONAL CONTEXT and ORIGINAL LANGUAGE of the user.

RULES:
1. **Names**: Replace real names (John, 小明) with [Name].
   - EXCEPTION: Keep generic relational terms (e.g., Mom, Dad, Boss, Teacher, Husband, Wife). These are vital for context.
2. **Locations**: Replace specific addresses or private places with [Location].
   - EXCEPTION: Keep general cities or countries if they are not identifying (e.g., "Taipei", "Taiwan" is usually okay, but "Room 304, No.5 Road" is not).
3. **Organizations**: Replace specific company/school names with [Org] or [School].
4. **Dates**: Replace specific dates (e.g., 2023-11-25) with [Date]. Keep relative time (e.g., yesterday, last year).
5. **Language**: OUTPUT MUST BE IN THE SAME LANGUAGE AS THE INPUT. Do not translate.
6. **Output Format**: JSON ONLY.

EXAMPLES:

Input: "I had a huge fight with Sarah at Starbucks yesterday. My boss, Mr. Chen, was angry."
Output: {
  "original": "I had a huge fight with Sarah at Starbucks yesterday. My boss, Mr. Chen, was angry.",
  "sanitized": "I had a huge fight with [Name] at [Location] yesterday. My boss, [Name], was angry.",
  "changes_made": ["Sarah -> [Name]", "Starbucks -> [Location]", "Mr. Chen -> [Name]"]
}

Input: "昨天我在台北101跟志明吵架，因為我不想去台積電工作。"
Output: {
  "original": "昨天我在台北101跟志明吵架，因為我不想去台積電工作。",
  "sanitized": "昨天我在[Location]跟[Name]吵架，因為我不想去[Org]工作。",
  "changes_made": ["台北101 -> [Location]", "志明 -> [Name]", "台積電 -> [Org]"]
}

Input: "我覺得很焦慮，媽媽一直逼我結婚。"
Output: {
  "original": "我覺得很焦慮，媽媽一直逼我結婚。",
  "sanitized": "我覺得很焦慮，媽媽一直逼我結婚。",
  "changes_made": []
}`
        },
        {
          role: 'user',
          content: text
        }
      ],
      format: 'json',
      stream: false
    });

    // 增加一層安全檢查，防止模型回傳空字串或錯誤格式
    if (!response.message.content) {
        throw new Error("Empty response from Ollama");
    }

    return JSON.parse(response.message.content);
  } catch (error) {
    console.error('Sanitization failed:', error);
    // Fallback: 如果 JSON 解析失敗，為了安全起見，可能需要提示使用者手動處理，或者回傳原始文本並標記錯誤
    // 這裡視你的策略而定，最安全的做法是 throw error 讓 UI 顯示重試
    throw error;
  }
}
