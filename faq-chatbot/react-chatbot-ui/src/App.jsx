import React, { useState, useEffect, useRef } from 'react';

// --- 1. FAQ DATA ---
const faqData = [
  { question: "How do I reset my smart thermostat?", answer: "To reset your thermostat, press and hold the main screen for 10 seconds until it reboots." },
  { question: "How can I connect the device to Wi-Fi?", answer: "Go to Settings > Network on the device, select your Wi-Fi network, and enter the password using the companion app." },
  { question: "What is the warranty period for this product?", answer: "Our smart thermostats come with a standard 2-year limited warranty from the date of purchase." },
  { question: "How do I change the battery?", answer: "Pull the device off the wall plate and insert two new AA alkaline batteries into the back compartment." },
  { question: "Can I control it when I am not at home?", answer: "Yes, you can control the thermostat remotely using our mobile app, provided the thermostat is connected to your home Wi-Fi." },
  { question: "Why is the screen blank or unresponsive?", answer: "A blank screen usually means the batteries are dead or the device is not receiving power from the HVAC system. Try replacing the batteries." },
  { question: "Does it work with Alexa or Google Assistant?", answer: "Yes, it is fully compatible with both Amazon Alexa and Google Assistant. You can link them via the respective apps." }
];

// --- 2. CUSTOM BROWSER-BASED NLP ENGINE ---
const STOPWORDS = new Set(['the', 'is', 'in', 'at', 'of', 'on', 'and', 'a', 'to', 'for', 'it', 'with', 'as', 'this', 'that', 'how', 'do', 'i', 'can', 'you', 'my', 'what', 'why', 'does', 'when', 'or']);

const preprocess = (text) => {
  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, '')
    .split(/\s+/)
    .filter(word => word.length > 0 && !STOPWORDS.has(word));
};

const buildTfIdfModel = (faqs) => {
  const processedDocs = faqs.map(faq => preprocess(faq.question));
  const docCount = processedDocs.length;
  
  const df = {};
  processedDocs.forEach(tokens => {
    const uniqueTokens = new Set(tokens);
    uniqueTokens.forEach(t => df[t] = (df[t] || 0) + 1);
  });

  const idf = {};
  for (const term in df) {
    idf[term] = Math.log(docCount / (1 + df[term]));
  }

  const getVector = (tokens) => {
    const vec = {};
    const tf = {};
    tokens.forEach(t => tf[t] = (tf[t] || 0) + 1);
    
    for (const term in tf) {
      if (idf[term] !== undefined) {
        vec[term] = (tf[term] / tokens.length) * idf[term];
      }
    }
    return vec;
  };

  const faqVectors = processedDocs.map(getVector);
  return { getVector, faqVectors };
};

const cosineSimilarity = (vec1, vec2) => {
  const intersection = Object.keys(vec1).filter(k => vec2[k]);
  let dotProduct = 0;
  for (const key of intersection) {
    dotProduct += vec1[key] * vec2[key];
  }

  const mag1 = Math.sqrt(Object.values(vec1).reduce((sum, val) => sum + val ** 2, 0));
  const mag2 = Math.sqrt(Object.values(vec2).reduce((sum, val) => sum + val ** 2, 0));

  if (mag1 === 0 || mag2 === 0) return 0;
  return dotProduct / (mag1 * mag2);
};

const { getVector, faqVectors } = buildTfIdfModel(faqData);

