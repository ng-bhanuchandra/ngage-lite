import React from "react";
import { Button } from "@/components/ui/button";
import { Check, Crown, Mail, MessageSquare, Phone } from "lucide-react";
import { Link } from "react-router-dom";

const SubscriptionPage: React.FC = () => {
    return (
        <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto">
                <div className="text-center mb-16">
                    <h1 className="text-4xl font-bold text-gray-900 mb-4 flex items-center justify-center">
                        <Crown className="mr-2 h-8 w-8 text-yellow-500" />
                        Premium Subscription Plans
                    </h1>
                    <p className="text-xl text-gray-600 max-w-3xl mx-auto">
                        Upgrade your experience with our premium features and take your virtual classrooms to the next level.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-16">
                    {/* Basic Plan */}
                    <div className="bg-white rounded-lg shadow-lg overflow-hidden border border-gray-200">
                        <div className="p-6 border-b border-gray-200">
                            <h2 className="text-2xl font-semibold text-gray-800">Basic</h2>
                            <p className="text-gray-600 mt-1">For individual instructors</p>
                            <div className="mt-4">
                                <span className="text-4xl font-bold text-gray-900">Free</span>
                            </div>
                        </div>
                        <div className="p-6">
                            <ul className="space-y-4">
                                <li className="flex items-start">
                                    <Check className="h-5 w-5 text-green-500 mr-2 flex-shrink-0 mt-0.5" />
                                    <span>Basic virtual classroom features</span>
                                </li>
                                <li className="flex items-start">
                                    <Check className="h-5 w-5 text-green-500 mr-2 flex-shrink-0 mt-0.5" />
                                    <span>Up to 10 participants per session</span>
                                </li>
                                <li className="flex items-start">
                                    <Check className="h-5 w-5 text-green-500 mr-2 flex-shrink-0 mt-0.5" />
                                    <span>30 minutes of recording time</span>
                                </li>
                                <li className="flex items-start">
                                    <Check className="h-5 w-5 text-green-500 mr-2 flex-shrink-0 mt-0.5" />
                                    <span>Standard support</span>
                                </li>
                            </ul>
                        </div>
                        <div className="p-6 border-t border-gray-200 bg-gray-50">
                            <Button variant="outline" className="w-full">
                                Current Plan
                            </Button>
                        </div>
                    </div>

                    {/* Premium Plan */}
                    <div className="bg-white rounded-lg shadow-xl overflow-hidden border-2 border-primary transform scale-105">
                        <div className="p-6 border-b border-gray-200 bg-primary/10">
                            <div className="flex justify-between items-center">
                                <div>
                                    <h2 className="text-2xl font-semibold text-gray-800">Premium</h2>
                                    <p className="text-gray-600 mt-1">For professional educators</p>
                                </div>
                                <span className="bg-primary text-white text-xs font-semibold px-3 py-1 rounded-full">
                                    POPULAR
                                </span>
                            </div>
                            <div className="mt-4">
                                <span className="text-4xl font-bold text-gray-900">Contact Us</span>
                                <span className="text-gray-500 ml-2">for pricing</span>
                            </div>
                        </div>
                        <div className="p-6">
                            <ul className="space-y-4">
                                <li className="flex items-start">
                                    <Check className="h-5 w-5 text-green-500 mr-2 flex-shrink-0 mt-0.5" />
                                    <span>All Basic features</span>
                                </li>
                                <li className="flex items-start">
                                    <Check className="h-5 w-5 text-green-500 mr-2 flex-shrink-0 mt-0.5" />
                                    <span>Up to 50 participants per session</span>
                                </li>
                                <li className="flex items-start">
                                    <Check className="h-5 w-5 text-green-500 mr-2 flex-shrink-0 mt-0.5" />
                                    <span><strong>Whiteboard and Annotation tools</strong></span>
                                </li>
                                <li className="flex items-start">
                                    <Check className="h-5 w-5 text-green-500 mr-2 flex-shrink-0 mt-0.5" />
                                    <span>Unlimited recording time</span>
                                </li>
                                <li className="flex items-start">
                                    <Check className="h-5 w-5 text-green-500 mr-2 flex-shrink-0 mt-0.5" />
                                    <span>Priority support</span>
                                </li>
                            </ul>
                        </div>
                        <div className="p-6 border-t border-gray-200 bg-gray-50">
                            <Button className="w-full" onClick={() => document.getElementById('contact-section')?.scrollIntoView({ behavior: 'smooth' })}>
                                Upgrade Now
                            </Button>
                        </div>
                    </div>

                    {/* Enterprise Plan */}
                    <div className="bg-white rounded-lg shadow-lg overflow-hidden border border-gray-200">
                        <div className="p-6 border-b border-gray-200">
                            <h2 className="text-2xl font-semibold text-gray-800">Enterprise</h2>
                            <p className="text-gray-600 mt-1">For institutions</p>
                            <div className="mt-4">
                                <span className="text-4xl font-bold text-gray-900">Custom</span>
                                <span className="text-gray-500 ml-2">pricing</span>
                            </div>
                        </div>
                        <div className="p-6">
                            <ul className="space-y-4">
                                <li className="flex items-start">
                                    <Check className="h-5 w-5 text-green-500 mr-2 flex-shrink-0 mt-0.5" />
                                    <span>All Premium features</span>
                                </li>
                                <li className="flex items-start">
                                    <Check className="h-5 w-5 text-green-500 mr-2 flex-shrink-0 mt-0.5" />
                                    <span>Unlimited participants</span>
                                </li>
                                <li className="flex items-start">
                                    <Check className="h-5 w-5 text-green-500 mr-2 flex-shrink-0 mt-0.5" />
                                    <span>Custom branding</span>
                                </li>
                                <li className="flex items-start">
                                    <Check className="h-5 w-5 text-green-500 mr-2 flex-shrink-0 mt-0.5" />
                                    <span>Advanced analytics</span>
                                </li>
                                <li className="flex items-start">
                                    <Check className="h-5 w-5 text-green-500 mr-2 flex-shrink-0 mt-0.5" />
                                    <span>Dedicated account manager</span>
                                </li>
                            </ul>
                        </div>
                        <div className="p-6 border-t border-gray-200 bg-gray-50">
                            <Button variant="outline" className="w-full" onClick={() => document.getElementById('contact-section')?.scrollIntoView({ behavior: 'smooth' })}>
                                Contact Sales
                            </Button>
                        </div>
                    </div>
                </div>

                {/* FAQ Section */}
                <div className="mb-16">
                    <h2 className="text-3xl font-bold text-center mb-8">Frequently Asked Questions</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="bg-white p-6 rounded-lg shadow">
                            <h3 className="text-xl font-semibold mb-2">How do I upgrade my subscription?</h3>
                            <p className="text-gray-600">
                                Contact our support team using the form below. Our team will reach out to you with detailed instructions on how to upgrade your account.
                            </p>
                        </div>
                        <div className="bg-white p-6 rounded-lg shadow">
                            <h3 className="text-xl font-semibold mb-2">Can I downgrade my plan later?</h3>
                            <p className="text-gray-600">
                                Yes, you can change your subscription at any time. Please contact our support team for assistance with plan changes.
                            </p>
                        </div>
                        <div className="bg-white p-6 rounded-lg shadow">
                            <h3 className="text-xl font-semibold mb-2">Do you offer educational discounts?</h3>
                            <p className="text-gray-600">
                                Yes, we offer special pricing for educational institutions. Please contact our sales team for more information.
                            </p>
                        </div>
                        <div className="bg-white p-6 rounded-lg shadow">
                            <h3 className="text-xl font-semibold mb-2">Are there any long-term commitments?</h3>
                            <p className="text-gray-600">
                                We offer both monthly and annual billing cycles. Annual subscriptions come with a discount but require a one-year commitment.
                            </p>
                        </div>
                    </div>
                </div>

                {/* Contact Us Section */}
                <div id="contact-section" className="bg-white rounded-lg shadow-lg p-8">
                    <h2 className="text-3xl font-bold text-center mb-8">Contact Us to Upgrade</h2>
                    <p className="text-center text-gray-600 mb-8 max-w-3xl mx-auto">
                        Ready to take your virtual classroom experience to the next level? Our team is here to help you choose the right plan for your needs. Fill out the form below and we'll get back to you within 24 hours.
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="space-y-6">
                            <div className="flex items-center p-4 bg-gray-50 rounded-lg">
                                <Phone className="h-6 w-6 text-primary mr-4" />
                                <div>
                                    <h3 className="font-semibold">Call Us</h3>
                                    <p className="text-gray-600">+1 (800) 123-4567</p>
                                </div>
                            </div>

                            <div className="flex items-center p-4 bg-gray-50 rounded-lg">
                                <Mail className="h-6 w-6 text-primary mr-4" />
                                <div>
                                    <h3 className="font-semibold">Email Us</h3>
                                    <p className="text-gray-600">sales@example.com</p>
                                </div>
                            </div>

                            <div className="flex items-center p-4 bg-gray-50 rounded-lg">
                                <MessageSquare className="h-6 w-6 text-primary mr-4" />
                                <div>
                                    <h3 className="font-semibold">Live Chat</h3>
                                    <p className="text-gray-600">Available 9 AM - 5 PM ET</p>
                                </div>
                            </div>
                        </div>

                        <form className="space-y-4">
                            <div>
                                <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                                <input
                                    type="text"
                                    id="name"
                                    className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-primary focus:border-primary"
                                    placeholder="Your name"
                                />
                            </div>

                            <div>
                                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
                                <input
                                    type="email"
                                    id="email"
                                    className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-primary focus:border-primary"
                                    placeholder="your.email@example.com"
                                />
                            </div>

                            <div>
                                <label htmlFor="plan" className="block text-sm font-medium text-gray-700 mb-1">Interested In</label>
                                <select
                                    id="plan"
                                    className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-primary focus:border-primary"
                                >
                                    <option value="premium">Premium Plan</option>
                                    <option value="enterprise">Enterprise Plan</option>
                                    <option value="custom">Custom Solution</option>
                                </select>
                            </div>

                            <div>
                                <label htmlFor="message" className="block text-sm font-medium text-gray-700 mb-1">Message</label>
                                <textarea
                                    id="message"
                                    rows={4}
                                    className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-primary focus:border-primary"
                                    placeholder="Tell us about your needs and any questions you have"
                                ></textarea>
                            </div>

                            <Button className="w-full" type="submit">
                                Send Message
                            </Button>

                            <p className="text-xs text-gray-500 text-center">
                                By submitting this form, you agree to our <a href="#" className="text-primary">Privacy Policy</a> and <a href="#" className="text-primary">Terms of Service</a>.
                            </p>
                        </form>
                    </div>
                </div>

                <div className="mt-10 text-center">
                    <Link to="/" className="text-primary hover:underline">
                        Return to Dashboard
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default SubscriptionPage;
