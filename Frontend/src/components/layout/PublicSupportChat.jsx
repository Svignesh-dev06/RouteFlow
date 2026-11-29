import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { getSupportReply } from '../../data/faqs';

const QUICK_QUESTIONS = [
  'How do I book a shipment?',
  'How do I track a shipment?',
  'How can I join as a provider?',
];

export default function PublicSupportChat() {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      sender: 'assistant',
      text: 'Hi! I can help with RouteFlow bookings, tracking, provider onboarding, and account questions.',
    },
  ]);
  const nextMessageId = useRef(0);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const replyTimerRef = useRef(null);

  useEffect(() => {
    if (isOpen) messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [isOpen, isTyping, messages]);

  useEffect(() => () => window.clearTimeout(replyTimerRef.current), []);

  const sendQuestion = (question) => {
    const text = question.trim();
    if (!text || isTyping) return;

    nextMessageId.current += 1;
    const userId = `user-${nextMessageId.current}`;
    nextMessageId.current += 1;
    const assistantId = `assistant-${nextMessageId.current}`;

    setMessages((current) => [...current, { id: userId, sender: 'user', text }]);
    setInput('');
    setIsTyping(true);
    replyTimerRef.current = window.setTimeout(() => {
      setMessages((current) => [...current, {
        id: assistantId,
        sender: 'assistant',
        text: getSupportReply(text),
      }]);
      setIsTyping(false);
      inputRef.current?.focus();
    }, 700);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    sendQuestion(input);
  };

  return (
    <div className="public-support-chat">
      {isOpen && (
        <section className="support-chat-panel" id="routeflow-support-chat" role="dialog" aria-labelledby="support-chat-title">
          <header className="support-chat-header">
            <span className="support-chat-avatar"><i className="bi bi-headset" /></span>
            <div className="flex-grow-1">
              <h2 id="support-chat-title">RouteFlow Support</h2>
              <span><i className="bi bi-circle-fill" /> FAQ assistant</span>
            </div>
            <button type="button" onClick={() => setIsOpen(false)} aria-label="Close support chat">
              <i className="bi bi-x-lg" />
            </button>
          </header>

          <div className="support-chat-messages" role="log" aria-live="polite" aria-relevant="additions">
            {messages.map((message) => (
              <div className={`support-chat-message ${message.sender}`} key={message.id}>
                {message.text}
              </div>
            ))}
            {isTyping && (
              <div className="support-chat-message assistant support-chat-typing" role="status" aria-label="RouteFlow is typing">
                <span />
                <span />
                <span />
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {messages.length === 1 && !isTyping && (
            <div className="support-chat-suggestions" aria-label="Suggested questions">
              {QUICK_QUESTIONS.map((question) => (
                <button type="button" key={question} onClick={() => sendQuestion(question)}>
                  {question}
                </button>
              ))}
            </div>
          )}

          <div className="support-chat-footer">
            <div className="support-chat-links">
              <Link to="/faq" onClick={() => setIsOpen(false)}>Browse all FAQs</Link>
              <a href="mailto:support@routeflow.io">Email support</a>
            </div>
            <p>Answers come from the help library and stay in this browser. Don’t enter passwords or payment details.</p>
            <form onSubmit={handleSubmit}>
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                maxLength={500}
                placeholder="Ask a RouteFlow question..."
                aria-label="Ask RouteFlow support"
              />
              <button type="submit" disabled={!input.trim() || isTyping} aria-label="Send message">
                <i className="bi bi-arrow-up" />
              </button>
            </form>
          </div>
        </section>
      )}

      <button
        className="support-chat-launcher"
        type="button"
        onClick={() => {
          setIsOpen((open) => !open);
          if (!isOpen) window.setTimeout(() => inputRef.current?.focus(), 0);
        }}
        aria-label={isOpen ? 'Close support chat' : 'Open RouteFlow support chat'}
        aria-expanded={isOpen}
        aria-controls="routeflow-support-chat"
      >
        <i className={`bi ${isOpen ? 'bi-x-lg' : 'bi-chat-dots-fill'}`} aria-hidden="true" />
      </button>
    </div>
  );
}
