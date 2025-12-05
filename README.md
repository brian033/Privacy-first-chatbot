# 🛡️ Privacy-First Chatbot

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Electron](https://img.shields.io/badge/Electron-30.0.1-47848F?logo=electron)
![React](https://img.shields.io/badge/React-18.2.0-61DAFB?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5.2.2-3178C6?logo=typescript)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-4.1.17-06B6D4?logo=tailwindcss)

一個專注於隱私保護的本地 AI 聊天應用程式。結合了 **Electron** 的桌面體驗與 **Ollama** 的本地強大模型，確保您的對話數據永遠留在您的機器上。

## ✨ 主要功能

### 🔒 隱私優先 (Privacy First)
- **本地運行**：所有 AI 推理皆在本地通過 Ollama 進行，無需將數據發送至雲端。
- **PII 敏感資訊過濾**：內建隱私過濾器，在發送任何訊息給模型之前，自動檢測並隱藏個人身份資訊 (PII)。
- **審查模式**：在訊息發送前，您可以檢視並確認經過隱私處理的文本。

### 🤖 強大的本地智能
- **多模型支持**：無縫切換已安裝的 Ollama 模型 (如 Llama 3, Mistral, Gemma 等)。
- **離線可用**：無需網路連接即可進行對話 (需先下載模型)。

### 💬 完整的聊天體驗
- **多重對話管理**：創建、重命名和刪除多個聊天會話。
- **歷史記錄持久化**：自動保存您的聊天記錄，隨時回顧。
- **導出功能**：將重要的對話記錄導出保存。

## 🛠️ 技術棧

- **Frontend**: React, TypeScript, Tailwind CSS
- **Desktop Framework**: Electron
- **Build Tool**: Vite
- **AI Engine**: Ollama (Local LLM)
- **State Management**: React Hooks & Electron IPC

## 🚀 快速開始

### 前置要求

1. **Node.js**: 請確保已安裝 Node.js (建議 v18+)。
2. **Ollama**: 請至 [Ollama 官網](https://ollama.com/) 下載並安裝 Ollama。
   - 安裝後，請確保 Ollama 服務正在運行 (`ollama serve`)。
   - 下載至少一個模型，例如：`ollama pull llama3`。

### 安裝步驟

1. 克隆此專案：
   ```bash
   git clone <repository-url>
   cd privacy-first-chatbot
   ```

2. 安裝依賴：
   ```bash
   npm install
   ```

3. 啟動開發環境：
   ```bash
   npm run dev
   ```
   這將同時啟動 Vite 開發伺服器和 Electron 應用視窗。

### 構建生產版本

```bash
npm run build
```
構建後的應用程式將位於 `dist` 目錄中。

## 📖 使用指南

1. **選擇模型**：在右上角的下拉選單中選擇您想使用的 Ollama 模型。
2. **開始對話**：在下方輸入框輸入訊息。
3. **隱私檢查**：系統會自動掃描您的輸入。如果發現潛在的敏感資訊，將會彈出審查視窗供您確認。
4. **管理會話**：使用左側邊欄來切換不同的對話或創建新對話。

## 🤝 貢獻

歡迎提交 Pull Requests 或 Issues！讓我們一起讓這個專案變得更好。

---

<p align="center">Made with ❤️ for Privacy</p>
