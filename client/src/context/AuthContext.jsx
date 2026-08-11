import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  getCurrentUser,
  loginCustomer,
  registerCustomer,
} from "../services/authService.js";

/*
 * Create the authentication context.
 *
 * The context will make authentication information available
 * to components such as LoginPage, ProtectedRoute and dashboards.
 */
const AuthContext = createContext(null);

/*
 * localStorage keys are kept in constants to avoid spelling
 * the same strings differently in different parts of the app.
 */
const TOKEN_STORAGE_KEY = "hotel_auth_token";
const USER_STORAGE_KEY = "hotel_authenticated_user";

/*
 * AuthProvider wraps the whole application.
 *
 * Any component inside it can access:
 * - user
 * - token
 * - login()
 * - register()
 * - logout()
 * - authentication status
 */
export function AuthProvider({ children }) {
  /*
   * Load any previously saved token when the application starts.
   */
  const [token, setToken] = useState(() => {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  });

  /*
   * Load previously saved user information.
   */
  const [user, setUser] = useState(() => {
    const storedUser = localStorage.getItem(USER_STORAGE_KEY);

    if (!storedUser) {
      return null;
    }

    try {
      return JSON.parse(storedUser);
    } catch {
      /*
       * Remove damaged localStorage data instead of crashing.
       */
      localStorage.removeItem(USER_STORAGE_KEY);
      return null;
    }
  });

  /*
   * loading is true while checking whether a saved token is valid.
   */
  const [loading, setLoading] = useState(Boolean(token));

  /*
   * Save authentication information after registration or login.
   */
  function saveAuthentication(authData) {
    setToken(authData.token);
    setUser(authData.user);

    localStorage.setItem(TOKEN_STORAGE_KEY, authData.token);
    localStorage.setItem(
      USER_STORAGE_KEY,
      JSON.stringify(authData.user),
    );
  }

  /*
   * Remove all authentication information.
   */
  function logout() {
    setToken(null);
    setUser(null);

    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
  }

  /*
   * Register a customer, then save the returned token and user.
   */
  async function register(customerData) {
    const authData = await registerCustomer(customerData);
    saveAuthentication(authData);
    return authData.user;
  }

  /*
   * Log in an existing user.
   */
  async function login(credentials) {
    const authData = await loginCustomer(credentials);
    saveAuthentication(authData);
    return authData.user;
  }

  /*
   * Verify a saved token with the backend whenever the application loads.
   *
   * This prevents the frontend from trusting a token that is expired,
   * invalid or belongs to a deactivated account.
   */
  useEffect(() => {
    async function verifyStoredAuthentication() {
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const response = await getCurrentUser(token);

        setUser(response.user);

        localStorage.setItem(
          USER_STORAGE_KEY,
          JSON.stringify(response.user),
        );
      } catch {
        /*
         * If verification fails, remove the expired or invalid session.
         */
        logout();
      } finally {
        setLoading(false);
      }
    }

    verifyStoredAuthentication();
  }, [token]);

  /*
   * useMemo avoids recreating the context value unnecessarily
   * on every render.
   */
  const contextValue = useMemo(
    () => ({
      user,
      token,
      loading,
      isAuthenticated: Boolean(user && token),
      register,
      login,
      logout,
    }),
    [user, token, loading],
  );

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
}

/*
 * Custom hook used by components that need authentication data.
 *
 * Instead of importing AuthContext and useContext separately,
 * components can simply call useAuth().
 */
export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside an AuthProvider.",
    );
  }

  return context;
}