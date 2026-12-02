import { createFileRoute } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { AdminPanel } from "@/components/admin-panel";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { STORE_CONFIG } from "@/config/store.config";
import { useAuth } from "@/lib/auth-context";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: `Administrar loja | ${STORE_CONFIG.name}` },
      { name: "description", content: `Produtos, banners, cupons e configurações da ${STORE_CONFIG.name}.` },
      { property: "og:title", content: `Administrar ${STORE_CONFIG.name}` },
      { property: "og:description", content: "Painel de gestão da loja." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminRoutePage,
});

function AdminRoutePage() {
  const { authState, loading } = useAuth();

  if (loading) {
    return (
      <main className="min-h-screen bg-background grid place-items-center px-6">
        <div className="flex flex-col items-center gap-3 text-sm text-muted-foreground">
          <Loader2 className="size-6 animate-spin text-primary" />
          <span>Verificando sessão...</span>
        </div>
      </main>
    );
  }

  if (!authState.authenticated) {
    return <AdminLoginForm />;
  }

  return <AdminPanel />;
}
