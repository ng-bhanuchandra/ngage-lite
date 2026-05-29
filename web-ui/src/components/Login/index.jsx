import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useContext, useState } from "react";
import { getToken } from "../../api/session";
import { DialogContext } from "../../providers/ModalContext";
import { UserSettingsContext } from "../../providers/UserSettingsContext";
import SelectComponent from "../Select";
import { userRolesToDisplay } from "../../constants";
import { useNavigate } from "react-router-dom";
import { Alert, AlertDescription } from "@/componentsv2/ui/alert";

export default function Login() {
  const {
    username,
    setUsername,
    setAuthToken,
    role,
    setRole,
  } = useContext(UserSettingsContext);
  const { closeDialog } = useContext(DialogContext);
  const [_username, _setUsername] = useState(username);
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  // Email validation regex
  const isValidEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  // Form validation function
  const validateForm = () => {
    const newErrors = {};

    // Username validation
    if (!_username || _username.trim() === "") {
      newErrors.username = "Username is required";
    } else if (_username.trim().length < 3) {
      newErrors.username = "Username must be at least 3 characters long";
    } else if (_username.trim().length > 50) {
      newErrors.username = "Username must not exceed 50 characters";
    }

    // Email validation
    if (!email || email.trim() === "") {
      newErrors.email = "Email is required";
    } else if (!isValidEmail(email.trim())) {
      newErrors.email = "Please enter a valid email address";
    }

    // Role validation
    if (!role) {
      newErrors.role = "Please select a role";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleLocalModalSave = async (e) => {
    e.preventDefault();

    // Validate form
    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      if (_username !== username) {
        setUsername(_username);
      }

      let { result } = await getToken({
        username: _username.trim(),
        sub: _username.trim(),
        role: role ?? "STUDENT",
        givenName: "Student",
        surname: "Student",
        email: email.trim(),
      });

      const { token } = result;
      await setAuthToken(token);

      closeDialog();
      window.location.href = "/dashboard";
    } catch (error) {
      console.error("Login error:", error);
      setErrors({ submit: "Failed to login. Please try again." });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="h-screen flex items-center justify-center flex-col gap-2">
      <div className="lg:w-[400px] max-w-[350px] flex items-center justify-center flex-col gap-4 shadow-lg rounded-lg p-8">
        {errors.submit && (
          <Alert variant="destructive" className="w-full">
            <AlertDescription>{errors.submit}</AlertDescription>
          </Alert>
        )}

        <div className="grid w-full gap-y-2">
          <Label htmlFor="username">
            Username <span className="text-red-500">*</span>
          </Label>
          <Input
            id="username"
            onChange={(e) => {
              _setUsername(e.target.value);
              // Clear error when user starts typing
              if (errors.username) {
                setErrors({ ...errors, username: undefined });
              }
            }}
            defaultValue={_username}
            placeholder={"User Name"}
            className={errors.username ? "border-red-500" : ""}
          />
          {errors.username && (
            <span className="text-sm text-red-500">{errors.username}</span>
          )}
        </div>

        <div className="grid w-full gap-y-2">
          <Label htmlFor="Email">
            Email <span className="text-red-500">*</span>
          </Label>
          <Input
            id="Email"
            type="email"
            onChange={(e) => {
              setEmail(e.target.value);
              // Clear error when user starts typing
              if (errors.email) {
                setErrors({ ...errors, email: undefined });
              }
            }}
            defaultValue={email}
            placeholder={"Email Address"}
            className={errors.email ? "border-red-500" : ""}
          />
          {errors.email && (
            <span className="text-sm text-red-500">{errors.email}</span>
          )}
        </div>

        <div className="grid w-full gap-y-2">
          <Label htmlFor="Role">
            Role <span className="text-red-500">*</span>
          </Label>
          <SelectComponent
            id="Role"
            onChange={(value) => {
              setRole(value);
              // Clear error when user selects a role
              if (errors.role) {
                setErrors({ ...errors, role: undefined });
              }
            }}
            defaultValue={role}
            value={role}
            items={userRolesToDisplay}
          />
          {errors.role && (
            <span className="text-sm text-red-500">{errors.role}</span>
          )}
        </div>

        <Button
          type="submit"
          variant="default"
          fullWidth={true}
          onClick={handleLocalModalSave}
          disabled={isSubmitting}
        >
          {isSubmitting ? "Logging in..." : "Save"}
        </Button>
      </div>
    </div>
  );
}