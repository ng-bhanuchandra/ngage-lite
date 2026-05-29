import { Toaster } from "@/components/ui/toaster";
import Layout from "./layout";
import DialogProvider from "./providers/ModalContext";
import UserSettingsProvider from "./providers/UserSettingsContext";
import UserDetailsProvider from "./providers/UserDetailsProvider";
import Modal from "./components/Modal";
import Auth0ProviderWithNavigate from "./providers/Auth0Provider"; //  TO DO
import { AuthTokenProvider } from "./providers/AuthTokenProvider";
function App() {
  return (
    // <Auth0ProviderWithNavigate>
      // <AuthTokenProvider>
          <DialogProvider>
            <UserDetailsProvider>
              <UserSettingsProvider>
                <div className="w-full h-full">
                  <Toaster />
                  <Layout />
                  <Modal />
                </div>
              </UserSettingsProvider>
            </UserDetailsProvider>
          </DialogProvider>
      // </AuthTokenProvider>
    // </Auth0ProviderWithNavigate>
  );
}

export default App;
