import { useQuery } from "@tanstack/react-query";

export function useStudentAuth() {
  const { data: student, isLoading, error } = useQuery({
    queryKey: ["/api/student/profile"],
    queryFn: async () => {
      const token = localStorage.getItem('studentToken');
      if (!token) {
        throw new Error('No student token found');
      }
      
      const response = await fetch('/api/student/profile', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      if (!response.ok) {
        if (response.status === 401) {
          // Token is invalid, remove it
          localStorage.removeItem('studentToken');
          localStorage.removeItem('studentData');
        }
        throw new Error('Failed to fetch student profile');
      }
      
      return response.json();
    },
    retry: false,
    enabled: !!localStorage.getItem('studentToken'),
  });

  return {
    student,
    isLoading,
    isAuthenticated: !!student && !error,
    error
  };
}