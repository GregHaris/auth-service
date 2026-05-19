export interface SignInFormProps {
  switchToSignUp: () => void;
  onSignInSuccess?: () => void;
  onClose: () => void;
}

export type InputFieldProps = {
  type: string;
  name: string;
  id: string;
  label: string;
  placeholder?: string;
  defaultValue?: string;
};

export interface SignUpFormProps {
  switchToSignIn: () => void;
  onSignInSuccess?: () => void;
  onClose: () => void;
}

export interface AuthModalProps {
  onClose: () => void;
  onSignInSuccess?: () => void;
  defaultMode?: 'signIn' | 'signUp';
}
