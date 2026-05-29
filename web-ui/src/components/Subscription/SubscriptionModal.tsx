import React from "react";
import { Button } from "@/components/ui/button";
import { DialogClose } from "@radix-ui/react-dialog";
import { Crown } from "lucide-react";

interface SubscriptionModalProps {
    featureName?: string;
}

const SubscriptionModal: React.FC<SubscriptionModalProps> = ({
    featureName = "this feature"
}) => {

    // Function to redirect to subscription page
    const handleSubscribe = () => {
        // Redirect to subscription page or perform subscription logic here
        window.open("/subscription", "_blank"); // Open subscription page in a new tab
    };

    return (
        <div className="flex flex-col items-center p-4 gap-6">
            <div className="flex items-center justify-center p-4 bg-yellow-100 rounded-full">
                <Crown className="w-12 h-12 text-yellow-500" />
            </div>

            <div className="text-center">
                <h3 className="text-xl font-semibold mb-2">Premium Feature</h3>
                <p className="text-gray-600 mb-4">
                    Access to {featureName} requires a premium subscription. Upgrade now to unlock all premium features.
                </p>

                <div className="bg-gray-50 p-4 rounded-lg mb-4">
                    <h4 className="font-medium mb-2">Premium Benefits:</h4>
                    <ul className="text-sm text-left list-disc pl-5">
                        <li>Access to Whiteboard and Annotation tools</li>
                        <li>Extended recording time</li>
                        <li>Advanced analytics and reporting</li>
                        <li>Breakout rooms for group discussions</li>
                        <li>AI Transcripts and chat agent</li>
                        <li>Priority support</li>
                    </ul>
                </div>
            </div>

            <div className="flex gap-3 w-full">
                <DialogClose asChild>
                    <Button variant="outline" className="flex-1">
                        Maybe Later
                    </Button>
                </DialogClose>
                <Button onClick={handleSubscribe} className="flex-1">
                    Subscribe Now
                </Button>
            </div>
        </div>
    );
};

export default SubscriptionModal;
