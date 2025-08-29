import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Link, useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { X, Compass, RefreshCw, CheckCircle, Loader2 } from "lucide-react";
import cognaviLogo from "@assets/cognavi horizontal logo_1756411320047.png";

export default function StudentLogin() {
  const [, setLocation] = useLocation();
  
  // Registration form fields
  const [registerName, setRegisterName] = useState("");
  const [registerEmail, setRegisterEmail] = useState("");
  const [registerPhone, setRegisterPhone] = useState("");
  
  // OTP login fields
  const [otpEmail, setOtpEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  
  // UI state
  const [showOtpLogin, setShowOtpLogin] = useState(false);
  const [registrationOtp, setRegistrationOtp] = useState("");
  
  const { toast } = useToast();

  // New student registration mutation
  const registerMutation = useMutation({
    mutationFn: async (data: { name: string; email: string; phone: string }) => {
      const response = await apiRequest('POST', '/api/student/register', data);
      return response.json();
    },
    onSuccess: (data) => {
      setRegistrationOtp(data.otp || "");
      setOtpEmail(registerEmail);
      setShowOtpLogin(true);
      toast({
        title: "Registration Successful!",
        description: `Your 4-digit code is: ${data.otp || 'Check your email'}`,
        duration: 8000,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Registration Failed",
        description: error.message || "Unable to create account. Please try again.",
        variant: "destructive",
      });
    },
  });

  // OTP login mutation
  const otpLoginMutation = useMutation({
    mutationFn: async (data: { email: string; otpCode: string }) => {
      const response = await apiRequest('POST', '/api/student/otp-login', data);
      return response.json();
    },
    onSuccess: (data) => {
      localStorage.setItem('studentToken', data.token);
      localStorage.setItem('studentData', JSON.stringify(data.student));
      toast({
        title: "Login Successful!",
        description: `Welcome, ${data.student.name || data.student.email}!`,
      });
      setLocation('/student/dashboard');
    },
    onError: (error: any) => {
      toast({
        title: "Login Failed",
        description: error.message || "Invalid code. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Resend OTP mutation
  const resendOtpMutation = useMutation({
    mutationFn: async (email: string) => {
      const response = await apiRequest('POST', '/api/student/resend-otp', { email });
      return response.json();
    },
    onSuccess: (data) => {
      setRegistrationOtp(data.otp || "");
      toast({
        title: "New Code Sent",
        description: `Your new 4-digit code is: ${data.otp || 'Check your email'}`,
        duration: 8000,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to Send Code",
        description: error.message || "Unable to send new code. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!registerName.trim() || !registerEmail.trim() || !registerPhone.trim()) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }

    if (registerPhone.length < 10) {
      toast({
        title: "Invalid Phone",
        description: "Please enter a valid 10-digit phone number.",
        variant: "destructive",
      });
      return;
    }

    registerMutation.mutate({
      name: registerName,
      email: registerEmail,
      phone: registerPhone
    });
  };

  const handleOtpLogin = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!otpEmail.trim() || !otpCode.trim()) {
      toast({
        title: "Missing Information",
        description: "Please enter both email and 4-digit code.",
        variant: "destructive",
      });
      return;
    }

    if (otpCode.length !== 4 || !/^\d{4}$/.test(otpCode)) {
      toast({
        title: "Invalid Code",
        description: "Please enter a valid 4-digit code.",
        variant: "destructive",
      });
      return;
    }

    otpLoginMutation.mutate({
      email: otpEmail,
      otpCode: otpCode
    });
  };

  const handleResendOtp = () => {
    if (!otpEmail.trim()) {
      toast({
        title: "Email Required",
        description: "Please enter your email address first.",
        variant: "destructive",
      });
      return;
    }
    
    resendOtpMutation.mutate(otpEmail);
  };

  if (showOtpLogin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 p-4">
        <div className="w-full max-w-md space-y-8">
          {/* Header */}
          <div className="text-center">
            <img 
              src={cognaviLogo} 
              alt="Cognavi" 
              className="mx-auto h-12 w-auto mb-6" 
            />
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
              Enter Login Code
            </h1>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
              We sent a 4-digit code to {otpEmail}
            </p>
            {registrationOtp && (
              <div className="mt-4 p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                <p className="text-sm text-green-800 dark:text-green-200">
                  <CheckCircle className="inline h-4 w-4 mr-1" />
                  Your code: <span className="font-mono font-bold text-lg">{registrationOtp}</span>
                </p>
              </div>
            )}
          </div>

          <Card>
            <CardContent className="p-6">
              <form onSubmit={handleOtpLogin} className="space-y-4">
                <div>
                  <Label htmlFor="otp-email">Email Address</Label>
                  <Input
                    id="otp-email"
                    type="email"
                    value={otpEmail}
                    onChange={(e) => setOtpEmail(e.target.value)}
                    placeholder="your@email.com"
                    required
                    data-testid="input-otp-email"
                  />
                </div>

                <div>
                  <Label htmlFor="otp-code">4-Digit Code</Label>
                  <Input
                    id="otp-code"
                    type="text"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="1234"
                    maxLength={4}
                    className="text-center text-2xl font-mono tracking-widest"
                    required
                    data-testid="input-otp-code"
                  />
                </div>

                <Button 
                  type="submit" 
                  className="w-full" 
                  disabled={otpLoginMutation.isPending}
                  data-testid="button-otp-login"
                >
                  {otpLoginMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Verifying...
                    </>
                  ) : (
                    'Login'
                  )}
                </Button>

                <div className="text-center space-y-2">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={handleResendOtp}
                    disabled={resendOtpMutation.isPending}
                    className="text-sm"
                    data-testid="button-resend-otp"
                  >
                    {resendOtpMutation.isPending ? (
                      <>
                        <Loader2 className="mr-2 h-3 w-3 animate-spin" />
                        Sending...
                      </>
                    ) : (
                      <>
                        <RefreshCw className="mr-2 h-3 w-3" />
                        Resend Code
                      </>
                    )}
                  </Button>

                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      setShowOtpLogin(false);
                      setOtpCode("");
                      setRegistrationOtp("");
                    }}
                    className="text-sm ml-4"
                    data-testid="button-back-to-register"
                  >
                    Back to Registration
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 p-4">
      <div className="w-full max-w-md space-y-8">
        {/* Header */}
        <div className="text-center">
          <img 
            src={cognaviLogo} 
            alt="Cognavi" 
            className="mx-auto h-12 w-auto mb-6" 
          />
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
            Join Cognavi
          </h1>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
            Create your account to start your career journey
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-center">Student Registration</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <Label htmlFor="register-name">Full Name *</Label>
                <Input
                  id="register-name"
                  type="text"
                  value={registerName}
                  onChange={(e) => setRegisterName(e.target.value)}
                  placeholder="Enter your full name"
                  required
                  data-testid="input-register-name"
                />
              </div>

              <div>
                <Label htmlFor="register-email">Email Address *</Label>
                <Input
                  id="register-email"
                  type="email"
                  value={registerEmail}
                  onChange={(e) => setRegisterEmail(e.target.value)}
                  placeholder="your@email.com"
                  required
                  data-testid="input-register-email"
                />
              </div>

              <div>
                <Label htmlFor="register-phone">Phone Number *</Label>
                <Input
                  id="register-phone"
                  type="tel"
                  value={registerPhone}
                  onChange={(e) => setRegisterPhone(e.target.value.replace(/\D/g, ''))}
                  placeholder="9876543210"
                  maxLength={10}
                  required
                  data-testid="input-register-phone"
                />
              </div>

              <Button 
                type="submit" 
                className="w-full" 
                disabled={registerMutation.isPending}
                data-testid="button-register"
              >
                {registerMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating Account...
                  </>
                ) : (
                  'Create Account & Get Login Code'
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Existing Student Login */}
        <Card className="border-t-2 border-blue-500">
          <CardContent className="p-6">
            <div className="text-center space-y-3">
              <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Already have an account?
              </p>
              <Button
                onClick={() => setShowOtpLogin(true)}
                variant="outline"
                className="w-full"
                data-testid="button-existing-login"
              >
                Login with Email & Code
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Footer Links */}
        <div className="text-center text-sm text-gray-600 dark:text-gray-400 space-y-2">
          <p>
            Need help? Contact us at{" "}
            <span className="text-primary cursor-pointer hover:underline">support@cognavi.com</span>
          </p>
          <Link href="/" className="text-blue-600 hover:underline block">
            <Compass className="inline h-3 w-3 mr-1" />
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}