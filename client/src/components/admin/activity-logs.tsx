import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQuery } from "@tanstack/react-query";
import { type ActivityLog } from "@shared/schema";
import { Clock, User, UserCheck, Settings, Trash2, Plus, RefreshCw, Calendar, Filter } from "lucide-react";
import { formatDistanceToNow, isAfter, isBefore, startOfDay, endOfDay } from "date-fns";

export default function ActivityLogs() {
  const [filterType, setFilterType] = useState<string>("all");
  const [limit, setLimit] = useState<number>(50);
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");

  // Fetch activity logs
  const { data: logs = [], isLoading, refetch } = useQuery<ActivityLog[]>({
    queryKey: ['/api/admin/activity-logs', limit],
    retry: false,
  });

  // Filter logs by type and date
  const filteredLogs = logs.filter(log => {
    // Filter by type
    if (filterType !== "all" && log.activityType !== filterType) {
      return false;
    }
    
    // Filter by date range
    if ((startDate || endDate) && log.createdAt) {
      const logDate = new Date(log.createdAt);
      
      if (startDate) {
        const start = startOfDay(new Date(startDate));
        if (isBefore(logDate, start)) return false;
      }
      
      if (endDate) {
        const end = endOfDay(new Date(endDate));
        if (isAfter(logDate, end)) return false;
      }
    }
    
    return true;
  });

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'student_signup':
        return <UserCheck className="h-4 w-4 text-green-600" />;
      case 'profile_updated':
        return <User className="h-4 w-4 text-blue-600" />;
      case 'skill_created':
        return <Plus className="h-4 w-4 text-emerald-600" />;
      case 'skill_updated':
        return <Settings className="h-4 w-4 text-amber-600" />;
      case 'skill_deleted':
        return <Trash2 className="h-4 w-4 text-red-600" />;
      default:
        return <Clock className="h-4 w-4 text-gray-600" />;
    }
  };

  const getActivityColor = (type: string) => {
    switch (type) {
      case 'student_signup':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'profile_updated':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'skill_created':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'skill_updated':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'skill_deleted':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const formatActivityType = (type: string) => {
    return type.split('_').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
  };

  // Get unique activity types for filter
  const activityTypes = Array.from(new Set(logs.map(log => log.activityType)));

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-32">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Activity Logs</h2>
          <p className="text-muted-foreground">Track student and admin activities across the platform</p>
        </div>
        <Button
          onClick={() => refetch()}
          variant="outline"
          size="sm"
          data-testid="button-refresh-logs"
        >
          <RefreshCw className="mr-2 h-4 w-4" />
          Refresh
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Activity Type Filter */}
            <div className="space-y-2">
              <Label>Activity Type</Label>
              <Select value={filterType} onValueChange={setFilterType}>
                <SelectTrigger data-testid="select-activity-type">
                  <SelectValue placeholder="All Activities" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Activities</SelectItem>
                  {activityTypes.map(type => (
                    <SelectItem key={type} value={type}>
                      {formatActivityType(type)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            {/* Start Date Filter */}
            <div className="space-y-2">
              <Label>From Date</Label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                data-testid="input-start-date"
              />
            </div>
            
            {/* End Date Filter */}
            <div className="space-y-2">
              <Label>To Date</Label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                data-testid="input-end-date"
              />
            </div>
            
            {/* Limit Filter */}
            <div className="space-y-2">
              <Label>Results Limit</Label>
              <Select value={limit.toString()} onValueChange={(value) => setLimit(parseInt(value))}>
                <SelectTrigger data-testid="select-limit">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="25">25 results</SelectItem>
                  <SelectItem value="50">50 results</SelectItem>
                  <SelectItem value="100">100 results</SelectItem>
                  <SelectItem value="200">200 results</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          {/* Clear Filters */}
          {(filterType !== "all" || startDate || endDate) && (
            <div className="mt-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setFilterType("all");
                  setStartDate("");
                  setEndDate("");
                }}
                data-testid="button-clear-filters"
              >
                Clear Filters
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Clock className="h-5 w-5 text-primary" />
              <div>
                <p className="text-sm font-medium">Total Activities</p>
                <p className="text-2xl font-bold">{logs.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <UserCheck className="h-5 w-5 text-green-600" />
              <div>
                <p className="text-sm font-medium">Student Signups</p>
                <p className="text-2xl font-bold">
                  {logs.filter(log => log.activityType === 'student_signup').length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <User className="h-5 w-5 text-blue-600" />
              <div>
                <p className="text-sm font-medium">Profile Updates</p>
                <p className="text-2xl font-bold">
                  {logs.filter(log => log.activityType === 'profile_updated').length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Settings className="h-5 w-5 text-amber-600" />
              <div>
                <p className="text-sm font-medium">Admin Actions</p>
                <p className="text-2xl font-bold">
                  {logs.filter(log => log.adminId).length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <Select value={filterType} onValueChange={setFilterType}>
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="Filter by activity type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Activities</SelectItem>
            {activityTypes.map(type => (
              <SelectItem key={type} value={type}>
                {formatActivityType(type)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        
        <Select value={limit.toString()} onValueChange={(value) => setLimit(parseInt(value))}>
          <SelectTrigger className="w-[150px]">
            <SelectValue placeholder="Limit" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="25">Last 25</SelectItem>
            <SelectItem value="50">Last 50</SelectItem>
            <SelectItem value="100">Last 100</SelectItem>
            <SelectItem value="200">Last 200</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Activity Feed */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Activity Feed ({filteredLogs.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {filteredLogs.length === 0 ? (
            <Alert>
              <AlertDescription>
                {filterType === "all" 
                  ? "No activities found."
                  : `No activities found for filter: ${formatActivityType(filterType)}`
                }
              </AlertDescription>
            </Alert>
          ) : (
            <div className="space-y-4">
              {filteredLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-start space-x-4 p-4 border rounded-lg hover:bg-muted/50"
                >
                  <div className="flex-shrink-0 mt-1">
                    {getActivityIcon(log.activityType)}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2 mb-2">
                      <Badge 
                        variant="outline" 
                        className={`${getActivityColor(log.activityType)} border`}
                      >
                        {formatActivityType(log.activityType)}
                      </Badge>
                      <span className="text-sm text-muted-foreground">
                        {log.createdAt ? formatDistanceToNow(new Date(log.createdAt), { addSuffix: true }) : 'Unknown time'}
                      </span>
                    </div>
                    
                    <p className="text-sm font-medium text-foreground mb-1">
                      {log.description}
                    </p>
                    
                    {log.metadata && Object.keys(log.metadata).length > 0 && (
                      <div className="text-xs text-muted-foreground">
                        <details className="cursor-pointer">
                          <summary className="hover:text-foreground">View details</summary>
                          <div className="mt-2 p-2 bg-muted/50 rounded text-xs font-mono">
                            {JSON.stringify(log.metadata, null, 2)}
                          </div>
                        </details>
                      </div>
                    )}
                    
                    {(log.ipAddress || log.userAgent) && (
                      <div className="text-xs text-muted-foreground mt-1">
                        {log.ipAddress && <span>IP: {log.ipAddress}</span>}
                        {log.ipAddress && log.userAgent && <span className="mx-2">•</span>}
                        {log.userAgent && (
                          <span className="truncate max-w-xs inline-block">
                            {log.userAgent}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}