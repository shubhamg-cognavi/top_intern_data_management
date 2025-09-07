import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Link, useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { X, Compass, RefreshCw, CheckCircle, Loader2, Briefcase, Star, Eye, Building2, ChevronRight, User, Mail } from "lucide-react";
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
  const [forgotEmail, setForgotEmail] = useState("");
  const [currentView, setCurrentView] = useState("register");
  const [verificationEmail, setVerificationEmail] = useState("");
  
  const { toast } = useToast();

  // Pre-fill email from URL parameters and localStorage
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const emailParam = urlParams.get('email');
    const tempEmail = localStorage.getItem('tempEmail');
    const tempPasscode = localStorage.getItem('tempPasscode');
    
    if (emailParam) {
      setOtpEmail(emailParam);
    } else if (tempEmail) {
      setOtpEmail(tempEmail);
    }
    
    if (tempPasscode) {
      setOtpCode(tempPasscode);
      // Clear temp data after using it
      localStorage.removeItem('tempEmail');
      localStorage.removeItem('tempPasscode');
    }
  }, []);

  // New student registration mutation
  const registerMutation = useMutation({
    mutationFn: async (data: { name: string; email: string; phone: string }) => {
      const response = await apiRequest('POST', '/api/student/register', data);
      return response.json();
    },
    onSuccess: (data) => {
      // All new registrations now require verification for security
      toast({
        title: "Check Your Email!",
        description: data.emailSent 
          ? "We've sent a verification link to your email. Please check your inbox and click the link to verify your account."
          : "Registration successful! Please check your email for verification instructions.",
        duration: 10000,
      });
      
      // Store email for verification view and clear form
      setVerificationEmail(registerEmail);
      setRegisterName("");
      setRegisterEmail("");
      setRegisterPhone("");
      
      // Show helpful message about verification requirement
      setCurrentView("verification-required");
    },
    onError: (error: any) => {
      // Extract user-friendly message from error
      let errorMessage = "Unable to create account. Please try again.";
      
      if (error?.message) {
        // Parse the error message which comes as "400: {json response}"
        const errorText = error.message;
        if (errorText.includes(':')) {
          const jsonPart = errorText.split(':', 2)[1]?.trim();
          try {
            const parsed = JSON.parse(jsonPart);
            if (parsed.message) {
              errorMessage = parsed.message;
            }
          } catch {
            // If parsing fails, use a friendly default
            errorMessage = "Unable to create account. Please try again.";
          }
        }
      }
      
      toast({
        title: "Registration Failed",
        description: errorMessage,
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
      if (data.requiresVerification) {
        // Email verification required before login
        toast({
          title: "Email Verification Required",
          description: "Please check your email and click the verification link before logging in.",
          variant: "destructive",
          duration: 8000,
        });
        return;
      }
      
      localStorage.setItem('studentToken', data.token);
      localStorage.setItem('studentData', JSON.stringify(data.student));
      toast({
        title: "Login Successful!",
        description: `Welcome, ${data.student.name || data.student.email}!`,
      });
      setLocation('/student/dashboard');
    },
    onError: (error: any) => {
      // Extract user-friendly message from error
      let errorMessage = "Invalid code. Please try again.";
      
      if (error?.message) {
        // Parse the error message which comes as "401: {json response}"
        const errorText = error.message;
        if (errorText.includes(':')) {
          const jsonPart = errorText.split(':', 2)[1]?.trim();
          try {
            const parsed = JSON.parse(jsonPart);
            if (parsed.message) {
              errorMessage = parsed.message;
            }
          } catch {
            // If parsing fails, use a friendly default
            errorMessage = "The code you entered is incorrect. Please try again.";
          }
        }
      }
      
      toast({
        title: "Login Failed",
        description: errorMessage,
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
        title: "New Code Generated",
        description: `Your new 4-digit login code is: ${data.otp}`,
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

  // Forgot code mutation (same as resend OTP but for different use case)
  const forgotCodeMutation = useMutation({
    mutationFn: async (email: string) => {
      const response = await apiRequest('POST', '/api/student/resend-otp', { email });
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Code Sent!",
        description: "Your new 4-digit login code has been sent to your email address. Please check your email.",
        duration: 8000,
      });
      
      // Auto-fill the login form
      setOtpEmail(forgotEmail);
      setOtpCode("");
      setShowOtpLogin(true);
      setCurrentView("login");
      setForgotEmail("");
    },
    onError: (error: any) => {
      // Extract user-friendly message from error
      let errorMessage = "Unable to send code to your email. Please contact support or try again later.";
      
      if (error?.message) {
        const errorText = error.message;
        if (errorText.includes(':')) {
          const jsonPart = errorText.split(':', 2)[1]?.trim();
          try {
            const parsed = JSON.parse(jsonPart);
            if (parsed.message) {
              errorMessage = parsed.message;
            }
          } catch {
            errorMessage = "Unable to send code to your email. Please contact support or try again later.";
          }
        }
      }
      
      toast({
        title: "Email Delivery Failed",
        description: errorMessage,
        variant: "destructive",
      });
    },
  });

  // Handle forgot code
  const handleForgotCode = () => {
    if (!forgotEmail.trim()) {
      toast({
        title: "Email Required",
        description: "Please enter your email address.",
        variant: "destructive",
      });
      return;
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(forgotEmail)) {
      toast({
        title: "Invalid Email",
        description: "Please enter a valid email address.",
        variant: "destructive",
      });
      return;
    }

    forgotCodeMutation.mutate(forgotEmail);
  };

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

  // Verification required view
  if (currentView === "verification-required") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 p-3 sm:p-4">
        <div className="w-full max-w-md space-y-6 sm:space-y-8">
          {/* Header */}
          <div className="text-center">
            <img 
              src={cognaviLogo} 
              alt="Cognavi" 
              className="mx-auto h-10 sm:h-12 w-auto mb-4 sm:mb-6" 
            />
            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">
              Check Your Email
            </h1>
            <p className="mt-2 text-sm sm:text-base text-gray-600 dark:text-gray-400 px-2">
              We've sent a verification link to <span className="font-semibold">{verificationEmail}</span>
            </p>
          </div>

          <Card>
            <CardContent className="p-4 sm:p-6">
              <div className="text-center space-y-4">
                <div className="flex justify-center">
                  <Mail className="h-16 w-16 text-blue-500" />
                </div>
                
                <div className="space-y-3">
                  <h3 className="font-semibold text-gray-900 dark:text-white">
                    Email Verification Required
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    For security, please verify your email address before logging in. 
                    Click the verification link in your email to activate your account.
                  </p>
                  
                  <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-700 rounded-lg p-3 mt-4">
                    <p className="text-sm text-yellow-800 dark:text-yellow-200">
                      <strong>Security Note:</strong> This prevents unauthorized access to your account.
                    </p>
                  </div>
                </div>

                <div className="space-y-3 pt-4">
                  <Button 
                    onClick={() => {
                      setCurrentView("login");
                      setShowOtpLogin(true);
                    }}
                    variant="outline" 
                    className="w-full"
                    data-testid="button-go-to-login"
                  >
                    Already Verified? Login Here
                  </Button>
                  
                  <Button 
                    onClick={() => setCurrentView("register")}
                    variant="ghost" 
                    className="w-full"
                    data-testid="button-back-to-register"
                  >
                    Back to Registration
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (showOtpLogin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 p-3 sm:p-4">
        <div className="w-full max-w-md space-y-6 sm:space-y-8">
          {/* Header */}
          <div className="text-center">
            <img 
              src={cognaviLogo} 
              alt="Cognavi" 
              className="mx-auto h-10 sm:h-12 w-auto mb-4 sm:mb-6" 
            />
            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">
              Enter Login Code
            </h1>
            <p className="mt-2 text-sm sm:text-base text-gray-600 dark:text-gray-400 px-2">
              Your 4-digit login code for {otpEmail}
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
            <CardContent className="p-4 sm:p-6">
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
                    className="text-center text-lg sm:text-2xl font-mono tracking-widest"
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
    <div className="min-h-screen bg-gradient-to-br from-slate-100 to-blue-50 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {/* Header with Logo */}
          <div className="text-center mb-12">
            <img 
              src={cognaviLogo} 
              alt="Cognavi" 
              className="mx-auto h-12 w-auto mb-8" 
            />
            <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
              🌟 Join India's Elite Student Network
            </h1>
            <p className="text-lg text-gray-700 dark:text-gray-300 mb-8">
              Our program has helped over 2,500+ students secure internships at Google, Microsoft, Amazon, and other Fortune 500 companies worldwide.
            </p>

            {/* Stats Grid - From Screenshot */}
            <div className="bg-gradient-to-r from-teal-50 to-blue-50 dark:from-teal-900/20 dark:to-blue-900/20 p-8 rounded-2xl mb-8">
              <div className="grid grid-cols-2 gap-8 mb-8">
                <div className="text-center">
                  <div className="text-3xl font-bold text-teal-600 mb-2">2,500+</div>
                  <div className="text-gray-600 dark:text-gray-400">Students Placed</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-teal-600 mb-2">10,000+</div>
                  <div className="text-gray-600 dark:text-gray-400">Partner Companies</div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-8">
                <div className="text-center">
                  <div className="text-3xl font-bold text-teal-600 mb-2">95%</div>
                  <div className="text-gray-600 dark:text-gray-400">Success Rate</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-teal-600 mb-2">150+</div>
                  <div className="text-gray-600 dark:text-gray-400">Countries</div>
                </div>
              </div>
            </div>

            {/* Forgot Code Section */}
            <div className="mb-8">
              <Card className="bg-white/80 dark:bg-gray-800/80 backdrop-blur border-0 shadow-lg">
                <CardContent className="p-6">
                  <h3 className="text-lg font-semibold mb-4 text-center text-gray-900 dark:text-white">
                    Forgot Your Login Code?
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-4 text-center">
                    Enter your email address and we'll send you a new 4-digit login code.
                  </p>
                  
                  <div className="flex gap-2">
                    <Input
                      type="email"
                      placeholder="Enter your email address"
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      className="flex-1"
                      data-testid="input-forgot-email"
                    />
                    <Button
                      onClick={handleForgotCode}
                      disabled={forgotCodeMutation.isPending || !forgotEmail.trim()}
                      data-testid="button-forgot-code"
                    >
                      {forgotCodeMutation.isPending ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Sending...
                        </>
                      ) : (
                        <>
                          <Mail className="mr-2 h-4 w-4" />
                          Send Code
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Quick Application Button */}
            <div className="mb-8">
              <Button 
                size="lg" 
                className="px-8 py-4 text-lg"
                onClick={() => window.location.href = '/student/form'}
                data-testid="button-quick-apply"
              >
                Start Application Now
                <ChevronRight className="ml-2 h-4 w-4" />
              </Button>
            </div>

            {/* Help Line */}
            <div className="text-center mb-8">
              <p className="text-gray-600 dark:text-gray-400">
                Need help? Contact us at <span className="text-teal-600 font-medium">support@cognavi.com</span>
              </p>
            </div>

            {/* Sign In Section */}
            <div className="max-w-md mx-auto">
              <Card className="border-2">
                <CardHeader className="text-center">
                  <CardTitle className="text-xl">Sign In If You Have An Account</CardTitle>
                  <p className="text-sm text-muted-foreground">Enter your 4-digit login code</p>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleOtpLogin} className="space-y-4">
                    <div>
                      <Label htmlFor="signin-email">Email Address</Label>
                      <Input
                        id="signin-email"
                        type="email"
                        value={otpEmail}
                        onChange={(e) => setOtpEmail(e.target.value)}
                        placeholder="your@email.com"
                        required
                        data-testid="input-signin-email"
                      />
                    </div>

                    <div>
                      <Label htmlFor="signin-code">4-Digit Login Code</Label>
                      <Input
                        id="signin-code"
                        type="text"
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        placeholder="1234"
                        maxLength={4}
                        className="text-center text-2xl font-mono tracking-widest"
                        required
                        data-testid="input-signin-code"
                      />
                    </div>

                    <Button 
                      type="submit" 
                      className="w-full" 
                      disabled={otpLoginMutation.isPending}
                      data-testid="button-signin"
                    >
                      {otpLoginMutation.isPending ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Signing In...
                        </>
                      ) : (
                        'Sign In'
                      )}
                    </Button>
                  </form>
                </CardContent>
              </Card>

            </div>

            {/* Footer */}
            <div className="text-center mt-8 sm:mt-12 lg:mt-16 pb-6 sm:pb-8 px-2 sm:px-0">
              <div className="bg-gradient-to-r from-primary/5 to-secondary/5 p-4 sm:p-6 lg:p-8 rounded-xl max-w-4xl mx-auto">
                <h3 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white mb-3 sm:mb-4">
                  🌟 Join India's Elite Student Network
                </h3>
                <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400 mb-4 sm:mb-6">
                  Our program has helped over 2,500+ students secure internships at Google, Microsoft, Amazon, and other Fortune 500 companies worldwide.
                </p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 text-center">
                  <div>
                    <div className="text-lg sm:text-xl lg:text-2xl font-bold text-primary">2,500+</div>
                    <div className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Students Placed</div>
                  </div>
                  <div>
                    <div className="text-lg sm:text-xl lg:text-2xl font-bold text-primary">10,000+</div>
                    <div className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Partner Companies</div>
                  </div>
                  <div>
                    <div className="text-lg sm:text-xl lg:text-2xl font-bold text-primary">95%</div>
                    <div className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Success Rate</div>
                  </div>
                  <div>
                    <div className="text-lg sm:text-xl lg:text-2xl font-bold text-primary">150+</div>
                    <div className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Countries</div>
                  </div>
                </div>
                
                <div className="text-center mt-6 text-sm text-gray-600 dark:text-gray-400 space-y-2">
                  <p>
                    Need help? Contact us at{" "}
                    <span className="text-primary cursor-pointer hover:underline">support@cognavi.com</span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}