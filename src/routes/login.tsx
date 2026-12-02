import { useEffect } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { STORE_CONFIG } from "@/config/store.config";
import { useAuth } from "@/lib/auth-context";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: `Acesso ao painel | ${STORE_CONFIG.name}` },
      { name: "description", content: `Acesso restrito ao painel da ${STORE_CONFIG.name}.` },
      { property: "og:title", content: `Painel ${STORE_CONFIG.name}` },
      { property: "og:description", content: `Área administrativa da ${STORE_CONFIG.name}.` },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: LoginRoutePage,
});

function LoginRoutePage() {
  const navigate = useNavigate();
  const { authState, loading } = useAuth();

  useEffect(() => {
    if (!loading && authState.authenticated) {
      void navigate({ to: "/admin", replace: true });
    }
  }, [loading, authState.authenticated, navigate]);

  if (loading || authState.authenticated) {
    return (
      <main className="min-h-screen bg-muted grid place-items-center px-6">
        <div className="flex flex-col items-center gap-3 text-sm text-muted-foreground">
          <Loader2 className="size-6 animate-spin text-primary" />
          <span>Redirecionando para o painel...</span>
        </div>
      </main>
    );
  }

  return <AdminLoginForm onSuccess={() => void navigate({ to: "/admin" })} />;
}
