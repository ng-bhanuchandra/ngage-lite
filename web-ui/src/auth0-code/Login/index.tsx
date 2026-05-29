"use client"

import { Link } from "react-router-dom";
import { Button } from "../../componentsv2/ui/button";
import { Input } from "../../componentsv2/ui/input";
import { TiltCard } from "../../componentsv2/ui/tilt-card";
import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useNavigation } from "react-router-dom";

/**
 * Login page component
 * Provides a clean, modern login experience with social login options
 * Features responsive design with elegant visual elements
 */
export default function LoginPage() {
//   const { signInWithGoogle, signInWithEmail } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [invitationCode, setInvitationCode] = useState("");
  const [studentName, setStudentName] = useState("");
  const [showInvitationInput, setShowInvitationInput] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const studentNameInputRef = useRef<HTMLInputElement>(null);

  // Auto-focus name field when invitation form appears
  useEffect(() => {
    if (showInvitationInput && studentNameInputRef.current) {
      // Short timeout to ensure the DOM has updated
      setTimeout(() => {
        studentNameInputRef.current?.focus();
      }, 50);
    }
  }, [showInvitationInput]);

  // Handle Google sign in
  const handleGoogleSignIn = async () => {
    try {
      setLoading(true);
      setError("");
    //   await signInWithGoogle();
      navigate("/dashboard");
    } catch (error: any) {
      console.error("Google sign in error:", error);
      setError(error.message || "Failed to sign in with Google");
    } finally {
      setLoading(false);
    }
  };

  // Handle email/password sign in
  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email || !password) {
      setError("Please enter both email and password");
      return;
    }
    
    try {
      setLoading(true);
      setError("");
    //   await signInWithEmail(email, password);
      navigate("/dashboard");
    } catch (error: any) {
      console.error("Email sign in error:", error);
      setError(error.message || "Failed to sign in with email and password");
    } finally {
      setLoading(false);
    }
  };

  // Handle invitation code submission
  const handleInvitationCodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!invitationCode) {
      setError("Please enter an invitation code");
      return;
    }
    
    if (!studentName) {
      setError("Please enter your name");
      return;
    }
    
    try {
      setLoading(true);
      setError("");
      
      // Here you would validate the invitation code with your backend
      // For now, we'll just simulate a successful connection
      console.log("Connecting with invitation code:", invitationCode);
      console.log("Student name:", studentName);
      
      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // If successful, redirect to the dashboard or a specific page for invited students
      navigate("/dashboard");
    } catch (error: any) {
      console.error("Invitation code error:", error);
      setError(error.message || "Failed to connect with invitation code");
    } finally {
      setLoading(false);
    }
  };

  // Toggle invitation code input
  const toggleInvitationInput = () => {
    setShowInvitationInput(!showInvitationInput);
    setError(""); // Clear any previous errors
  };

  return (
    <div className="flex-1 flex items-center justify-center relative lg:pt-24">
      
      {/* Educational design elements in background */}
      <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
        {/* Books */}
        <div className="absolute top-[15%] left-[10%] w-8 h-10 border-2 border-primary/30 rounded-sm rotate-12 animate-float-slow"></div>
        <div className="absolute top-[45%] right-[15%] w-10 h-12 border-2 border-secondary/30 rounded-sm -rotate-12 animate-float-slow delay-300"></div>
        
        {/* Graduation cap */}
        <div className="absolute bottom-[20%] left-[20%] opacity-30 animate-float-slow delay-700">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 4L3 9L12 14L21 9L12 4Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M19 11V16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M7 10.5V15.5C7 15.5 9 17.5 12 17.5C15 17.5 17 15.5 17 15.5V10.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
        
        {/* Light bulb - idea */}
        <div className="absolute top-[30%] right-[10%] opacity-30 animate-float-slow delay-500">
          <svg width="36" height="36" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M9 21L17 3M12 3C8.68629 3 6 5.68629 6 9C6 11.2208 7.21497 13.1599 9 14.1973V17C9 17.5523 9.44772 18 10 18H14C14.5523 18 15 17.5523 15 17V14.1973C16.785 13.1599 18 11.2208 18 9C18 5.68629 15.3137 3 12 3Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
        
        {/* Calculator */}
        <div className="absolute bottom-[30%] right-[25%] opacity-30 animate-float-slow delay-200">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="4" y="3" width="16" height="18" rx="2" stroke="currentColor" strokeWidth="2"/>
            <line x1="8" y1="7" x2="16" y2="7" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            <line x1="8" y1="11" x2="10" y2="11" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            <line x1="14" y1="11" x2="16" y2="11" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            <line x1="8" y1="15" x2="10" y2="15" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            <line x1="14" y1="15" x2="16" y2="15" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
          </svg>
        </div>
        
        {/* Atom - science */}
        <div className="absolute top-[60%] left-[15%] opacity-30 animate-float-slow delay-1000">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2"/>
            <path d="M12 5C15.866 5 19 8.13401 19 12C19 15.866 15.866 19 12 19" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            <path d="M12 19C8.13401 19 5 15.866 5 12C5 8.13401 8.13401 5 12 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeDasharray="2 4"/>
          </svg>
        </div>
        
        {/* Code brackets */}
        <div className="absolute top-[10%] right-[30%] opacity-30 animate-float-slow delay-150">
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M9 21L17 3M7 8L3 12L7 16M17 8L21 12L17 16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
      </div>
    
      {/* Content container with proper vertical centering */}
      <div className="flex w-full max-w-7xl mx-auto z-10 items-center">
        {/* Left section with illustration and heading */}
        <div className="hidden md:flex md:w-1/2 bg-muted/20 flex-col justify-center items-center p-10 relative">
          <div className="max-w-md">
            <div className="mb-8">
              <img 
                src="/images/bgs/login-hero.png" 
                alt="EdTech learning illustration"
                width={400}
                height={400}
                className="mx-auto"
                loading="eager"
              />
            </div>
            
            <h1 className="text-4xl font-bold text-primary mb-4">
              Secure access to your EdTech learning workspace.
            </h1>
            
            <p className="text-muted-foreground">
              Access courses, track progress, and engage with interactive learning materials.
            </p>
          </div>
        </div>
        
        {/* Right section with login form */}
        <div className="w-full md:w-1/2 flex justify-center items-center p-4 md:p-10 z-10 relative">
          <div className="w-full max-w-sm relative">
            {/* Decorative elements */}
            <div className="absolute -top-6 -left-6 w-20 h-20 bg-primary/10 rounded-full blur-xl"></div>
            <div className="absolute -bottom-6 -right-6 w-20 h-20 bg-primary/10 rounded-full blur-xl"></div>
            
            {/* Card with gradient border */}
            <TiltCard className="relative p-[1px] rounded-2xl bg-gradient-to-b from-primary/20 via-primary/10 to-secondary/20 shadow-xl overflow-hidden">
              {/* Inner card with glass effect */}
              <div className="bg-background/60 backdrop-blur-md rounded-2xl p-8 relative overflow-hidden">
                {/* Floating shapes */}
                <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full translate-x-16 -translate-y-16"></div>
                <div className="absolute bottom-0 left-0 w-32 h-32 bg-secondary/5 rounded-full -translate-x-16 translate-y-16"></div>
                
                <div className="space-y-6 relative">
                  {/* Header */}
                  <div className="text-center">
                    <h2 className="text-2xl font-bold tracking-tight bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">Welcome back!</h2>
                    <p className="text-sm text-muted-foreground mt-1">
                      Sign in to continue to your learning journey
                    </p>
                  </div>
                  
                  {/* Error message */}
                  {error && (
                    <div className="p-3 rounded-md bg-destructive/10 border border-destructive/20 text-destructive text-sm">
                      {error}
                    </div>
                  )}
                  
                  {/* Social login options */}
                    <div className="grid gap-2">
                    <Button
                      variant="outline" 
                      className="w-full relative overflow-hidden group border border-primary/20 hover:border-primary/40 transition-all"
                      onClick={handleGoogleSignIn}
                      disabled={loading}
                    >
                      <div className="absolute inset-0 w-0 bg-gradient-to-r from-primary/10 to-primary/5 group-hover:w-full transition-all duration-300"></div>
                      <img 
                      src="/images/logos/google.svg" 
                      alt="Google logo" 
                      width={18} 
                      height={18} 
                      className="mr-2"
                      />
                      <span className="relative">
                      {loading ? "Signing in..." : "Continue with Google"}
                      </span>
                    </Button>
                    
                    {/* Apple login button - temporarily hidden
                    <Button 
                      variant="outline" 
                      className="w-full relative overflow-hidden group border border-primary/20 hover:border-primary/40 transition-all"
                      disabled={loading}
                    >
                      <div className="absolute inset-0 w-0 bg-gradient-to-r from-primary/10 to-primary/5 group-hover:w-full transition-all duration-300"></div>
                      <img 
                        src="/images/logos/apple.svg" 
                        alt="Apple logo" 
                        width={18} 
                        height={18} 
                        className="mr-2"
                      />
                      <span className="relative">Continue with Apple</span>
                    </Button>
                    */}
                    
                    {/* <Button 
                      variant="outline" 
                      className="w-full relative overflow-hidden group border border-primary/20 hover:border-primary/40 transition-all"
                      onClick={toggleInvitationInput}
                      disabled={loading}
                    >
                      <div className="absolute inset-0 w-0 bg-gradient-to-r from-primary/10 to-primary/5 group-hover:w-full transition-all duration-300"></div>
                      <svg 
                        xmlns="http://www.w3.org/2000/svg" 
                        width="18" 
                        height="18" 
                        viewBox="0 0 24 24" 
                        fill="none" 
                        stroke="currentColor" 
                        strokeWidth="2" 
                        strokeLinecap="round" 
                        strokeLinejoin="round" 
                        className="mr-2"
                      >
                        <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                        <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                      </svg>
                      <span className="relative">
                        {showInvitationInput ? "Hide invitation code" : "Connect with invitation code"}
                      </span>
                    </Button> */}
                    
                    {/* Divider */}
                    <div className="relative flex items-center">
                      <div className="flex-grow border-t border-primary/20"></div>
                      <span className="px-4 text-sm text-muted-foreground">Or continue with</span>
                      <div className="flex-grow border-t border-primary/20"></div>
                    </div>
                    </div>
                  
                  {/* Login form - shown when not in invitation mode */}
                  {!showInvitationInput && (
                    <form className="space-y-4" onSubmit={handleEmailSignIn}>
                      <div className="space-y-2">
                        <div className="relative">
                          <Input
                            type="email"
                            id="email"
                            placeholder="Email address"
                            autoCapitalize="none"
                            autoComplete="email"
                            required
                            className="pr-10 bg-white border-primary/20 focus:border-primary/50 transition-all"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            disabled={loading}
                          />
                          <div className="absolute right-3 top-1/2 -translate-y-1/2 text-primary">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <rect width="20" height="16" x="2" y="4" rx="2" />
                              <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                            </svg>
                          </div>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <div className="relative">
                          <Input
                            type="password"
                            id="password"
                            placeholder="Password"
                            autoCapitalize="none"
                            autoComplete="current-password"
                            required
                            className="pr-10 bg-white border-primary/20 focus:border-primary/50 transition-all"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            disabled={loading}
                          />
                          <div className="absolute right-3 top-1/2 -translate-y-1/2 text-primary">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                            </svg>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <div className="relative inline-flex items-center">
                            <input
                              type="checkbox"
                              id="remember"
                              className="peer h-4 w-4 shrink-0 rounded-sm border border-primary/30 ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 checked:bg-primary checked:border-primary"
                            />
                            <svg
                              className="absolute h-4 w-4 opacity-0 peer-checked:opacity-100 pointer-events-none text-primary-foreground left-0.5 top-0.5"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <polyline points="20 6 9 17 4 12" />
                            </svg>
                          </div>
                          <label
                            htmlFor="remember"
                            className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                          >
                            Remember me
                          </label>
                        </div>
                        <Link
                          to="/forgot-password"
                          className="text-sm text-primary hover:text-primary/80 transition-colors"
                        >
                          Forgot password?
                        </Link>
                      </div>
                      <div className="text-center text-sm text-muted-foreground">
                        <p>
                          I agree to{" "}
                          <Link to="/terms" className="text-primary hover:text-primary/80 transition-colors">
                            terms & conditions
                          </Link>{" "}
                          and{" "}
                          <Link to="/privacy" className="text-primary hover:text-primary/80 transition-colors">
                            privacy policy
                          </Link>
                        </p>
                      </div>
                      <Button 
                        type="submit" 
                        className="w-full bg-gradient-to-r from-primary to-secondary hover:from-primary/90 hover:to-secondary/90 transition-all duration-300"
                        disabled={loading}
                      >
                        {loading ? "Signing in..." : "Sign In"}
                      </Button>
                    </form>
                  )}
                  
                  {/* Invitation code form - shown when in invitation mode */}
                  {showInvitationInput && (
                    <form className="space-y-4" onSubmit={handleInvitationCodeSubmit}>
                      <div className="text-center mb-2">
                        <h3 className="text-lg font-semibold text-primary">Join with Invitation Code</h3>
                        <p className="text-sm text-muted-foreground">Enter your details to join the class</p>
                      </div>
                      
                      <div className="space-y-2">
                        <div className="relative">
                          <Input
                            type="text"
                            id="studentName"
                            placeholder="Your full name"
                            autoCapitalize="words"
                            autoComplete="name"
                            required
                            className="pr-10 bg-white border-primary/20 focus:border-primary/50 transition-all"
                            value={studentName}
                            onChange={(e) => setStudentName(e.target.value)}
                            ref={studentNameInputRef}
                            disabled={loading}
                          />
                          <div className="absolute right-3 top-1/2 -translate-y-1/2 text-primary/40">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                              <circle cx="12" cy="7" r="4"></circle>
                            </svg>
                          </div>
                        </div>
                      </div>
                      
                      <div className="space-y-2">
                        <div className="relative">
                          <Input
                            type="text"
                            id="invitationCode"
                            placeholder="Invitation code"
                            autoCapitalize="none"
                            autoComplete="off"
                            required
                            className="pr-10 bg-white border-primary/20 focus:border-primary/50 transition-all"
                            value={invitationCode}
                            onChange={(e) => setInvitationCode(e.target.value)}
                            disabled={loading}
                          />
                          <div className="absolute right-3 top-1/2 -translate-y-1/2 text-primary/40">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                              <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                            </svg>
                          </div>
                        </div>
                      </div>
                      
                      <Button 
                        type="submit" 
                        className="w-full bg-gradient-to-r from-primary to-secondary hover:from-primary/90 hover:to-secondary/90 transition-all duration-300"
                        disabled={loading}
                      >
                        {loading ? "Connecting..." : "Join Class"}
                      </Button>
                      
                      <div className="text-center">
                        <button
                          type="button"
                          className="text-sm text-primary hover:text-primary/80 transition-colors"
                          onClick={toggleInvitationInput}
                        >
                          Back to login
                        </button>
                      </div>
                    </form>
                  )}
                  
                  {/* <div className="text-center text-sm">
                    <p>
                      Don't have an account?{" "}
                      <Link to="/register" className="text-primary font-medium hover:text-primary/80 transition-colors">
                        Sign up
                      </Link>
                    </p>
                  </div> */}
                </div>
              </div>
            </TiltCard>
          </div>
        </div>
      </div>
    </div>
  );
}
