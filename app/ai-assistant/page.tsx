"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";

import { useRouter } from "next/navigation";

import {
  Activity,
  ArrowLeft,
  Bot,
  Check,
  ChevronRight,
  Clock3,
  MessageSquare,
  Plus,
  Send,
  Sparkles,
  Trash2,
  TrendingUp,
  Users,
  Wallet,
  X,
  Zap,
} from "lucide-react";

type Conversation = {
  id: string;
  title: string;
  summary: string | null;
  created_at: string;
  updated_at: string;
  last_message_at: string;
};

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
};

const suggestions = [
  {
    icon: TrendingUp,
    title: "Revenue analysis",
    question: "Analyze my gym's revenue performance and identify important trends.",
  },
  {
    icon: Users,
    title: "Membership health",
    question: "Analyze my current membership situation and identify potential risks.",
  },
  {
    icon: Activity,
    title: "Attendance insights",
    question: "Analyze today's attendance and explain what it tells us about member engagement.",
  },
  {
    icon: Wallet,
    title: "Payment collection",
    question: "Analyze pending and failed payments and suggest ways to improve collections.",
  },
];

export default function AIAssistantPage() {
  const router = useRouter();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversation, setActiveConversation] =
    useState<Conversation | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [question, setQuestion] = useState("");

  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [sending, setSending] = useState(false);

  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, sending, scrollToBottom]);

  const loadConversations = useCallback(async () => {
    const response = await fetch(
      "/api/ai/assistant/conversations",
      {
        method: "GET",
        cache: "no-store",
      }
    );

    const data = await response.json();

    if (response.status === 401 || response.status === 403) {
      router.replace("/login");
      return [];
    }

    if (!response.ok) {
      throw new Error(
        data.error || "Unable to load conversations."
      );
    }

    return (data.conversations ?? []) as Conversation[];
  }, [router]);

  const loadConversation = useCallback(
    async (conversationId: string) => {
      setError("");

      const response = await fetch(
        `/api/ai/assistant/conversations/${conversationId}`,
        {
          method: "GET",
          cache: "no-store",
        }
      );

      const data = await response.json();

      if (response.status === 401 || response.status === 403) {
        router.replace("/login");
        return;
      }

      if (!response.ok) {
        throw new Error(
          data.error || "Unable to load this conversation."
        );
      }

      setActiveConversation(data.conversation);
      setMessages(data.messages ?? []);
    },
    [router]
  );

  useEffect(() => {
    let cancelled = false;

    async function initialize() {
      try {
        const data = await loadConversations();

        if (!cancelled) {
          setConversations(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to initialize AI Assistant."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    initialize();

    return () => {
      cancelled = true;
    };
  }, [loadConversations]);

  async function createConversation() {
    if (creating) return;

    setCreating(true);
    setError("");

    try {
      const response = await fetch(
        "/api/ai/assistant/conversations",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            title: "New conversation",
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Unable to create conversation."
        );
      }

      const conversation = data.conversation as Conversation;

      setConversations((previous) => [
        conversation,
        ...previous,
      ]);

      setActiveConversation(conversation);
      setMessages([]);
      setQuestion("");

      setTimeout(() => textareaRef.current?.focus(), 100);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to create conversation."
      );
    } finally {
      setCreating(false);
    }
  }

  async function selectConversation(conversation: Conversation) {
    if (sending) return;

    try {
      await loadConversation(conversation.id);
      setSidebarOpen(false);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load conversation."
      );
    }
  }

  async function deleteConversation(
    conversationId: string,
    event: React.MouseEvent
  ) {
    event.stopPropagation();

    const confirmed = window.confirm(
      "Delete this conversation and all its messages?"
    );

    if (!confirmed) return;

    setError("");

    try {
      const response = await fetch(
        `/api/ai/assistant/conversations/${conversationId}`,
        {
          method: "DELETE",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Unable to delete conversation."
        );
      }

      const remaining = conversations.filter(
        (item) => item.id !== conversationId
      );

      setConversations(remaining);

      if (activeConversation?.id === conversationId) {
        setActiveConversation(null);
        setMessages([]);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to delete conversation."
      );
    }
  }

  async function sendMessage(
    event?: FormEvent<HTMLFormElement>
  ) {
    event?.preventDefault();

    const safeQuestion = question.trim();

    if (!safeQuestion || sending) return;

    if (safeQuestion.length < 3 || safeQuestion.length > 1000) {
      setError("Your message must contain 3–1000 characters.");
      return;
    }

    setError("");
    setQuestion("");
    setSending(true);

    const optimisticMessage: ChatMessage = {
      id: `temporary-${Date.now()}`,
      role: "user",
      content: safeQuestion,
      created_at: new Date().toISOString(),
    };

    setMessages((previous) => [
      ...previous,
      optimisticMessage,
    ]);

    try {
      let conversation = activeConversation;

      if (!conversation) {
        const createResponse = await fetch(
          "/api/ai/assistant/conversations",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              title: "New conversation",
            }),
          }
        );

        const createData = await createResponse.json();

        if (!createResponse.ok) {
          throw new Error(
            createData.error || "Unable to create conversation."
          );
        }

        conversation = createData.conversation as Conversation;

        setActiveConversation(conversation);

        setConversations((previous) => [
          conversation!,
          ...previous,
        ]);
      }

      const response = await fetch("/api/ai/assistant", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          conversationId: conversation.id,
          question: safeQuestion,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error ||
            "Unable to generate an AI response."
        );
      }

      const assistantMessage: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: data.answer,
        created_at: new Date().toISOString(),
      };

      setMessages((previous) => [
        ...previous.filter(
          (message) => message.id !== optimisticMessage.id
        ),
        {
          ...optimisticMessage,
          id: `user-${Date.now()}`,
        },
        assistantMessage,
      ]);

      const updatedConversations = await loadConversations();

      setConversations(updatedConversations);

      const updatedConversation =
        updatedConversations.find(
          (item) => item.id === conversation!.id
        );

      if (updatedConversation) {
        setActiveConversation(updatedConversation);
      }
    } catch (err) {
      setMessages((previous) =>
        previous.filter(
          (message) => message.id !== optimisticMessage.id
        )
      );

      setQuestion(safeQuestion);

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setSending(false);
    }
  }

  function handleKeyDown(
    event: KeyboardEvent<HTMLTextAreaElement>
  ) {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      void sendMessage();
    }
  }

  function formatConversationDate(date: string) {
    const value = new Date(date);
    const now = new Date();

    if (value.toDateString() === now.toDateString()) {
      return value.toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
      });
    }

    return value.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
    });
  }

  return (
    <main className="min-h-screen bg-[#080b12] text-white">
      <div className="flex min-h-screen">

        {/* Conversation Sidebar */}

        <aside
          className={`${
            sidebarOpen ? "flex" : "hidden"
          } fixed inset-y-0 left-0 z-30 w-[290px] flex-col border-r border-white/[0.07] bg-[#0b101a] lg:relative lg:flex`}
        >
          <div className="flex h-[76px] items-center justify-between border-b border-white/[0.07] px-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/15 text-blue-400">
                <Zap size={21} />
              </div>

              <div>
                <h2 className="text-sm font-bold">
                  GymOS AI
                </h2>
                <p className="text-[10px] uppercase tracking-[2px] text-blue-400">
                  Business consultant
                </p>
              </div>
            </div>

            <button
              onClick={() => setSidebarOpen(false)}
              className="rounded-lg p-2 text-gray-500 hover:bg-white/5 lg:hidden"
              aria-label="Close sidebar"
            >
              <X size={18} />
            </button>
          </div>

          <div className="p-4">
            <button
              onClick={createConversation}
              disabled={creating}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold transition hover:bg-blue-500 disabled:opacity-50"
            >
              <Plus size={18} />
              {creating ? "Creating..." : "New conversation"}
            </button>
          </div>

          <div className="px-5 pb-3">
            <p className="text-[10px] font-bold uppercase tracking-[2px] text-gray-500">
              Your conversations
            </p>
          </div>

          <div className="gymos-sidebar-scroll flex-1 space-y-1 overflow-y-auto px-3 pb-5">
            {loading ? (
              <div className="space-y-3 p-3">
                <div className="h-12 animate-pulse rounded-xl bg-white/5" />
                <div className="h-12 animate-pulse rounded-xl bg-white/5" />
                <div className="h-12 animate-pulse rounded-xl bg-white/5" />
              </div>
            ) : conversations.length === 0 ? (
              <div className="px-3 py-8 text-center">
                <MessageSquare
                  size={25}
                  className="mx-auto mb-3 text-gray-600"
                />
                <p className="text-xs text-gray-500">
                  No conversations yet.
                </p>
                <p className="mt-1 text-[11px] text-gray-600">
                  Start a new conversation.
                </p>
              </div>
            ) : (
              conversations.map((conversation) => (
                <button
                  key={conversation.id}
                  onClick={() =>
                    selectConversation(conversation)
                  }
                  className={`group flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition ${
                    activeConversation?.id === conversation.id
                      ? "bg-blue-500/10 text-blue-300"
                      : "text-gray-400 hover:bg-white/[0.04] hover:text-white"
                  }`}
                >
                  <MessageSquare
                    size={16}
                    className="shrink-0"
                  />

                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-medium">
                      {conversation.title}
                    </span>

                    <span className="mt-1 block text-[10px] text-gray-600">
                      {formatConversationDate(
                        conversation.last_message_at
                      )}
                    </span>
                  </span>

                  <span
                    onClick={(event) =>
                      void deleteConversation(
                        conversation.id,
                        event
                      )
                    }
                    className="rounded-lg p-1.5 text-gray-600 opacity-0 transition hover:bg-red-500/10 hover:text-red-400 group-hover:opacity-100"
                    role="button"
                    tabIndex={0}
                    aria-label="Delete conversation"
                    onKeyDown={(event) => {
                      if (
                        event.key === "Enter" ||
                        event.key === " "
                      ) {
                        event.preventDefault();
                        void deleteConversation(
                          conversation.id,
                          event as unknown as React.MouseEvent
                        );
                      }
                    }}
                  >
                    <Trash2 size={14} />
                  </span>
                </button>
              ))
            )}
          </div>

          <div className="border-t border-white/[0.07] p-4">
            <button
              onClick={() => router.push("/dashboard")}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-gray-400 transition hover:bg-white/5 hover:text-white"
            >
              <ArrowLeft size={17} />
              Back to dashboard
            </button>
          </div>
        </aside>

        {/* Main Assistant Area */}

        <section className="flex min-w-0 flex-1 flex-col">

          {/* Topbar */}

          <header className="flex h-[76px] shrink-0 items-center justify-between border-b border-white/[0.07] bg-[#0b101a]/80 px-4 backdrop-blur-xl sm:px-7">
            <div className="flex min-w-0 items-center gap-3">
              <button
                onClick={() => setSidebarOpen(true)}
                className="rounded-lg p-2 text-gray-400 hover:bg-white/5 lg:hidden"
                aria-label="Open conversations"
              >
                <MessageSquare size={19} />
              </button>

              <div className="min-w-0">
                <h1 className="truncate text-sm font-bold sm:text-base">
                  {activeConversation?.title ||
                    "AI Business Assistant"}
                </h1>

                <div className="mt-1 flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  <span className="text-[10px] text-gray-500">
                    Your gym's intelligent business consultant
                  </span>
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2 rounded-full border border-blue-500/20 bg-blue-500/10 px-3 py-2">
              <Sparkles
                size={13}
                className="text-blue-400"
              />
              <span className="text-[10px] font-bold text-blue-300">
                AI POWERED
              </span>
            </div>
          </header>

          {/* Error Banner */}

          {error && (
            <div className="mx-4 mt-4 flex items-center justify-between gap-3 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 sm:mx-7">
              <p className="text-xs text-red-300">
                {error}
              </p>

              <button
                onClick={() => setError("")}
                className="shrink-0 text-red-400 hover:text-white"
                aria-label="Dismiss error"
              >
                <X size={16} />
              </button>
            </div>
          )}

          {/* Messages */}

          <div className="flex-1 overflow-y-auto">
            <div className="mx-auto flex min-h-full w-full max-w-4xl flex-col px-4 py-8 sm:px-8">

              {messages.length === 0 && !loading ? (
                <div className="flex flex-1 flex-col justify-center py-10">

                  <div className="mx-auto mb-7 flex h-16 w-16 items-center justify-center rounded-2xl border border-blue-500/20 bg-blue-500/10 text-blue-400 shadow-[0_0_50px_rgba(37,99,235,0.12)]">
                    <Bot size={32} />
                  </div>

                  <div className="text-center">
                    <p className="mb-3 text-[10px] font-bold uppercase tracking-[3px] text-blue-400">
                      GymOS Intelligence
                    </p>

                    <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                      Your gym. Your data.
                      <br />
                      <span className="text-blue-400">
                        Smarter decisions.
                      </span>
                    </h2>

                    <p className="mx-auto mt-4 max-w-lg text-sm leading-7 text-gray-500">
                      Ask questions about your gym's revenue,
                      memberships, attendance and collections.
                      I'll use your latest business metrics and
                      remember the context of this conversation.
                    </p>
                  </div>

                  <div className="mt-10 grid gap-3 sm:grid-cols-2">
                    {suggestions.map((item) => {
                      const Icon = item.icon;

                      return (
                        <button
                          key={item.title}
                          onClick={() =>
                            setQuestion(item.question)
                          }
                          className="group rounded-2xl border border-white/[0.07] bg-[#101722] p-4 text-left transition hover:border-blue-500/30 hover:bg-blue-500/[0.05]"
                        >
                          <div className="mb-3 flex items-center justify-between">
                            <Icon
                              size={19}
                              className="text-blue-400"
                            />

                            <ChevronRight
                              size={16}
                              className="text-gray-600 transition group-hover:translate-x-1 group-hover:text-blue-400"
                            />
                          </div>

                          <p className="text-sm font-semibold text-gray-200">
                            {item.title}
                          </p>

                          <p className="mt-2 text-xs leading-5 text-gray-500">
                            {item.question}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-8 flex items-center justify-center gap-2 text-[10px] text-gray-600">
                    <Clock3 size={12} />
                    Business data is refreshed when you ask a question.
                  </div>
                </div>
              ) : (
                <div className="space-y-7">
                  {messages.map((message) => {
                    const isUser = message.role === "user";

                    return (
                      <div
                        key={message.id}
                        className={`flex gap-3 sm:gap-4 ${
                          isUser ? "flex-row-reverse" : ""
                        }`}
                      >
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                            isUser
                              ? "bg-blue-600 text-white"
                              : "border border-blue-500/20 bg-blue-500/10 text-blue-400"
                          }`}
                        >
                          {isUser ? (
                            <Users size={17} />
                          ) : (
                            <Bot size={18} />
                          )}
                        </div>

                        <div
                          className={`max-w-[88%] min-w-0 sm:max-w-[80%] ${
                            isUser ? "text-right" : ""
                          }`}
                        >
                          <div className="mb-2 flex items-center gap-2">
                            <span className="text-xs font-semibold text-gray-300">
                              {isUser ? "You" : "GymOS AI"}
                            </span>

                            <span className="text-[10px] text-gray-600">
                              {formatConversationDate(
                                message.created_at
                              )}
                            </span>
                          </div>

                          <div
                            className={`rounded-2xl px-4 py-3 text-left text-sm leading-7 ${
                              isUser
                                ? "rounded-tr-sm bg-blue-600/20 text-blue-50"
                                : "rounded-tl-sm border border-white/[0.07] bg-[#111925] text-gray-300"
                            }`}
                          >
                            <p className="whitespace-pre-wrap break-words">
                              {message.content}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {sending && (
                    <div className="flex gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-blue-500/20 bg-blue-500/10 text-blue-400">
                        <Bot size={18} />
                      </div>

                      <div className="rounded-2xl rounded-tl-sm border border-white/[0.07] bg-[#111925] px-5 py-4">
                        <div className="flex items-center gap-2">
                          <span className="h-2 w-2 animate-bounce rounded-full bg-blue-400" />
                          <span className="h-2 w-2 animate-bounce rounded-full bg-blue-400 [animation-delay:150ms]" />
                          <span className="h-2 w-2 animate-bounce rounded-full bg-blue-400 [animation-delay:300ms]" />
                          <span className="ml-2 text-xs text-gray-500">
                            Analyzing your gym data...
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          </div>

          {/* Message Composer */}

          <div className="shrink-0 border-t border-white/[0.07] bg-[#0b101a] px-4 py-4 sm:px-8 sm:py-5">
            <div className="mx-auto max-w-4xl">
              <form
                onSubmit={sendMessage}
                className="relative rounded-2xl border border-white/10 bg-[#111925] transition focus-within:border-blue-500/40 focus-within:shadow-[0_0_25px_rgba(37,99,235,0.08)]"
              >
                <textarea
                  ref={textareaRef}
                  value={question}
                  onChange={(event) =>
                    setQuestion(event.target.value)
                  }
                  onKeyDown={handleKeyDown}
                  placeholder="Ask anything about your gym business..."
                  rows={2}
                  maxLength={1000}
                  disabled={sending || loading}
                  className="max-h-40 min-h-[65px] w-full resize-y bg-transparent px-4 pb-3 pt-4 pr-16 text-sm text-white outline-none placeholder:text-gray-600 disabled:opacity-50"
                />

                <div className="flex items-center justify-between border-t border-white/[0.06] px-4 py-3">
                  <div className="flex items-center gap-2 text-[10px] text-gray-600">
                    <Sparkles
                      size={13}
                      className="text-blue-400"
                    />
                    <span>
                      AI uses live gym business metrics
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-[10px] text-gray-600">
                      {question.length}/1000
                    </span>

                    <button
                      type="submit"
                      disabled={
                        sending ||
                        loading ||
                        !question.trim()
                      }
                      className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-40"
                      aria-label="Send message"
                    >
                      {sending ? (
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                      ) : (
                        <Send size={16} />
                      )}
                    </button>
                  </div>
                </div>
              </form>

              <p className="mt-3 text-center text-[10px] text-gray-600">
                Enter to send · Shift + Enter for a new line
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Mobile sidebar backdrop */}

      {sidebarOpen && (
        <button
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-20 bg-black/60 lg:hidden"
          aria-label="Close conversation sidebar"
        />
      )}
    </main>
  );
}