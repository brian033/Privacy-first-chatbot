import OpenAI from 'openai';

let openai: OpenAI | null = null;

function getClient(): OpenAI {
  if (!openai) {
    if (!process.env.OPENAI_API_KEY) {
      console.error('OPENAI_API_KEY is missing');
      throw new Error('OpenAI API Key is missing. Please check your .env file.');
    }
    openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    });
  }
  return openai;
}

export async function getChatCompletion(history: { role: 'user' | 'assistant', content: string }[]) {
  try {
    const client = getClient();
    const completion = await client.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: `You are a warm, empathetic, and professional mental health companion.
Note that the user's input has been de-identified for privacy (e.g., names replaced with placeholders like [Name]).
Do not ask for the real names. Treat the placeholders as natural parts of the conversation. Focus on the user's feelings and thoughts.`
        },
        ...history
      ],
      model: 'gpt-4o', // or gpt-4o-mini
    });

    return completion.choices[0].message.content;
  } catch (error) {
    console.error('OpenAI completion failed:', error);
    throw error;
  }
}
