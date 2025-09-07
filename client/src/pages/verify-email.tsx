import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle, XCircle, Loader2, Mail } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function VerifyEmail() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [verificationState, setVerificationState] = useState<
    'loading' | 'success' | 'error' | 'expired'
  >('loading');
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [canResend, setCanResend] = useState(false);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get('token');
    const emailParam = urlParams.get('email');

    if (!token || !emailParam) {
      setVerificationState('error');
      setMessage('Invalid verification link. Please check your email and try again.');
      return;
    }

    setEmail(emailParam);
    verifyEmail(token, emailParam);
  }, []);

  const verifyEmail = async (token: string, email: string) => {
    try {
      const response = await fetch(`/api/verify-email?token=${token}&email=${encodeURIComponent(email)}`);
      const data = await response.json();

      if (response.ok) {
        setVerificationState('success');
        setMessage(data.message);
        
        toast({
          title: "Email Verified!",
          description: "Your email has been successfully verified. You can now complete your profile.",
        });

        // Redirect to student form after a delay
        setTimeout(() => {
          setLocation('/student-form');
        }, 3000);
      } else {
        if (data.message.includes('expired')) {
          setVerificationState('expired');
          setCanResend(true);
        } else {
          setVerificationState('error');
        }
        setMessage(data.message);
      }
    } catch (error) {
      setVerificationState('error');
      setMessage('An error occurred while verifying your email. Please try again.');
      console.error('Verification error:', error);
    }
  };

  const handleResendVerification = async () => {
    if (!email) return;
    
    setResending(true);
    try {
      const response = await fetch('/api/resend-verification', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();

      if (response.ok) {
        toast({
          title: "Verification Email Sent",
          description: "A new verification email has been sent. Please check your inbox.",
        });
        setCanResend(false);
      } else {
        toast({
          title: "Error",
          description: data.message || "Failed to resend verification email.",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "An error occurred. Please try again.",
        variant: "destructive",
      });
    } finally {
      setResending(false);
    }
  };

  const getIcon = () => {
    switch (verificationState) {
      case 'loading':
        return <Loader2 className="h-16 w-16 text-blue-500 animate-spin" />;
      case 'success':
        return <CheckCircle className="h-16 w-16 text-green-500" />;
      case 'error':
      case 'expired':
        return <XCircle className="h-16 w-16 text-red-500" />;
      default:
        return <Mail className="h-16 w-16 text-gray-400" />;
    }
  };

  const getTitle = () => {
    switch (verificationState) {
      case 'loading':
        return 'Verifying Your Email...';
      case 'success':
        return 'Email Verified Successfully!';
      case 'expired':
        return 'Verification Link Expired';
      case 'error':
        return 'Verification Failed';
      default:
        return 'Email Verification';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            {getIcon()}
          </div>
          <CardTitle className="text-2xl">{getTitle()}</CardTitle>
          <CardDescription>
            {verificationState === 'loading' && 'Please wait while we verify your email address...'}
            {verificationState === 'success' && 'You will be redirected to complete your profile shortly.'}
            {verificationState === 'expired' && 'Your verification link has expired. You can request a new one below.'}
            {verificationState === 'error' && 'There was an issue verifying your email address.'}
          </CardDescription>
        </CardHeader>
        
        <CardContent className="space-y-4">
          <div className="text-center text-sm text-muted-foreground">
            {message}
          </div>

          {verificationState === 'success' && (
            <div className="text-center">
              <p className="text-sm text-muted-foreground mb-4">
                Redirecting you to complete your profile...
              </p>
              <Button 
                onClick={() => setLocation('/student-form')}
                className="w-full"
                data-testid="button-continue-profile"
              >
                Continue to Profile
              </Button>
            </div>
          )}

          {canResend && (
            <div className="text-center space-y-3">
              <p className="text-sm text-muted-foreground">
                Need a new verification link?
              </p>
              <Button 
                onClick={handleResendVerification}
                disabled={resending}
                variant="outline"
                className="w-full"
                data-testid="button-resend-verification"
              >
                {resending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Mail className="mr-2 h-4 w-4" />
                    Resend Verification Email
                  </>
                )}
              </Button>
            </div>
          )}

          {verificationState === 'error' && !canResend && (
            <div className="text-center">
              <Button 
                onClick={() => setLocation('/')}
                variant="outline"
                className="w-full"
                data-testid="button-back-home"
              >
                Back to Home
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}