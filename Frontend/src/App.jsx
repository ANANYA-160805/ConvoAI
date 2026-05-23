import { useState, useRef, useEffect } from 'react'
import { io } from "socket.io-client";
import './App.css'

function App() {
  const [socket, setSocket] = useState(null);
  const [conversationHistory, setConversationHistory] = useState([])
  const [inputValue, setInputValue] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const messagesEndRef = useRef(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [conversationHistory, isLoading])

  const handleSendMessage = async () => {
    if (inputValue.trim() === '' || isLoading) return

    const userMessage = {
      id: Date.now(),
      text: inputValue,
      sender: 'user',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }

    const updatedHistory = [...conversationHistory, userMessage]
    setConversationHistory(updatedHistory)
    setInputValue('')
    setIsLoading(true)

    // Build messages array for the API (only user/assistant roles)
    const apiMessages = updatedHistory.map((msg) => ({
      role: msg.sender === 'user' ? 'user' : 'assistant',
      content: msg.text
    }))

    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 1000,
          messages: apiMessages
        })
      })

      const data = await response.json()
      const replyText = data.content
        ?.filter((block) => block.type === 'text')
        .map((block) => block.text)
        .join('\n') || 'Sorry, I could not generate a response.'

      const botMessage = {
        id: Date.now() + 1,
        text: replyText,
        sender: 'bot',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }

      setConversationHistory((prev) => [...prev, botMessage])
    } catch (err) {
      const errorMessage = {
        id: Date.now() + 1,
        text: 'Something went wrong. Please try again.',
        sender: 'bot',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
      setConversationHistory((prev) => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  useEffect(() => {
      let socketInstance = io('https://api.anthropic.com');
      setSocket(socketInstance);
  },[]); 

  return (
    <div className="chat-container">
     <div className="chat-header">
  <div className="chat-header-avatar">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 2a7 7 0 0 1 7 7c0 4-3 6-4 7H9c-1-1-4-3-4-7a7 7 0 0 1 7-7z"/><line x1="9" y1="21" x2="15" y2="21"/><line x1="12" y1="21" x2="12" y2="17"/></svg>
  </div>
  <div className="chat-header-info">
    <h1>ConvoAI</h1>
    <span className="chat-header-status">Online</span>
  </div>
</div>

      <div className="messages-container">
        {conversationHistory.length === 0 ? (
          <div className="empty-state">
            <p>Start a conversation! Type a message and click Send.</p>
          </div>
        ) : (
          conversationHistory.map((message) => (
            <div key={message.id} className={`message-wrapper ${message.sender}`}>
  {message.sender === 'bot' && (
    <div className="bot-avatar">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="7" r="3"/>
      </svg>
    </div>
  )}
  <div className={`message ${message.sender}`}>
    <p style={{ whiteSpace: 'pre-wrap' }}>{message.text}</p>
    <span className="message-time">{message.timestamp}</span>
  </div>
</div>
          ))
        )}

        {isLoading && (
          <div className="message-wrapper bot">
            <div className="message bot">
              <p className="typing-indicator">
                <span>●</span><span>●</span><span>●</span>
              </p>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <div className="input-container">
        <textarea
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="Type your message here..."
          className="message-input"
          rows="3"
          disabled={isLoading}
        />
       <button onClick={handleSendMessage} className="send-button" disabled={isLoading}>
  {isLoading ? '…' : '↑'}
</button>
      </div>
    </div>
  )
}

export default App