//Need to create a Customer Support Assistant for a Bank
//UI should include Input box,Send button and Message display as user versus assistant
//Need to create generateContent function from Gemini API use https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent using Axios , create in a separate file and bind to the mainPage.jsx
//Need prompt design for a safe and non-sensitive condition, Avoid giving financial advice blendly
//Use state management and store chat histoy
//Need to add error handling condition for  generateContent function if the response returns 401,404,403 ,429 and empty response
//Add these Sample Inputs “Why did I get charged ATM fee?”,“Explain my last transaction”,“My card got blocked, what to do?”,“I see unknown debit”
//Need UI enhancement like loading indicatior(e.g Thinking...),Disable button while API call and Auto-scroll messages.make the UI colorful and attractive using CSS , and ensure it's responsive for different screen sizes.
//can you include clear button also , if user wants to clear their chat?
import { useState, useRef, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import { generateContent } from "./geminiService";
import "./mainPage.css";

const SAMPLE_INPUTS = [
  "Why did I get charged ATM fee?",
  "Explain my last transaction",
  "My card got blocked, what to do?",
  "I see unknown debit",
];

function getTime() {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function MainPage() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  function clearChat() {
    if (isLoading) return;
    setMessages([]);
    setInput("");
  }

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height =
        Math.min(textareaRef.current.scrollHeight, 130) + "px";
    }
  }, [input]);

  async function sendMessage(text) {
    const userText = (text || input).trim();
    if (!userText || isLoading) return;

    const userMsg = { role: "user", text: userText, time: getTime() };
    const updatedHistory = [...messages, userMsg];

    setMessages(updatedHistory);
    setInput("");
    setIsLoading(true);

    try {
      const replyText = await generateContent(messages, userText);
      setMessages([
        ...updatedHistory,
        { role: "assistant", text: replyText, time: getTime() },
      ]);
    } catch (err) {
      setMessages([
        ...updatedHistory,
        {
          role: "assistant",
          text: `⚠️ ${err.message}`,
          time: getTime(),
          isError: true,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  }

  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  return (
    <div className="chat-page">
      <header className="chat-header">
        <div className="chat-header-icon">🏦</div>
        <div className="chat-header-info">
          <h1>SecureBank Support</h1>
          <p>
            <span className="online-dot" />
            AI Assistant &nbsp;·&nbsp; Available 24/7
          </p>
        </div>
        {messages.length > 0 && (
          <button
            className="clear-button"
            onClick={clearChat}
            disabled={isLoading}
            title="Clear chat history"
          >
            🗑️ Clear
          </button>
        )}
      </header>

      <div className="chat-container">
        <div className="sample-prompts">
          <p>Quick questions</p>
          <div className="sample-prompts-grid">
            {SAMPLE_INPUTS.map((q) => (
              <button
                key={q}
                className="sample-chip"
                disabled={isLoading}
                onClick={() => sendMessage(q)}
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        <div className="messages-area">
          {messages.length === 0 && (
            <div className="welcome-message">
              <div className="welcome-icon">💬</div>
              <h2>How can I help you today?</h2>
              <p>
                Ask me anything about your account, cards, transactions, or
                banking services. I&apos;m here to help!
              </p>
            </div>
          )}

          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`message-row ${msg.role === "user" ? "user" : "assistant"}`}
            >
              <div
                className={`avatar ${
                  msg.role === "user" ? "user-avatar" : "bot-avatar"
                }`}
              >
                {msg.role === "user" ? "👤" : "🤖"}
              </div>
              <div
                className={`bubble ${
                  msg.role === "user"
                    ? "user-bubble"
                    : msg.isError
                    ? "error-bubble"
                    : "bot-bubble"
                }`}
              >
                {msg.role === "assistant" && !msg.isError ? (
                  <ReactMarkdown>{msg.text}</ReactMarkdown>
                ) : (
                  msg.text
                )}
                <span className="bubble-timestamp">{msg.time}</span>
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="thinking-row">
              <div className="avatar bot-avatar">🤖</div>
              <div className="thinking-bubble">
                <div className="dot-flashing">
                  <div />
                  <div />
                  <div />
                </div>
                <span>Thinking…</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        <div className="input-area">
          <div className="input-wrapper">
            <textarea
              ref={textareaRef}
              className="message-input"
              placeholder="Type your banking query… (Shift+Enter for new line)"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isLoading}
              rows={1}
            />
          </div>
          <button
            className="send-button"
            onClick={() => sendMessage()}
            disabled={isLoading || !input.trim()}
            title="Send message"
          >
            ➤
          </button>
        </div>
      </div>

      <footer className="chat-footer">
        🔒 SecureBank — Never share your PIN, OTP, or password with anyone.
      </footer>
    </div>
  );
}
