import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import './ChatbotWidget.css';

const ChatbotWidget = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([
    { 
      sender: 'bot', 
      text: 'Hello! I am your Smart E-Waste Disposal Assistant. How can I help you safely recycle or dispose of your electronics today?' 
    }
  ]);
  const [suggestedQuestions, setSuggestedQuestions] = useState([]);
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);

  // Fetch suggested questions on load
  useEffect(() => {
    fetchSuggestedQuestions();
  }, []);

  // Scroll to bottom on new message
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isTyping]);

  const fetchSuggestedQuestions = async () => {
    try {
      const res = await axios.get('/api/chatbot/suggested');
      setSuggestedQuestions(res.data.suggestedQuestions);
    } catch (err) {
      // Fallback local questions
      setSuggestedQuestions([
        "How do I safely dispose of batteries?",
        "Where is the nearest collection center?",
        "What is the laptop recycling process?"
      ]);
    }
  };

  const handleSendMessage = async (textToSend) => {
    const text = textToSend || message;
    if (!text.trim()) return;

    // Add user message
    const userMsg = { sender: 'user', text };
    setMessages(prev => [...prev, userMsg]);
    setMessage('');
    setIsTyping(true);

    try {
      // Map message history to send to backend (excluding initial message)
      const chatHistory = messages.slice(1).map(m => ({
        sender: m.sender,
        text: m.text
      }));

      const res = await axios.post('/api/chatbot', {
        message: text,
        history: chatHistory
      });

      setMessages(prev => [...prev, { sender: 'bot', text: res.data.reply }]);
      if (res.data.suggestedQuestions) {
        setSuggestedQuestions(res.data.suggestedQuestions);
      }
    } catch (err) {
      console.error(err);
      setMessages(prev => [...prev, { 
        sender: 'bot', 
        text: 'Sorry, I am facing a connection issue right now. Please bring your items to the nearest collection center or try again later.' 
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSendMessage();
    }
  };

  return (
    <div className="chatbot-widget-container">
      {/* Floating Button */}
      {!isOpen && (
        <button className="chatbot-float-btn" onClick={() => setIsOpen(true)}>
          <span className="chat-icon">💬</span>
          <span className="chat-btn-text">E-Waste AI Helper</span>
        </button>
      )}

      {/* Chat window */}
      {isOpen && (
        <div className="chatbot-window animate-slideUp">
          <div className="chatbot-header">
            <div className="chatbot-avatar">
              <span className="avatar-icon">♻️</span>
              <div>
                <h4>E-Waste Assistant</h4>
                <span className="online-indicator">Online</span>
              </div>
            </div>
            <button className="close-chat-btn" onClick={() => setIsOpen(false)}>✕</button>
          </div>

          <div className="chatbot-messages-container">
            {messages.map((msg, idx) => (
              <div key={idx} className={`chat-bubble-wrapper ${msg.sender}-wrapper`}>
                <div className={`chat-bubble ${msg.sender}-bubble`}>
                  {msg.text}
                </div>
              </div>
            ))}
            
            {isTyping && (
              <div className="chat-bubble-wrapper bot-wrapper">
                <div className="chat-bubble bot-bubble typing-bubble">
                  <span className="typing-dot"></span>
                  <span className="typing-dot"></span>
                  <span className="typing-dot"></span>
                </div>
              </div>
            )}
            
            <div ref={messagesEndRef} />
          </div>

          {/* Suggested Questions */}
          {suggestedQuestions.length > 0 && (
            <div className="suggested-questions-container">
              {suggestedQuestions.map((q, idx) => (
                <button 
                  key={idx} 
                  className="suggested-q-btn" 
                  onClick={() => handleSendMessage(q)}
                >
                  {q}
                </button>
              ))}
            </div>
          )}

          <div className="chatbot-input-container">
            <input
              type="text"
              placeholder="Ask about disposal, recycling..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyPress={handleKeyPress}
            />
            <button className="send-msg-btn" onClick={() => handleSendMessage()}>
              ➔
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ChatbotWidget;
