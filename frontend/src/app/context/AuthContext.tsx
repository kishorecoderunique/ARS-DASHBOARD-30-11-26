
import {
  createContext,
  useContext,
  useState,
  ReactNode,
} from 'react';

interface RescuerUser {
  id: string;
  name: string;
  phone: string;
  email?: string;
}

interface AuthContextType {
  user: RescuerUser | null;
  login: (name: string, phone: string, id?: string) => void;
  updateEmail: (email: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(
  undefined
);

export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [user, setUser] = useState<RescuerUser | null>(() => {
    try {
      const saved = localStorage.getItem('rescuer_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // LOGIN
  const login = (name: string, phone: string, id?: string) => {
    const rescuerId =
      id || `rescuer_${phone.replace(/\D/g, '').slice(-4)}`;

    const existingEmail =
      user?.id === rescuerId ? user.email || '' : '';

    const newUser: RescuerUser = {
      id: rescuerId,
      name,
      phone,
      email: existingEmail,
    };

    setUser(newUser);

    localStorage.setItem(
      'rescuer_user',
      JSON.stringify(newUser)
    );
  };

  // UPDATE EMAIL
  const updateEmail = (email: string) => {
    setUser((previous) => {
      if (!previous) return previous;

      const updatedUser: RescuerUser = {
        ...previous,
        email: email.trim(),
      };

      localStorage.setItem(
        'rescuer_user',
        JSON.stringify(updatedUser)
      );

      return updatedUser;
    });
  };

  // LOGOUT
  const logout = () => {
    setUser(null);
    localStorage.removeItem('rescuer_user');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        updateEmail,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// CUSTOM AUTH HOOK
export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      'useAuth must be used within an AuthProvider'
    );
  }

  return context;
}
