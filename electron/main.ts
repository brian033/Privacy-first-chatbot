import { app, BrowserWindow, ipcMain, dialog } from 'electron'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import dotenv from 'dotenv'
import { checkOllamaConnection, sanitizeText, getModels } from './ollama'
import { getChatCompletion } from './openai'
import store from './store'

dotenv.config()

const require = createRequire(import.meta.url)
const __dirname = path.dirname(fileURLToPath(import.meta.url))

// The built directory structure
//
// ├─┬─┬ dist
// │ │ └── index.html
// │ │
// │ ├─┬ dist-electron
// │ │ ├── main.js
// │ │ └── preload.mjs
// │
process.env.APP_ROOT = path.join(__dirname, '..')

// 🚧 Use ['ENV_NAME'] avoid vite:define plugin - Vite@2.x
export const VITE_DEV_SERVER_URL = process.env['VITE_DEV_SERVER_URL']
export const MAIN_DIST = path.join(process.env.APP_ROOT, 'dist-electron')
export const RENDERER_DIST = path.join(process.env.APP_ROOT, 'dist')

process.env.VITE_PUBLIC = VITE_DEV_SERVER_URL ? path.join(process.env.APP_ROOT, 'public') : RENDERER_DIST

let win: BrowserWindow | null

function createWindow() {
  win = new BrowserWindow({
    icon: path.join(process.env.VITE_PUBLIC, 'electron-vite.svg'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.mjs'),
    },
  })

  // Test active push message to Renderer-process.
  win.webContents.on('did-finish-load', () => {
    win?.webContents.send('main-process-message', (new Date).toLocaleString())
  })

  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL)
  } else {
    // win.loadFile('dist/index.html')
    win.loadFile(path.join(RENDERER_DIST, 'index.html'))
  }
}

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
    win = null
  }
})

app.on('activate', () => {
  // On OS X it's common to re-create a window in the app when the
  // dock icon is clicked and there are no other windows open.
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow()
  }
})

app.whenReady().then(() => {
  ipcMain.handle('check-ollama', async () => {
    return await checkOllamaConnection()
  })

  ipcMain.handle('get-ollama-models', async () => {
    return await getModels()
  })

  ipcMain.handle('sanitize-text', async (_, text: string, model?: string) => {
    return await sanitizeText(text, model)
  })

  ipcMain.handle('chat-completion', async (_, history) => {
    return await getChatCompletion(history)
  })

  ipcMain.handle('get-chat-history', () => {
    const currentSessionId = store.get('currentSessionId')
    if (!currentSessionId) return []
    const sessions = store.get('sessions')
    return sessions[currentSessionId]?.messages || []
  })

  ipcMain.handle('save-message', (_, message) => {
    const currentSessionId = store.get('currentSessionId')
    if (!currentSessionId) return false

    const sessions = store.get('sessions')
    const session = sessions[currentSessionId]
    if (session) {
      session.messages.push(message)
      store.set('sessions', sessions)
      return true
    }
    return false
  })

  ipcMain.handle('get-sessions', () => {
    return store.get('sessions')
  })

  ipcMain.handle('create-session', () => {
    const id = Date.now().toString()
    const now = new Date()
    const title = `${now.getFullYear()}/${(now.getMonth()+1).toString().padStart(2, '0')}/${now.getDate().toString().padStart(2, '0')} ${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`

    const newSession = {
      id,
      title,
      messages: [],
      createdAt: Date.now()
    }
    const sessions = store.get('sessions')
    sessions[id] = newSession
    store.set('sessions', sessions)
    store.set('currentSessionId', id)
    return id
  })

  ipcMain.handle('switch-session', (_, sessionId: string) => {
    store.set('currentSessionId', sessionId)
    return true
  })

  ipcMain.handle('delete-session', (_, sessionId: string) => {
    const sessions = store.get('sessions')
    delete sessions[sessionId]
    store.set('sessions', sessions)

    const currentSessionId = store.get('currentSessionId')
    if (currentSessionId === sessionId) {
      store.set('currentSessionId', null)
    }
    return true
  })

  ipcMain.handle('rename-session', (_, sessionId: string, newTitle: string) => {
    const sessions = store.get('sessions')
    if (sessions[sessionId]) {
      sessions[sessionId].title = newTitle
      store.set('sessions', sessions)
      return true
    }
    return false
  })

  ipcMain.handle('get-current-session-id', () => {
    return store.get('currentSessionId')
  })

  ipcMain.handle('export-chat', async () => {
    const currentSessionId = store.get('currentSessionId')
    if (!currentSessionId) return false

    const sessions = store.get('sessions')
    const session = sessions[currentSessionId]
    if (!session || session.messages.length === 0) return false

    const { canceled, filePath } = await dialog.showSaveDialog({
      title: 'Export Chat History',
      defaultPath: `chat-export-${session.id}.txt`,
      filters: [{ name: 'Text Files', extensions: ['txt'] }]
    })

    if (canceled || !filePath) return false

    const content = session.messages.map(m => {
      const role = m.role === 'user' ? 'User (Sanitized)' : 'AI Assistant'
      return `[${new Date(m.timestamp).toLocaleString()}] ${role}:\n${m.content}\n`
    }).join('\n' + '-'.repeat(40) + '\n\n')

    try {
      const fs = require('fs')
      fs.writeFileSync(filePath, content, 'utf-8')
      return true
    } catch (error) {
      console.error('Export failed:', error)
      return false
    }
  })

  ipcMain.handle('get-selected-model', () => {
    return store.get('selectedModel')
  })

  ipcMain.handle('set-selected-model', (_, model: string) => {
    store.set('selectedModel', model)
    return true
  })

  createWindow()
})
