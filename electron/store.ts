import Store from 'electron-store';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

interface Session {
  id: string;
  title: string;
  messages: Message[];
  createdAt: number;
}

interface StoreSchema {
  sessions: Record<string, Session>;
  currentSessionId: string | null;
  selectedModel: string;
}

const store = new Store<StoreSchema>({
  defaults: {
    sessions: {},
    currentSessionId: null,
    selectedModel: 'llama3.2'
  }
});

export default store;