// --- 3. MAIN APP COMPONENT ---
export default function App() {
  const [messages, setMessages] = useState([
    { sender: 'bot', text: 'Hi! Ask me anything about your Smart Thermostat.' }
  ]);
  const [input, setInput] = useState('');
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };
  useEffect(() => scrollToBottom(), [messages]);

  const handleSend = (e) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMsg = input.trim();
    setMessages(prev => [...prev, { sender: 'user', text: userMsg }]);
    setInput('');

    const userTokens = preprocess(userMsg);
    const userVector = getVector(userTokens);

    let bestScore = -1;
    let bestIndex = -1;

    faqVectors.forEach((faqVec, idx) => {
      const score = cosineSimilarity(userVector, faqVec);
      if (score > bestScore) {
        bestScore = score;
        bestIndex = idx;
      }
    });

    setTimeout(() => {
      if (bestScore > 0.05 && bestIndex !== -1) {
        setMessages(prev => [...prev, { sender: 'bot', text: faqData[bestIndex].answer }]);
      } else {
        setMessages(prev => [...prev, { sender: 'bot', text: "I'm sorry, I couldn't find an answer to that. Could you rephrase your question?" }]);
      }
    }, 500);
  };

  return (
    <div className="chatbot-wrapper">
      {/* FOOLPROOF CSS INJECTION:
        Yeh CSS block aapke computer par chal rahe default Vite templates aur dark modes 
        ko completely khatam kar dega aur design ko bilkul perfect standard layout dega.
      */}
      <style>{`
        /* Reset default Vite & HTML centering/dark theme styles */
        body, #root {
          margin: 0 !important;
          padding: 0 !important;
          width: 100vw !important;
          height: 100vh !important;
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
          background-color: #f1f5f9 !important; /* Soft Slate background */
          color: #334155 !important;
          font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif !important;
        }

        /* App container */
        .chatbot-wrapper {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 100vw;
          height: 100vh;
          background-color: #f1f5f9;
        }

        .chat-container {
          width: 100%;
          max-width: 400px;
          height: 600px;
          background-color: #ffffff;
          border-radius: 16px;
          box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1);
          display: flex;
          flex-direction: column;
          overflow: hidden;
          border: 1px solid #e2e8f0;
        }

        /* Header design */
        .chat-header {
          background-color: #2563eb;
          padding: 16px;
          display: flex;
          align-items: center;
          color: #ffffff;
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
          z-index: 10;
        }

        .header-avatar {
          width: 40px;
          height: 40px;
          background-color: #ffffff;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-right: 12px;
        }

        .header-avatar svg {
          color: #2563eb;
          width: 24px;
          height: 24px;
        }

        .header-info h1 {
          font-size: 16px;
          font-weight: 700;
          margin: 0;
          color: #ffffff;
        }

        .header-status {
          font-size: 11px;
          color: #bfdbfe;
          display: flex;
          align-items: center;
          margin-top: 2px;
        }

        .status-dot {
          width: 8px;
          height: 8px;
          background-color: #4ade80;
          border-radius: 50%;
          display: inline-block;
          margin-right: 6px;
        }

        /* Chat messages body */
        .chat-body {
          flex: 1;
          overflow-y: auto;
          padding: 16px;
          background-color: #f8fafc;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .message-row {
          display: flex;
          width: 100%;
        }

        .row-user {
          justify-content: flex-end;
        }

        .row-bot {
          justify-content: flex-start;
          gap: 8px;
        }

        .bot-avatar {
          width: 32px;
          height: 32px;
          background-color: #dbeafe;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .bot-avatar svg {
          color: #2563eb;
          width: 16px;
          height: 16px;
        }

        .message-bubble {
          max-width: 75%;
          padding: 12px 16px;
          border-radius: 16px;
          font-size: 14px;
          line-height: 1.5;
          box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
        }

        .bubble-user {
          background-color: #2563eb;
          color: #ffffff;
          border-top-right-radius: 0px;
        }

        .bubble-bot {
          background-color: #ffffff;
          color: #334155;
          border-top-left-radius: 0px;
          border: 1px solid #e2e8f0;
        }

        /* Quick Suggestions section */
        .suggestions-bar {
          padding: 8px 16px 12px 16px;
          background-color: #f8fafc;
          border-top: 1px solid #f1f5f9;
          display: flex;
          gap: 8px;
          overflow-x: auto;
          white-space: nowrap;
        }

        /* Hide scrollbar for suggestions */
        .suggestions-bar::-webkit-scrollbar {
          display: none;
        }

        .suggestion-chip {
          background-color: #ffffff;
          border: 1px solid #cbd5e1;
          color: #475569;
          padding: 6px 12px;
          border-radius: 9999px;
          font-size: 12px;
          cursor: pointer;
          transition: all 0.2s ease;
          outline: none;
        }

        .suggestion-chip:hover {
          background-color: #f1f5f9;
          border-color: #94a3b8;
        }

        /* Input Form area */
        .chat-input-form {
          padding: 12px;
          background-color: #ffffff;
          border-top: 1px solid #e2e8f0;
          display: flex;
          gap: 8px;
          align-items: center;
        }

        .chat-input {
          flex: 1;
          padding: 10px 16px;
          border: 1px solid #cbd5e1;
          border-radius: 9999px;
          font-size: 14px;
          outline: none;
          background-color: #ffffff;
          color: #334155;
          transition: border-color 0.2s ease;
        }

        .chat-input:focus {
          border-color: #2563eb;
        }

        .send-button {
          width: 40px;
          height: 40px;
          background-color: #2563eb;
          color: #ffffff;
          border: none;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: background-color 0.2s ease;
          outline: none;
        }

        .send-button:hover:not(:disabled) {
          background-color: #1d4ed8;
        }

        .send-button:disabled {
          background-color: #cbd5e1;
          cursor: not-allowed;
        }

        .send-button svg {
          width: 18px;
          height: 18px;
          margin-left: 2px;
        }
      `}</style>

      <div className="chat-container">
        {/* Header */}
        <div className="chat-header">
          <div className="header-avatar">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          </div>
          <div className="header-info">
            <h1>Smart Support</h1>
            <span className="header-status">
              <span className="status-dot"></span> Online
            </span>
          </div>
        </div>

        {/* Chat Area */}
        <div className="chat-body">
          {messages.map((msg, idx) => (
            <div key={idx} className={`message-row ${msg.sender === 'user' ? 'row-user' : 'row-bot'}`}>
              {msg.sender === 'bot' && (
                <div className="bot-avatar">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
              )}
              <div className={`message-bubble ${msg.sender === 'user' ? 'bubble-user' : 'bubble-bot'}`}>
                {msg.text}
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        {/* Suggested Chips */}
        <div className="suggestions-bar">
          <button type="button" className="suggestion-chip" onClick={() => setInput("Warranty period")}>Warranty?</button>
          <button type="button" className="suggestion-chip" onClick={() => setInput("Connect Wi-Fi")}>Wi-Fi Setup</button>
          <button type="button" className="suggestion-chip" onClick={() => setInput("Change battery")}>Battery</button>
        </div>

        {/* Input Form */}
        <form onSubmit={handleSend} className="chat-input-form">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your question..."
            className="chat-input"
          />
          <button 
            type="submit" 
            disabled={!input.trim()}
            className="send-button"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </form>
      </div>
    </div>
  );
}