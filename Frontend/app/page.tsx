"use client"

import type React from "react"
import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Send, Bot, User, BarChart3 } from "lucide-react"
import Link from "next/link"

interface Message {
  id: string
  content: string
  sender: "user" | "bot"
  timestamp: Date
}

export default function ChatbotPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      content:
        "Hello! I'm your agricultural assistant. I can help you interpret sensor data, provide farming advice, and answer questions about your IoT monitoring system. How can I help you today?",
      sender: "bot",
      timestamp: new Date(),
    },
  ])
  const [inputValue, setInputValue] = useState("")
  const [isTyping, setIsTyping] = useState(false)
  const [lastRequestTime, setLastRequestTime] = useState(0) // Rate limiting state
  const scrollAreaRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    if (scrollAreaRef.current) {
      const scrollContainer = scrollAreaRef.current.querySelector("[data-radix-scroll-area-viewport]")
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight
      }
    }
  }

  useEffect(() => {
    // A small delay ensures the DOM has updated before scrolling
    const timer = setTimeout(() => {
      scrollToBottom()
    }, 50)
    return () => clearTimeout(timer)
  }, [messages])

  // --- START: API Calling Logic ---
  const callGeminiAPI = async (messageHistory: Message[]): Promise<string> => {
    try {
      const apiMessages = messageHistory.map(msg => ({
        role: msg.sender === 'bot' ? 'assistant' : 'user',
        content: msg.content
      }));

      const response = await fetch('http://localhost:4000/api/v1/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: apiMessages, temperature: 0.7 })
      });
  
      if (!response.ok) {
        throw new Error(`API call failed: ${response.status}`);
      }
  
      const data = await response.json();
      return data.reply || 'Sorry, could not generate a response.';
    } catch (error) {
      console.error('Error calling API route:', error);
      return 'Sorry, an error occurred while processing your request.';
    }
  };

  const handleSendMessage = async () => {
    if (!inputValue.trim()) return

    const now = Date.now()
    if (now - lastRequestTime < 2000) { // Prevent sending messages too quickly
      const rateLimitMessage: Message = {
        id: Date.now().toString(),
        content: 'Please wait a moment before sending another message.',
        sender: "bot",
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, rateLimitMessage])
      return
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      content: inputValue,
      sender: "user",
      timestamp: new Date(),
    }

    const newMessageHistory = [...messages, userMessage];
    setMessages(newMessageHistory)
    const currentInputValue = inputValue; // Capture input value before clearing
    setInputValue("")
    setIsTyping(true)
    setLastRequestTime(now)

    try {
      // Call the real API instead of the dummy function
      const botResponseContent = await callGeminiAPI(newMessageHistory)
      const botResponse: Message = {
        id: (Date.now() + 1).toString(),
        content: botResponseContent,
        sender: "bot",
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, botResponse])
    } catch (error) {
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        content: 'Sorry, an error occurred. Please try again.',
        sender: "bot",
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setIsTyping(false)
    }
  }
  // --- END: API Calling Logic ---

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  return (
    <div className="h-screen bg-gradient-to-br from-green-50 to-amber-50 p-4 flex flex-col">
      <div className="max-w-4xl w-full mx-auto flex flex-col flex-1 min-h-0">
        <div className="mb-6 flex-shrink-0">
          <div className="flex items-center gap-4 mb-4">
            <Link href="/dashboard">
              <Button
                variant="outline"
                size="sm"
                className="bg-green-600 hover:bg-green-700 text-white border-green-600"
              >
                <BarChart3 className="h-4 w-4 mr-2" />
                Show Details
              </Button>
            </Link>
          </div>
          <h1 className="text-3xl font-bold text-green-800 mb-2">Agricultural Assistant</h1>
          <p className="text-green-600">Get help with your IoT monitoring system and farming decisions</p>
        </div>

        <Card className="flex-1 flex flex-col min-h-0">
          <CardHeader className="pb-4 flex-shrink-0">
            <CardTitle className="flex items-center gap-2">
              <Bot className="h-5 w-5 text-green-600" />
              Farm Assistant Chat
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col p-0 min-h-0">
            <div className="flex-1 min-h-0">
              <ScrollArea className="h-full px-6" ref={scrollAreaRef}>
                <div className="space-y-4 pb-4">
                  {messages.map((message) => (
                    <div
                      key={message.id}
                      className={`flex gap-3 ${message.sender === "user" ? "justify-end" : "justify-start"}`}
                    >
                      {message.sender === "bot" && (
                        <Avatar className="h-8 w-8 bg-green-100"><AvatarFallback><Bot className="h-4 w-4 text-green-600" /></AvatarFallback></Avatar>
                      )}
                      <div
                        className={`max-w-[80%] rounded-lg px-4 py-2 ${
                          message.sender === "user" ? "bg-green-600 text-white" : "bg-gray-100 text-gray-900"
                        }`}
                      >
                        <p className="text-sm">{message.content}</p>
                        <p className={`text-xs mt-1 ${message.sender === "user" ? "text-green-100" : "text-gray-500"}`}>
                          {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                      {message.sender === "user" && (
                        <Avatar className="h-8 w-8 bg-amber-100"><AvatarFallback><User className="h-4 w-4 text-amber-600" /></AvatarFallback></Avatar>
                      )}
                    </div>
                  ))}
                  {isTyping && (
                    <div className="flex gap-3 justify-start">
                      <Avatar className="h-8 w-8 bg-green-100"><AvatarFallback><Bot className="h-4 w-4 text-green-600" /></AvatarFallback></Avatar>
                      <div className="bg-gray-100 rounded-lg px-4 py-2">
                        <div className="flex space-x-1">
                          <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                          <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "0.1s" }}></div>
                          <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "0.2s" }}></div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </div>
            <div className="border-t p-4 flex-shrink-0">
              <div className="flex gap-2">
                <Input
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Ask about your sensors, crops, or farming advice..."
                  className="flex-1"
                  disabled={isTyping}
                />
                <Button
                  onClick={handleSendMessage}
                  disabled={!inputValue.trim() || isTyping}
                  className="bg-green-600 hover:bg-green-700"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4 flex-shrink-0">
          <Card
            className="cursor-pointer hover:shadow-md transition-shadow"
            onClick={() => setInputValue("What do my current sensor readings mean?")}
          ><CardContent className="p-4"><h3 className="font-semibold text-green-800 mb-2">Interpret Sensor Data</h3><p className="text-sm text-gray-600">Get insights on temperature and humidity</p></CardContent></Card>
          <Card
            className="cursor-pointer hover:shadow-md transition-shadow"
            onClick={() => setInputValue("I have alerts showing, what should I do?")}
          ><CardContent className="p-4"><h3 className="font-semibold text-green-800 mb-2">Alert Assistance</h3><p className="text-sm text-gray-600">Understand and resolve system alerts</p></CardContent></Card>
          <Card
            className="cursor-pointer hover:shadow-md transition-shadow"
            onClick={() => setInputValue("Give me irrigation recommendations")}
          ><CardContent className="p-4"><h3 className="font-semibold text-green-800 mb-2">Irrigation Advice</h3><p className="text-sm text-gray-600">Get watering recommendations</p></CardContent></Card>
        </div>
      </div>
    </div>
  )
}