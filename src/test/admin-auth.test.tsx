import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ACTIVE_STORE_SLUG } from "@/config/store.config";
import { WRONG_STORE_ACCOUNT_ERROR, isUserAuthorizedForStore } from "@/lib/tenant-auth";

const {
  authGetSessionMock,
  authSignInWithPasswordMock,
  authSignOutMock,
  authOnAuthStateChangeMock,
  mockSupabaseClient,
} = vi.hoisted(() => {
  const getSession = vi.fn();
  const getUser = vi.fn(async () => ({ data: { user: null }, error: null }));
  const signInWithPassword = vi.fn();
  const signOut = vi.fn(async () => ({ error: null }));
  const onAuthStateChange = vi.fn(() => ({
    data: { subscription: { unsubscribe: vi.fn() } },
  }));

  function createEmptyChain() {
    const chain: Record<string, unknown> = {
      select: vi.fn(() => chain),
      eq: vi.fn(() => chain),
      order: vi.fn(() => chain),
      maybeSingle: vi.fn(async () => ({ data: null, error: null })),
      insert: vi.fn(() => chain),
      then: (resolve: (value: unknown) => unknown, reject?: (reason: unknown) => unknown) =>
        Promise.resolve({ data: [], error: null }).then(resolve, reject),
    };
    return chain;
  }

  return {
    authGetSessionMock: getSession,
    authSignInWithPasswordMock: signInWithPassword,
    authSignOutMock: signOut,
    authOnAuthStateChangeMock: onAuthStateChange,
    mockSupabaseClient: {
      from: vi.fn(() => createEmptyChain()),
      storage: {
        from: vi.fn(() => ({
          upload: vi.fn(async () => ({ data: { path: "" }, error: null })),
          remove: vi.fn(async () => ({ data: [], error: null })),
          getPublicUrl: vi.fn((path: string) => ({ data: { publicUrl: path } })),
        })),
      },
      auth: {
        getSession,
        getUser,
        signInWithPassword,
        signOut,
        onAuthStateChange,
      },
    },
  };
});

vi.mock("@/lib/supabase", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/supabase")>();
  return {
    ...actual,
    isSupabaseConfigured: true,
    supabase: mockSupabaseClient,
    requireSupabase: () => mockSupabaseClient,
  };
});

vi.mock("@tanstack/react-router", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@tanstack/react-router")>();
  return {
    ...actual,
    Link: ({ to, children, ...props }: { to: string; children: React.ReactNode }) => (
      <a href={to} {...props}>
        {children}
      </a>
    ),
  };
});

import { AuthProvider } from "@/lib/auth-context";
import { AdminPanel } from "@/components/admin-panel";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { signInAdmin } from "@/services/authService";
import { useAuth } from "@/lib/auth-context";

function AdminGateHarness() {
  const { authState, loading } = useAuth();
  if (loading) return <div>Carregando...</div>;
  if (!authState.authenticated) return <AdminLoginForm />;
  return <AdminPanel />;
}

describe("Admin Auth & Multi-Tenant Gate", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("validates store_slug and is_super_admin rules correctly", () => {
    expect(isUserAuthorizedForStore({ store_slug: ACTIVE_STORE_SLUG })).toBe(true);
    expect(isUserAuthorizedForStore({ store_slug: "outra-loja" })).toBe(false);
    expect(isUserAuthorizedForStore({ store_slug: "outra-loja", is_super_admin: true })).toBe(true);
    expect(isUserAuthorizedForStore({ store_slug: "outra-loja", role: "super_admin" })).toBe(true);
    expect(isUserAuthorizedForStore({ store_slug: "*" })).toBe(true);
  });

  it("blocks login and signs out when user belongs to another store", async () => {
    authSignInWithPasswordMock.mockResolvedValueOnce({
      data: {
        user: {
          id: "u-other",
          email: "dona@outra.com",
          user_metadata: { store_slug: "outra-loja" },
          app_metadata: {},
        },
      },
      error: null,
    });

    await expect(signInAdmin("dona@outra.com", "123456")).rejects.toThrow(
      WRONG_STORE_ACCOUNT_ERROR,
    );
    expect(authSignOutMock).toHaveBeenCalledTimes(1);
  });

  it("shows login form on /admin when unauthenticated and unlocks full AdminPanel after signInWithPassword", async () => {
    authGetSessionMock.mockResolvedValueOnce({
      data: { session: null },
      error: null,
    });

    authSignInWithPasswordMock.mockResolvedValueOnce({
      data: {
        user: {
          id: "u-admin",
          email: "admin@ryanboutique.com.br",
          user_metadata: { store_slug: ACTIVE_STORE_SLUG },
          app_metadata: {},
        },
      },
      error: null,
    });

    render(
      <AuthProvider>
        <AdminGateHarness />
      </AuthProvider>,
    );

    expect(await screen.findByText("Acesso administrativo")).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText("seu@email.com"), {
      target: { value: "admin@ryanboutique.com.br" },
    });
    fireEvent.change(screen.getByPlaceholderText("Sua senha"), {
      target: { value: "senha-segura" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Entrar no painel" }));

    await waitFor(() => {
      expect(authSignInWithPasswordMock).toHaveBeenCalledWith({
        email: "admin@ryanboutique.com.br",
        password: "senha-segura",
      });
    });

    for (const tabLabel of ["Produtos", "Banners", "Cupons", "Configurações", "Visualizações"]) {
      expect(await screen.findByRole("button", { name: tabLabel })).toBeInTheDocument();
    }
  });

  it("signs out and shows login form when persisted session belongs to another store", async () => {
    authGetSessionMock.mockResolvedValueOnce({
      data: {
        session: {
          user: {
            id: "u-wrong",
            email: "wrong@store.com",
            user_metadata: { store_slug: "loja-externa" },
            app_metadata: {},
          },
        },
      },
      error: null,
    });

    render(
      <AuthProvider>
        <AdminGateHarness />
      </AuthProvider>,
    );

    expect(await screen.findByText("Acesso administrativo")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent(WRONG_STORE_ACCOUNT_ERROR);
    expect(authSignOutMock).toHaveBeenCalledTimes(1);
    expect(authOnAuthStateChangeMock).toHaveBeenCalledTimes(1);
  });
});
