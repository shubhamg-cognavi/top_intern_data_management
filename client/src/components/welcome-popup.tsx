import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogOverlay, DialogTitle } from "@/components/ui/dialog";
import { Briefcase, Star, Eye, Building2, X, ChevronRight } from "lucide-react";
import cognaviLogo from "@assets/cognavi horizontal logo_1756411320047.png";

interface WelcomePopupProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function WelcomePopup({ isOpen, onClose }: WelcomePopupProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogOverlay className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm" />
      <DialogContent className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogTitle className="sr-only">Welcome to Cognavi - Launch Your Career</DialogTitle>
        <Card className="border-0 shadow-2xl">
          <CardHeader className="relative text-center p-8 bg-gradient-to-br from-primary/10 to-primary/5">
            <Button
              variant="ghost"
              size="sm"
              className="absolute top-4 right-4 text-muted-foreground hover:text-foreground"
              onClick={onClose}
              data-testid="button-close-welcome"
            >
              <X className="h-4 w-4" />
            </Button>
            
            <div className="flex justify-center mb-4">
              <img src={cognaviLogo} alt="Cognavi" className="h-8" />
            </div>
            
            <CardTitle className="text-3xl font-bold text-foreground mb-2">
              Launch Your Career in Tech & Design
            </CardTitle>
            <p className="text-lg text-muted-foreground max-w-md mx-auto">
              Showcase your skills and get shortlisted by over 10,000 leading companies actively hiring top talent.
            </p>
          </CardHeader>

          <CardContent className="p-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
              <div className="flex items-start space-x-4">
                <div className="p-3 bg-primary/10 text-primary">
                  <Briefcase className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground mb-2">Premium Internships</h3>
                  <p className="text-sm text-muted-foreground">
                    Access exclusive internship opportunities with top companies across India.
                  </p>
                </div>
              </div>

              <div className="flex items-start space-x-4">
                <div className="p-3 bg-primary/10 text-primary">
                  <Star className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground mb-2">Become Internship-Ready</h3>
                  <p className="text-sm text-muted-foreground">
                    Build a powerful profile with project showcases and video resumes that make you stand out.
                  </p>
                </div>
              </div>

              <div className="flex items-start space-x-4">
                <div className="p-3 bg-primary/10 text-primary">
                  <Eye className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground mb-2">Spotlight on Top Talent</h3>
                  <p className="text-sm text-muted-foreground">
                    Our platform highlights the most promising candidates, ensuring your profile gets noticed by recruiters.
                  </p>
                </div>
              </div>

              <div className="flex items-start space-x-4">
                <div className="p-3 bg-primary/10 text-primary">
                  <Building2 className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground mb-2">Access 10,000+ Companies</h3>
                  <p className="text-sm text-muted-foreground">
                    Get your profile in front of our exclusive network of verified companies hiring for top tech and design roles.
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-primary/5 p-6 mb-6 border-l-4 border-primary">
              <h3 className="font-semibold text-foreground mb-2">
                🎯 Why Choose Cognavi
              </h3>
              <p className="text-sm text-muted-foreground">
                Join a curated community of India's top student talent from premier universities and get on the fast track to your dream career.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              <Button 
                size="lg" 
                className="flex-1"
                onClick={onClose}
                data-testid="button-start-application"
              >
                Start Your Application
                <ChevronRight className="ml-2 h-4 w-4" />
              </Button>
              <Button 
                variant="outline" 
                size="lg"
                onClick={onClose}
                data-testid="button-learn-more"
              >
                Learn More
              </Button>
            </div>

            <div className="text-center mt-6">
              <p className="text-xs text-muted-foreground">
                Already registered? <a href="/student/login" className="text-primary cursor-pointer hover:underline">Sign in to your account</a>
              </p>
            </div>
          </CardContent>
        </Card>
      </DialogContent>
    </Dialog>
  );
}