import { Pencil, Trash, X, AlertCircle } from "lucide-react";
import { Button } from "../../shadcn/components/ui/button";
import { useState, useEffect } from "react";
import { Input } from "../../shadcn/components/ui/input";
import { Alert, AlertDescription } from "../../shadcn/components/ui/alert";

export default function SessionInvitesList({ invites = [], onEditInvite, onRemoveInvite, onClose, refreshSessions }) {
  const [editingIndex, setEditingIndex] = useState(-1);
  const [editValue, setEditValue] = useState('');
  const [originalInvites, setOriginalInvites] = useState([]);
  const [error, setError] = useState('');

  // Update our internal state when props change
  useEffect(() => {
    setOriginalInvites([...invites]);
  }, [invites]);

  if (!invites || invites.length === 0) {
    return (
      <div className="text-center py-4">
        <div className="flex justify-end">
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>
        No participants have been invited to this session.
      </div>
    );
  }

  const handleEditClick = (email, index) => {
    setEditingIndex(index);
    setEditValue(email);
    setError(''); // Clear any previous errors
  };

  const validateEmail = (email) => {
    // Comprehensive email validation
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    return emailRegex.test(email);
  };

  const handleSaveEdit = (index) => {
    const trimmedValue = editValue.trim();

    // Validation checks
    if (trimmedValue === '') {
      setError('Email cannot be empty');
      return;
    }

    if (!validateEmail(trimmedValue)) {
      setError('Please enter a valid email address');
      return;
    }

    // Check for duplicates
    const duplicateIndex = invites.findIndex((email, i) => 
      i !== index && email.toLowerCase() === trimmedValue.toLowerCase()
    );

    if (duplicateIndex !== -1) {
      setError('This email is already in the invite list');
      return;
    }

    // All checks passed, save the edit
    setError('');
    if (onEditInvite) {
      onEditInvite(trimmedValue, index);
      refreshSessions(); // Refresh sessions after editing
    }
    setEditingIndex(-1);
  };

  const handleCancelEdit = () => {
    setEditValue('');
    setEditingIndex(-1);
    setError('');
  };

  const handleRemove = (email, index) => {
    if (onRemoveInvite) {
      onRemoveInvite(email, index);
      refreshSessions(); // Refresh sessions after removing
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSaveEdit(editingIndex);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      handleCancelEdit();
    }
  };

  return (
    <div className="space-y-4">
      {error && (
        <Alert variant="destructive" className="mb-4">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="max-h-[400px] overflow-y-auto">
        <ul className="space-y-2">
          {invites.map((email, index) => (
            <li key={index} className="flex justify-between items-center border-b pb-2">
              {editingIndex === index ? (
                <div className="flex-1 flex items-center space-x-2">
                  <Input 
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    className="flex-1"
                    autoFocus
                    onKeyDown={handleKeyDown}
                    aria-label="Edit email address"
                  />
                  <div className="space-x-2">
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => handleSaveEdit(index)}
                    >
                      Save
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={handleCancelEdit}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <span className="break-all">{email}</span>
                  <div className="space-x-2 flex-shrink-0">
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => handleEditClick(email, index)}
                      title="Edit participant"
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button 
                      variant="destructive" 
                      size="sm"
                      onClick={() => handleRemove(email, index)}
                      title="Remove participant"
                    >
                      <Trash className="h-4 w-4"/>
                    </Button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
