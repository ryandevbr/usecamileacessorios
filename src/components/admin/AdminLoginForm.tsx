import { useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, LockKeyhole } from "lucide-react";
import { toast } from "sonner";
import { StoreBrandLogo } from "@/components/admin/StoreBrandLogo";
import { Button } from "@/components/ui/button";
import { STORE_CONFIG } from "@/config/store.config";
import { useAuth } from "@/lib/auth-context";
import { isSupabaseConfigured } from "@/lib/supabase";
import { WRONG_STORE_ACCOUNT_ERROR } from "@/services/authService";

interface AdminLoginFormProps {
  onSuccess?: () => void;
}

export function AdminLoginForm({ onSuccess }: AdminLoginFormProps) {
  const { authState, signIn, enterDemo } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isSupabaseConfigured) return;
    if (!email.trim() || !password) {
      toast.error("Informe seu e-mail e sua senha.");
      return;
    }

    setFormError(null);
    setSubmitting(true);
    try {
      await signIn(email, password);
      toast.success("Bem-vinda de volta!");
      onSuccess?.();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Não foi possível entrar.";
      setFormError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="admin-scope min-h-screen bg-muted grid place-items-center px-6 py-10">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-background p-7 shadow-xs text-center">
        <div className="mb-6 flex justify-center">
          <StoreBrandLogo />
        </div>
        <LockKeyhole size={22} className="mx-auto text-primary mb-3" />
        <h1 className="font-display text-3xl font-medium">Acesso administrativo</h1>
        <p className="text-muted-foreground text-xs mt-2 mb-7">Painel da {STORE_CONFIG.name}</p>

        {(formError || authState.unauthorizedStore) && (
          <div
            role="alert"
            className="mb-5 rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-left text-xs text-destructive"
          >
            {formError || WRONG_STORE_ACCOUNT_ERROR}
          </div>
        )}

        <form onSubmit={handleSubmit} className="text-left space-y-4">
          <label>
            E-mail
            <input
              type="email"
              autoComplete="email"
              placeholder="seu@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={!isSupabaseConfigured || submitting}
              required={isSupabaseConfigured}
            />
          </label>
          <label>
            Senha
            <input
              type="password"
              autoComplete="current-password"
              placeholder="Sua senha"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={!isSupabaseConfigured || submitting}
              required={isSupabaseConfigured}
            />
          </label>
          <Button
            type="submit"
            disabled={!isSupabaseConfigured || submitting}
            className="w-full h-11"
          >
            {submitting ? "Entrando..." : "Entrar no painel"}
          </Button>
        </form>

        {!isSupabaseConfigured && (
          <div className="border-t border-border mt-7 pt-5">
            <p className="text-xs font-medium text-primary">Modo Demonstração Local</p>
            <p className="text-[11px] text-muted-foreground leading-5 mt-2 mb-4">
              Defina <code>VITE_SUPABASE_URL</code> e <code>VITE_SUPABASE_ANON_KEY</code> no arquivo{" "}
              <code>.env</code> para habilitar o login pelo Supabase Auth. No modo demonstração, as
              alterações ficam salvas apenas neste navegador.
            </p>
            <Button
              type="button"
              variant="outline"
              className="w-full h-11"
              onClick={() => {
                enterDemo();
                onSuccess?.();
              }}
            >
              Entrar no modo demonstração <ArrowRight size={15} />
            </Button>
          </div>
        )}

        <Link
          to="/"
          className="inline-flex gap-2 items-center text-xs text-muted-foreground hover:text-foreground transition-colors mt-7"
        >
          <ArrowLeft size={14} />
          Voltar para a vitrine
        </Link>
      </div>
    </main>
  );
}
