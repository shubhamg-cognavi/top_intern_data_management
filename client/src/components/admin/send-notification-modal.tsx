import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { type Student } from "@shared/schema";
import { MessageSquare } from "lucide-react";

interface SendNotificationModalProps {
  student: Student;
  trigger?: React.ReactNode;
}

export default function SendNotificationModal({ student, trigger }: SendNotificationModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const sendNotificationMutation = useMutation({
    mutationFn: async (notificationData: { studentId: string; title: string; message: string }) => {
      const token = localStorage.getItem('adminToken');
      const response = await apiRequest('POST', '/api/admin/notifications', notificationData, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Notification Sent",
        description: `Message sent to ${student.name || student.email}`,
      });
      setIsOpen(false);
      setTitle("");
      setMessage("");
      queryClient.invalidateQueries({ queryKey: ['/api/students'] });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to Send Notification",
        description: error.message || "Unable to send notification. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!title.trim() || !message.trim()) {
      toast({
        title: "Missing Information",
        description: "Please provide both a title and message.",
        variant: "destructive",
      });
      return;
    }

    sendNotificationMutation.mutate({
      studentId: student.id,
      title: title.trim(),
      message: message.trim(),
    });
  };

  const quickMessages = [
    {
      title: "Application Status Update",
      message: `Hi ${student.name || 'there'},\n\nYour application status has been updated. Please check your dashboard for the latest information.\n\nBest regards,\nCognavi Team`
    },
    {
      title: "Interview Invitation",
      message: `Hi ${student.name || 'there'},\n\nCongratulations! You've been selected for the next round. Please prepare for your upcoming interview.\n\nBest regards,\nCognavi Team`
    },
    {
      title: "Complete Your Profile",
      message: `Hi ${student.name || 'there'},\n\nWe noticed your profile is incomplete. Please update your information to improve your chances of placement.\n\nBest regards,\nCognavi Team`
    }
  ];

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button size="sm" variant="outline" data-testid="button-send-notification">
            <MessageSquare className="h-4 w-4 mr-2" />
            Send Message
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Send Notification to {student.name || student.email}</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <Label htmlFor="title">Message Title</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter notification title..."
              className="mt-2"
              data-testid="input-notification-title"
            />
          </div>

          <div>
            <Label htmlFor="message">Message</Label>
            <Textarea
              id="message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Enter your message..."
              rows={6}
              className="mt-2"
              data-testid="textarea-notification-message"
            />
          </div>

          {/* Quick Message Templates */}
          <div>
            <Label className="text-sm font-medium text-muted-foreground">Quick Templates</Label>
            <div className="grid grid-cols-1 gap-2 mt-2">
              {quickMessages.map((template, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => {
                    setTitle(template.title);
                    setMessage(template.message);
                  }}
                  className="text-left p-3 bg-muted hover:bg-muted/80 transition-colors text-sm"
                  data-testid={`template-${index}`}
                >
                  <div className="font-medium">{template.title}</div>
                  <div className="text-muted-foreground text-xs line-clamp-2 mt-1">
                    {template.message.split('\n\n')[1] || template.message.substring(0, 80)}...
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end space-x-3">
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => setIsOpen(false)}
              disabled={sendNotificationMutation.isPending}
            >
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={sendNotificationMutation.isPending}
              data-testid="button-send-notification-submit"
            >
              {sendNotificationMutation.isPending ? "Sending..." : "Send Notification"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}