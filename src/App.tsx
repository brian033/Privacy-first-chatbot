import { useState, useEffect } from 'react'
import { InputArea } from './components/InputArea'
import { ChatHistory } from './components/ChatHistory'
import { ReviewBox } from './components/ReviewBox'
import { Sidebar } from './components/Sidebar'
import { Shield, AlertCircle, Download } from 'lucide-react'

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

interface Session {
  id: string;
  title: string;
  createdAt: number;
}

declare global {
  interface Window {
    ipcRenderer: {
      invoke: (channel: string, ...args: any[]) => Promise<any>;
      on: (channel: string, listener: (event: any, ...args: any[]) => void) => void;
      off: (channel: string, ...args: any[]) => void;
      send: (channel: string, ...args: any[]) => void;
    }
  }
}

function App() {
  const [messages, setMessages] = useState<Message[]>([])
  const [sessions, setSessions] = useState<Record<string, Session>>({})
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null)

  const [isProcessing, setIsProcessing] = useState(false)
  const [showReview, setShowReview] = useState(false)
  const [originalText, setOriginalText] = useState('')
  const [sanitizedText, setSanitizedText] = useState('')
  const [warning, setWarning] = useState<string | undefined>()
  const [ollamaConnected, setOllamaConnected] = useState<boolean | null>(null)
  const [models, setModels] = useState<string[]>([])
  const [selectedModel, setSelectedModel] = useState<string>('')
  const [processingStatus, setProcessingStatus] = useState<'idle' | 'sanitizing' | 'generating'>('idle')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    // Check Ollama connection
    window.ipcRenderer.invoke('check-ollama').then(setOllamaConnected)

    // Get available models
    window.ipcRenderer.invoke('get-ollama-models').then(setModels)

    // Get saved model preference
    window.ipcRenderer.invoke('get-selected-model').then((model: string) => {
      if (model) setSelectedModel(model)
    })

    loadSessions()
  }, [])

  const loadSessions = async () => {
    const allSessions = await window.ipcRenderer.invoke('get-sessions')
    setSessions(allSessions || {})

    const currentId = await window.ipcRenderer.invoke('get-current-session-id')
    if (currentId && allSessions[currentId]) {
      setCurrentSessionId(currentId)
      loadChatHistory(currentId)
    } else {
      // Create default session if none exists
      handleCreateSession()
    }
  }

  const loadChatHistory = async (sessionId: string) => {
    // We need to ensure backend knows we switched
    await window.ipcRenderer.invoke('switch-session', sessionId)
    const history = await window.ipcRenderer.invoke('get-chat-history')
    setMessages(history || [])
    setError(null)
  }

  const handleCreateSession = async () => {
    await window.ipcRenderer.invoke('create-session')
    await loadSessions() // Reload to get new session and set it as current
    setError(null)
  }

  const handleSwitchSession = async (id: string) => {
    setCurrentSessionId(id)
    await loadChatHistory(id)
  }

  const handleDeleteSession = async (id: string) => {
    await window.ipcRenderer.invoke('delete-session', id)
    await loadSessions()
  }

  const handleRenameSession = async (id: string, newTitle: string) => {
    await window.ipcRenderer.invoke('rename-session', id, newTitle)
    setSessions(prev => ({
      ...prev,
      [id]: { ...prev[id], title: newTitle }
    }))
  }

  const handleExport = async () => {
    const success = await window.ipcRenderer.invoke('export-chat')
    if (success) {
      alert('Chat exported successfully!')
    } else {
      // alert('Export failed or cancelled.')
    }
  }

  const handleModelChange = (model: string) => {
    setSelectedModel(model)
    window.ipcRenderer.invoke('set-selected-model', model)
  }

  const handleSend = async (text: string) => {
    if (!currentSessionId) return

    setIsProcessing(true)
    setProcessingStatus('sanitizing')
    setOriginalText(text)
    setWarning(undefined)
    setError(null)

    try {
      // Pass selectedModel to sanitize-text
      const result = await window.ipcRenderer.invoke('sanitize-text', text, selectedModel)
      setSanitizedText(result.sanitized)
      setShowReview(true)
    } catch (error) {
      console.error('Sanitization failed:', error)
      setWarning('Privacy filter failed. Please manually check for personal information.')
      setSanitizedText(text)
      setShowReview(true)
    } finally {
      setIsProcessing(false)
      setProcessingStatus('idle')
    }
  }

  const handleConfirm = async (finalText: string) => {
    setShowReview(false)
    setIsProcessing(true)
    setProcessingStatus('generating')
    setError(null)

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: finalText,
      timestamp: Date.now()
    }

    // Update UI and Save
    setMessages(prev => [...prev, userMsg])
    await window.ipcRenderer.invoke('save-message', userMsg)

    try {
      await generateResponse(messages.concat(userMsg))
    } catch (error) {
      console.error('Chat completion failed:', error)
      setError('Failed to get response from AI. Please check your network connection.')
    } finally {
      setIsProcessing(false)
      setProcessingStatus('idle')
    }
  }

  const generateResponse = async (history: Message[]) => {
    const historyForApi = history.map(m => ({ role: m.role, content: m.content }))
    const response = await window.ipcRenderer.invoke('chat-completion', historyForApi)

    const assistantMsg: Message = {
      id: (Date.now() + 1).toString(),
      role: 'assistant',
      content: response,
      timestamp: Date.now()
    }

    setMessages(prev => [...prev, assistantMsg])
    await window.ipcRenderer.invoke('save-message', assistantMsg)
  }

  const handleRetry = async () => {
    if (!currentSessionId || messages.length === 0) return

    setError(null)
    setIsProcessing(true)
    setProcessingStatus('generating')

    try {
      // Retry generating response for the current history
      // We assume the last message is from the user if we are in this state
      await generateResponse(messages)
    } catch (error) {
      console.error('Retry failed:', error)
      setError('Retry failed. Please check your network connection.')
    } finally {
      setIsProcessing(false)
      setProcessingStatus('idle')
    }
  }

  if (ollamaConnected === false) {
    return (
      <div className="h-screen flex items-center justify-center bg-gray-900 text-white">
        <div className="text-center p-8 max-w-md">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold mb-2">Ollama Not Detected</h1>
          <p className="text-gray-400">
            Please ensure Ollama is running locally on port 11434.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="mt-6 px-6 py-2 bg-blue-600 rounded-lg hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-screen bg-gray-900 text-white overflow-hidden">
      <Sidebar
        sessions={sessions}
        currentSessionId={currentSessionId}
        onSwitchSession={handleSwitchSession}
        onCreateSession={handleCreateSession}
        onDeleteSession={handleDeleteSession}
        onRenameSession={handleRenameSession}
      />

      <div className="flex-1 flex flex-col relative">
        <header className="p-4 border-b border-gray-800 flex items-center justify-between bg-gray-900/50 backdrop-blur">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-lg">Privacy-First Chatbot</h1>
              <div className="flex items-center gap-2 text-xs text-green-400">
                <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                Secure & Private
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleExport}
              className="p-2 hover:bg-gray-800 rounded-lg text-gray-400 hover:text-white transition-colors"
              title="Export Chat"
            >
              <Download size={20} />
            </button>

            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-400">Model:</span>
              <select
                value={selectedModel}
                onChange={(e) => handleModelChange(e.target.value)}
                className="bg-gray-800 text-white text-sm rounded-lg border border-gray-700 p-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {models.length === 0 && <option value="">Loading...</option>}
                {models.map(model => (
                  <option key={model} value={model}>{model}</option>
                ))}
              </select>
            </div>
          </div>
        </header>

        <ChatHistory messages={messages} />

        {/* Error Banner */}
        {error && (
          <div className="bg-red-500/10 border-t border-red-500/20 p-3 flex items-center justify-between backdrop-blur-sm">
            <div className="flex items-center gap-2 text-red-400 text-sm">
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
            <button
              onClick={handleRetry}
              className="px-3 py-1 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded text-sm transition-colors"
            >
              Retry
            </button>
          </div>
        )}

        {/* Progress Indicator */}
        {processingStatus !== 'idle' && (
          <div className="absolute inset-0 bg-black/20 backdrop-blur-sm flex items-center justify-center z-40 pointer-events-none">
            <div className="bg-gray-800 p-4 rounded-xl shadow-xl flex items-center gap-3 border border-gray-700">
              <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
              <span className="text-sm font-medium text-gray-200">
                {processingStatus === 'sanitizing' ? 'Sanitizing PII...' : 'Thinking...'}
              </span>
            </div>
          </div>
        )}

        <InputArea onSend={handleSend} disabled={isProcessing || !!error} />

        {showReview && (
          <ReviewBox
            originalText={originalText}
            sanitizedText={sanitizedText}
            warning={warning}
            onConfirm={handleConfirm}
            onCancel={() => setShowReview(false)}
          />
        )}
      </div>
    </div>
  )
}

export default App
