import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Send, Bell, Users, User } from "lucide-react";

export default function NotificationPanel() {
  const { toast } = useToast();
  const [notificationData, setNotificationData] = useState({
    title: '',
    body: '',
    targetType: 'all', // 'all' or 'specific'
    studentId: ''
  });

  // Fetch student list for targeting specific students
  const { data: students = [] } = useQuery({
    queryKey: ['/api/students'],
  });

  const sendNotificationMutation = useMutation({
    mutationFn: async (data: typeof notificationData) => {
      const endpoint = data.targetType === 'all' 
        ? '/api/admin/notifications/broadcast'
        : '/api/admin/notifications/send';
      
      return apiRequest(endpoint, 'POST', {
        title: data.title,
        body: data.body,
        ...(data.targetType === 'specific' && { studentId: data.studentId })
      });
    },
    onSuccess: (response) => {
      toast({
        title: "Notification Sent",
        description: `Successfully sent notification${notificationData.targetType === 'all' ? ' to all students' : ' to student'}.`,
      });
      // Reset form
      setNotificationData({
        title: '',
        body: '',
        targetType: 'all',
        studentId: ''
      });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to Send Notification",
        description: error.message || "An error occurred while sending the notification.",
        variant: "destructive",
      });
    },
  });

  const handleSendNotification = () => {
    if (!notificationData.title.trim() || !notificationData.body.trim()) {
      toast({
        title: "Missing Information",
        description: "Please enter both title and message.",
        variant: "destructive",
      });
      return;
    }

    if (notificationData.targetType === 'specific' && !notificationData.studentId) {
      toast({
        title: "Missing Student",
        description: "Please select a student to send the notification to.",
        variant: "destructive",
      });
      return;
    }

    sendNotificationMutation.mutate(notificationData);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Bell className="h-5 w-5" />
          <span>Send Notifications</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <Label htmlFor="notification-title">Notification Title</Label>
          <Input
            id="notification-title"
            value={notificationData.title}
            onChange={(e) => setNotificationData(prev => ({ ...prev, title: e.target.value }))}
            placeholder="Enter notification title..."
            data-testid="input-notification-title"
          />
        </div>

        <div>
          <Label htmlFor="notification-body">Message</Label>
          <Textarea
            id="notification-body"
            value={notificationData.body}
            onChange={(e) => setNotificationData(prev => ({ ...prev, body: e.target.value }))}
            placeholder="Enter your message..."
            rows={4}
            data-testid="textarea-notification-body"
          />
        </div>

        <div>
          <Label htmlFor="target-type">Send To</Label>
          <Select
            value={notificationData.targetType}
            onValueChange={(value) => setNotificationData(prev => ({ ...prev, targetType: value, studentId: '' }))}
          >
            <SelectTrigger data-testid="select-target-type">
              <SelectValue placeholder="Select target" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">
                <div className="flex items-center space-x-2">
                  <Users className="h-4 w-4" />
                  <span>All Students</span>
                </div>
              </SelectItem>
              <SelectItem value="specific">
                <div className="flex items-center space-x-2">
                  <User className="h-4 w-4" />
                  <span>Specific Student</span>
                </div>
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        {notificationData.targetType === 'specific' && (
          <div>
            <Label htmlFor="student-select">Select Student</Label>
            <Select
              value={notificationData.studentId}
              onValueChange={(value) => setNotificationData(prev => ({ ...prev, studentId: value }))}
            >
              <SelectTrigger data-testid="select-student">
                <SelectValue placeholder="Choose a student" />
              </SelectTrigger>
              <SelectContent>
                {(students as any[]).map((student: any) => (
                  <SelectItem key={student.id} value={student.id}>
                    {student.name} ({student.email})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <div className="pt-4">
          <Button 
            onClick={handleSendNotification}
            disabled={sendNotificationMutation.isPending}
            className="w-full"
            data-testid="button-send-notification"
          >
            <Send className="mr-2 h-4 w-4" />
            {sendNotificationMutation.isPending 
              ? 'Sending...' 
              : `Send Notification${notificationData.targetType === 'all' ? ' to All Students' : ''}`
            }
          </Button>
        </div>

        <div className="bg-muted p-3 text-sm text-muted-foreground">
          <p>
            <strong>Note:</strong> Students must have granted notification permissions to receive browser notifications. 
            They will be prompted when they first visit their dashboard.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}