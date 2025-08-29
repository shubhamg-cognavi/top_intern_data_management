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
import { X, Compass, RefreshCw, CheckCircle, Loader2, Briefcase, Star, Eye, Building2, ChevronRight, User } from "lucide-react";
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
  const [currentView, setCurrentView] = useState("register");
  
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
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      {/* Admin Login Button - Top Right */}
      <div className="absolute top-4 right-4 sm:top-6 sm:right-6 z-10">
        <Link href="/admin/login">
          <Button 
            variant="outline" 
            size="sm"
            className="bg-white/90 hover:bg-white border-gray-200 text-gray-700 hover:text-gray-900 shadow-sm"
            data-testid="button-admin-login"
          >
            Admin Login
          </Button>
        </Link>
      </div>

      <div className="container mx-auto px-3 sm:px-4 lg:px-8 py-6 sm:py-8">
        <div className="max-w-6xl mx-auto">
          {/* Hero Section */}
          <div className="text-center mb-8 sm:mb-12">
            <img 
              src={cognaviLogo} 
              alt="Cognavi" 
              className="mx-auto h-12 sm:h-14 md:h-16 w-auto mb-4 sm:mb-6 lg:mb-8" 
            />
            <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold text-gray-900 dark:text-white mb-4 sm:mb-6 px-2">
              Apply to Cognavi's Elite Internship Program
            </h1>
            <p className="text-base sm:text-lg md:text-xl text-gray-700 dark:text-gray-300 max-w-4xl mx-auto mb-6 sm:mb-8 px-4">
              Join our exclusive network of top talent. If you qualify, your profile will be promoted to 
              <span className="font-semibold text-primary"> 10,000+ leading companies worldwide</span> for internships and career opportunities.
            </p>
            
            <div className="bg-gradient-to-r from-primary/10 to-secondary/10 p-4 sm:p-6 rounded-xl max-w-4xl mx-auto mb-8 sm:mb-12 mx-2 sm:mx-auto">
              <h2 className="text-lg sm:text-xl font-semibold text-gray-900 dark:text-white mb-3 sm:mb-4">
                🎯 How Our Qualifying Process Works
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6 text-left">
                <div className="flex items-start space-x-3">
                  <div className="w-8 h-8 bg-primary text-white rounded-full flex items-center justify-center text-sm font-bold">1</div>
                  <div>
                    <h4 className="font-medium text-gray-900 dark:text-white">Submit Application</h4>
                    <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Complete your profile and showcase your skills</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-8 h-8 bg-primary text-white rounded-full flex items-center justify-center text-sm font-bold">2</div>
                  <div>
                    <h4 className="font-medium text-gray-900 dark:text-white">Expert Review</h4>
                    <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Our team evaluates your potential and fit</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-8 h-8 bg-primary text-white rounded-full flex items-center justify-center text-sm font-bold">3</div>
                  <div>
                    <h4 className="font-medium text-gray-900 dark:text-white">Elite Program Access</h4>
                    <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">Join our network and get promoted globally</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Program Benefits */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-8 sm:mb-12 px-2 sm:px-0">
            <div className="bg-white dark:bg-gray-800 p-4 sm:p-6 rounded-lg shadow-sm">
              <div className="p-3 bg-primary/10 text-primary rounded-lg w-fit mb-4">
                <Briefcase className="h-6 w-6" />
              </div>
              <h3 className="text-sm sm:text-base font-semibold text-gray-900 dark:text-white mb-2">Exclusive Internships</h3>
              <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">
                Access premium internship opportunities with Fortune 500 companies globally.
              </p>
            </div>

            <div className="bg-white dark:bg-gray-800 p-4 sm:p-6 rounded-lg shadow-sm">
              <div className="p-3 bg-primary/10 text-primary rounded-lg w-fit mb-4">
                <Star className="h-6 w-6" />
              </div>
              <h3 className="text-sm sm:text-base font-semibold text-gray-900 dark:text-white mb-2">Career Ready Profile</h3>
              <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">
                Build a professional profile with video resumes and skill assessments.
              </p>
            </div>

            <div className="bg-white dark:bg-gray-800 p-4 sm:p-6 rounded-lg shadow-sm">
              <div className="p-3 bg-primary/10 text-primary rounded-lg w-fit mb-4">
                <Eye className="h-6 w-6" />
              </div>
              <h3 className="text-sm sm:text-base font-semibold text-gray-900 dark:text-white mb-2">Global Visibility</h3>
              <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">
                Get noticed by international recruiters actively seeking top talent.
              </p>
            </div>

            <div className="bg-white dark:bg-gray-800 p-4 sm:p-6 rounded-lg shadow-sm">
              <div className="p-3 bg-primary/10 text-primary rounded-lg w-fit mb-4">
                <Building2 className="h-6 w-6" />
              </div>
              <h3 className="text-sm sm:text-base font-semibold text-gray-900 dark:text-white mb-2">Elite Network</h3>
              <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">
                Join an exclusive community of India's most promising student talent.
              </p>
            </div>
          </div>

          {/* Application Options */}
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
                Ready to Apply? Choose Your Path
              </h2>
              <p className="text-gray-600 dark:text-gray-400">
                Create an account to track your application or apply directly
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Quick Application Path */}
              <Card className="border-2 border-primary/20">
                <CardHeader className="text-center">
                  <div className="w-12 h-12 bg-primary text-white rounded-full flex items-center justify-center mx-auto mb-4">
                    <ChevronRight className="h-6 w-6" />
                  </div>
                  <CardTitle className="text-xl">Quick Application</CardTitle>
                  <p className="text-sm text-muted-foreground">Apply directly without creating an account first</p>
                </CardHeader>
                <CardContent className="text-center">
                  <Button 
                    size="lg" 
                    className="w-full mb-4"
                    onClick={() => window.location.href = '/student/form'}
                    data-testid="button-quick-apply"
                  >
                    Start Application Now
                    <ChevronRight className="ml-2 h-4 w-4" />
                  </Button>
                  <p className="text-xs text-gray-500">
                    Complete the full application form in one session
                  </p>
                </CardContent>
              </Card>

              {/* Account Creation Path */}
              <Card className="border-2">
                <CardHeader className="text-center">
                  <div className="w-12 h-12 bg-secondary text-white rounded-full flex items-center justify-center mx-auto mb-4">
                    <User className="h-6 w-6" />
                  </div>
                  <CardTitle className="text-xl">Create Account & Apply</CardTitle>
                  <p className="text-sm text-muted-foreground">Track your application status and save progress</p>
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
                        'Create Account & Apply'
                      )}
                    </Button>
                  </form>

                  <div className="mt-4 text-center">
                    <p className="text-xs text-gray-500">
                      Already have an account?{" "}
                      <button 
                        type="button" 
                        className="text-primary hover:underline"
                        onClick={() => setShowOtpLogin(true)}
                        data-testid="button-switch-to-login"
                      >
                        Sign in here
                      </button>
                    </p>
                  </div>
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