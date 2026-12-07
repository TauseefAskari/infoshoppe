import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bot, MessageCircle, Send, X } from 'lucide-react';
import { chatbotQuestions, getChatbotReply } from './chatbotReplies';

export default function StoreChat({ categories = [] }) {
  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'assistant',
      text: 'Hi! Choose a question and I’ll point you to the information available on our website.',
      showMenu: true,
    },
  ]);
  const conversationRef = useRef(null);
  const inputRef = useRef(null);
  const toggleRef = useRef(null);

  useEffect(() => {
    conversationRef.current?.scrollTo({
      top: conversationRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [messages, isOpen]);

  useEffect(() => {
    if (isOpen) inputRef.current?.focus();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        toggleRef.current?.focus();
      }
    };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [isOpen]);

  const sendMessage = (message = draft) => {
    const text = message.trim();
    if (!text) return;

    setMessages((current) => [
      ...current,
      { id: current.length + 1, sender: 'user', text },
      { id: current.length + 2, sender: 'assistant', ...getChatbotReply(text, categories) },
    ]);
    setDraft('');
  };

  const returnToMainMenu = () => {
    setMessages((current) => [
      ...current,
      {
        id: current.length + 1,
        sender: 'assistant',
        text: 'What would you like to know?',
        showMenu: true,
      },
    ]);
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 sm:bottom-6 sm:right-6">
      {isOpen && (
        <section
          aria-label="Info Shoppee chat"
          className="mb-3 flex max-h-[min(34rem,calc(100dvh-6rem))] w-[min(22rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-xl"
        >
          <div className="flex items-center justify-between bg-ink px-4 py-3.5 text-white">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10">
                <Bot size={21} aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-semibold">Info Shoppee help</h2>
                <p className="mt-0.5 text-xs text-white/75">Here to help with your shopping</p>
              </div>
            </div>
            <button
              ref={toggleRef}
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close chat"
              className="flex h-10 w-10 items-center justify-center rounded-lg text-white/80 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>

          <div
            ref={conversationRef}
            role="log"
            aria-live="polite"
            aria-relevant="additions"
            className="min-h-36 flex-1 space-y-3 overflow-y-auto bg-surface/50 p-4"
          >
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                    message.sender === 'user'
                      ? 'rounded-br-md bg-brand text-white'
                      : 'rounded-bl-md border border-ink/10 bg-white text-ink'
                  }`}
                >
                  <p>{message.text}</p>
                  {message.actions?.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1.5">
                      {message.actions.map((action) => (
                        action.to ? (
                          <Link
                            key={action.label}
                            to={action.to}
                            onClick={() => setIsOpen(false)}
                            className="inline-flex font-semibold text-brand underline underline-offset-2 hover:text-brand-deep"
                          >
                            {action.label}
                          </Link>
                        ) : (
                          <a
                            key={action.label}
                            href={action.href}
                            target={action.external ? '_blank' : undefined}
                            rel={action.external ? 'noopener noreferrer' : undefined}
                            className="inline-flex font-semibold text-brand underline underline-offset-2 hover:text-brand-deep"
                          >
                            {action.label}
                          </a>
                        )
                      ))}
                    </div>
                  )}
                  {message.showMenu ? (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {chatbotQuestions.map((question) => (
                        <button
                          key={question}
                          type="button"
                          onClick={() => sendMessage(question)}
                          className="min-h-10 rounded-full border border-ink/15 bg-white px-3 text-left text-xs font-medium text-ink transition-colors hover:border-brand hover:text-brand"
                        >
                          {question}
                        </button>
                      ))}
                    </div>
                  ) : message.showMainMenuButton && (
                    <button
                      type="button"
                      onClick={returnToMainMenu}
                      className="mt-3 inline-flex min-h-10 items-center rounded-full border border-ink/15 bg-white px-3 text-xs font-semibold text-ink transition-colors hover:border-brand hover:text-brand"
                    >
                      Main menu
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              sendMessage();
            }}
            className="flex items-center gap-2 border-t border-ink/10 bg-white p-3"
          >
            <label htmlFor="store-chat-message" className="sr-only">Your message</label>
            <input
              ref={inputRef}
              id="store-chat-message"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Ask us a question"
              className="min-h-11 min-w-0 flex-1 rounded-lg border border-ink/15 px-3 text-sm text-ink placeholder:text-ink/55 focus:border-brand focus:outline-none"
            />
            <button
              type="submit"
              disabled={!draft.trim()}
              aria-label="Send message"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-brand text-white transition-colors hover:bg-brand-deep disabled:cursor-not-allowed disabled:bg-ink/15 disabled:text-ink/50"
            >
              <Send size={18} aria-hidden="true" />
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-label={isOpen ? 'Close chat' : 'Open Info Shoppee help chat'}
        aria-expanded={isOpen}
        className="ml-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand text-white shadow-lg transition-colors hover:bg-brand-deep focus-visible:outline-white"
      >
        {isOpen ? <X size={23} aria-hidden="true" /> : <MessageCircle size={23} aria-hidden="true" />}
      </button>
    </div>
  );
}
