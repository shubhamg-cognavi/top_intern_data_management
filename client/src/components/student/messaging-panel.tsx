import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { MessageSquare, Send, Lock, User, Bot } from "lucide-react";
import type { Student } from "@shared/schema";

interface Message {
  id: string;
  content: string;
  senderType: 'admin' | 'student';
  senderId: string;
  isRead: boolean;
  createdAt: string;
}

interface MessagingPanelProps {
  student: Student;
}

export default function MessagingPanel({ student }: MessagingPanelProps) {
  const [selectedAdminId, setSelectedAdminId] = useState<string | null>(null);
  const [newMessage, setNewMessage] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch read notifications to show in Messages section
  const { data: readNotifications = [] } = useQuery({
    queryKey: ["/api/student/notifications"],
    queryFn: async () => {
      const token = localStorage.getItem('studentToken');
      const response = await fetch('/api/student/notifications', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      if (!response.ok) {
        throw new Error('Failed to fetch notifications');
      }
      const notifications = await response.json();
      // Filter only read notifications for the Messages section
      return notifications.filter((n: any) => n.read);
    },
  });

  // Get conversations for this student
  const { data: conversations = [], isLoading: conversationsLoading } = useQuery({
    queryKey: ['/api/student/conversations'],
    enabled: !!student.canSendMessages,
    queryFn: async () => {
      const token = localStorage.getItem('studentToken');
      const response = await fetch('/api/student/conversations', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      if (!response.ok) {
        throw new Error('Failed to fetch conversations');
      }
      return response.json();
    },
  });

  // Get messages for selected conversation
  const { data: messages = [], isLoading: messagesLoading } = useQuery({
    queryKey: ['/api/student/messages', selectedAdminId],
    enabled: !!selectedAdminId && !!student.canSendMessages,
    queryFn: async () => {
      const token = localStorage.getItem('studentToken');
      const response = await fetch(`/api/student/messages/${selectedAdminId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      if (!response.ok) {
        throw new Error('Failed to fetch messages');
      }
      return response.json();
    },
  });

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: async (messageData: { adminId: string; content: string }) => {
      const token = localStorage.getItem('studentToken');
      return await apiRequest('POST', '/api/student/messages/send', messageData, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
    },
    onSuccess: () => {
      toast({
        title: "Message Sent",
        description: "Your message has been sent successfully.",
      });
      setNewMessage("");
      queryClient.invalidateQueries({ queryKey: ['/api/student/messages', selectedAdminId] });
      queryClient.invalidateQueries({ queryKey: ['/api/student/conversations'] });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to Send Message",
        description: error.message || "Unable to send message. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedAdminId || !newMessage.trim()) {
      toast({
        title: "Missing Information",
        description: "Please select a conversation and enter a message.",
        variant: "destructive",
      });
      return;
    }

    sendMessageMutation.mutate({
      adminId: selectedAdminId,
      content: newMessage.trim(),
    });
  };

  // Auto-select first conversation if none selected
  useEffect(() => {
    if ((conversations as any[]).length > 0 && !selectedAdminId) {
      setSelectedAdminId((conversations as any[])[0].adminId);
    }
  }, [conversations, selectedAdminId]);

  if (!student.canSendMessages) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lock className="h-5 w-5 text-muted-foreground" />
            Messages
          </CardTitle>
          <CardDescription>
            Messaging is currently disabled for your account. Contact support if you need assistance.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <MessageSquare className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>Messaging permissions are required to send and receive messages.</p>
            <p className="text-sm mt-2">Your admin will enable this feature when appropriate.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Read Notifications from Cognavi Team */}
      {readNotifications.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5" />
              Messages from Cognavi Team
            </CardTitle>
            <CardDescription>
              Previously read messages from the Cognavi team
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-64">
              <div className="space-y-3">
                {readNotifications.map((notification: any) => (
                  <div
                    key={notification.id}
                    className="p-4 border border-border bg-muted/30 rounded-lg"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h4 className="font-medium text-sm mb-2">{notification.title}</h4>
                        <p className="text-sm text-muted-foreground">{notification.message}</p>
                        <p className="text-xs text-muted-foreground mt-2">
                          {new Date(notification.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            Conversations
          </CardTitle>
          <CardDescription>
            Communicate with your admins and mentors
          </CardDescription>
        </CardHeader>
        <CardContent>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 h-[500px]">
          {/* Conversations List */}
          <div className="lg:col-span-1 border-r pr-4">
            <h3 className="font-semibold mb-3">Conversations</h3>
            {conversationsLoading ? (
              <div className="text-center py-4 text-muted-foreground">Loading...</div>
            ) : (conversations as any[]).length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <MessageSquare className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No conversations yet</p>
                <p className="text-xs mt-1">Admins will contact you when needed</p>
              </div>
            ) : (
              <ScrollArea className="h-[400px]">
                <div className="space-y-2">
                  {(conversations as any[]).map((conv: any) => (
                    <div
                      key={conv.adminId}
                      className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                        selectedAdminId === conv.adminId
                          ? 'bg-primary/10 border-primary'
                          : 'hover:bg-muted'
                      }`}
                      onClick={() => setSelectedAdminId(conv.adminId)}
                      data-testid={`conversation-${conv.adminId}`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 text-muted-foreground" />
                          <span className="font-medium text-sm">Admin</span>
                        </div>
                        {!conv.hasUnread && conv.senderType === 'admin' && (
                          <Badge variant="secondary" className="text-xs">New</Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                        {conv.lastMessage}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {new Date(conv.lastMessageTime).toLocaleDateString()}
                      </p>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            )}
          </div>

          {/* Messages Area */}
          <div className="lg:col-span-2">
            {selectedAdminId ? (
              <div className="flex flex-col h-full">
                <h3 className="font-semibold mb-3">Conversation with Admin</h3>
                
                {/* Messages */}
                <ScrollArea className="flex-1 mb-4 border rounded-lg p-4">
                  {messagesLoading ? (
                    <div className="text-center py-4 text-muted-foreground">Loading messages...</div>
                  ) : (messages as Message[]).length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <MessageSquare className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p className="text-sm">No messages yet</p>
                      <p className="text-xs mt-1">Start the conversation below</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {(messages as Message[]).map((message: Message) => (
                        <div
                          key={message.id}
                          className={`flex ${
                            message.senderType === 'student' ? 'justify-end' : 'justify-start'
                          }`}
                        >
                          <div
                            className={`max-w-[80%] p-3 rounded-lg ${
                              message.senderType === 'student'
                                ? 'bg-primary text-primary-foreground'
                                : 'bg-muted'
                            }`}
                          >
                            <div className="flex items-center gap-2 mb-1">
                              {message.senderType === 'admin' ? (
                                <Bot className="h-3 w-3" />
                              ) : (
                                <User className="h-3 w-3" />
                              )}
                              <span className="text-xs font-medium">
                                {message.senderType === 'admin' ? 'Admin' : 'You'}
                              </span>
                            </div>
                            <p className="text-sm">{message.content}</p>
                            <p className="text-xs opacity-70 mt-1">
                              {new Date(message.createdAt).toLocaleString()}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </ScrollArea>

                {/* Send Message Form */}
                <form onSubmit={handleSendMessage} className="space-y-3">
                  <div>
                    <Label htmlFor="new-message">Send a message</Label>
                    <Textarea
                      id="new-message"
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      placeholder="Type your message here..."
                      rows={3}
                      className="mt-1"
                      data-testid="textarea-new-message"
                    />
                  </div>
                  <div className="flex justify-end">
                    <Button
                      type="submit"
                      disabled={sendMessageMutation.isPending || !newMessage.trim()}
                      data-testid="button-send-message"
                    >
                      {sendMessageMutation.isPending ? (
                        "Sending..."
                      ) : (
                        <>
                          <Send className="h-4 w-4 mr-2" />
                          Send Message
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </div>
            ) : (
              <div className="flex items-center justify-center h-full text-muted-foreground">
                <div className="text-center">
                  <MessageSquare className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Select a conversation to start messaging</p>
                </div>
              </div>
            )}
          </div>
        </div>
        </CardContent>
      </Card>
    </div>
  );
}