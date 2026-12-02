import base64
import json
import os
import requests

# 1. Carrega variáveis do .env
if os.path.exists(".env"):
    with open(".env", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, v = line.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))

GITHUB_TOKEN = os.environ.get("GITHUB_TOKEN", "").strip()
GITHUB_OWNER = (
    os.environ.get("GITHUB_OWNER") or os.environ.get("GITHUB_USER") or ""
).strip()

if not GITHUB_TOKEN:
    raise SystemExit("Erro: GITHUB_TOKEN não encontrado no .env")

headers = {
    "Authorization": f"Bearer {GITHUB_TOKEN}",
    "Accept": "application/vnd.github+json",
}

if not GITHUB_OWNER:
    user_resp = requests.get("https://api.github.com/user", headers=headers, timeout=15)
    if user_resp.status_code != 200:
        raise SystemExit(f"Erro ao autenticar no GitHub: HTTP {user_resp.status_code}")
    GITHUB_OWNER = user_resp.json().get("login", "")


def find_template_file(filename: str):
    """Localiza o arquivo dentro de templatemestre/ ignorando node_modules e dist."""
    for root, dirs, files in os.walk("templatemestre"):
        dirs[:] = [d for d in dirs if d not in ("node_modules", "dist", ".git")]
        if filename in files:
            full_path = os.path.join(root, filename)
            rel_path = os.path.relpath(full_path, "templatemestre").replace("\\", "/")
            return full_path, rel_path
    return None, None


# 2. Escolha dos arquivos a sincronizar
print("\nQuais arquivos do templatemestre deseja sincronizar?")
print("1 - Apenas admin-panel.tsx (opção de aluguel e correções do painel)")
print("2 - admin-panel.tsx + storefront.tsx (aluguel + cores do cabeçalho)")
print("3 - Outro arquivo (digitar nome)")
opcao = input("Escolha [1/2/3] (padrão 1): ").strip() or "1"

if opcao == "2":
    arquivos_alvo = ["admin-panel.tsx", "storefront.tsx"]
elif opcao == "3":
    nome_custom = input("Nome do arquivo (ex: storeService.ts): ").strip()
    arquivos_alvo = [nome_custom] if nome_custom else []
else:
    arquivos_alvo = ["admin-panel.tsx"]

arquivos_resolvidos = []
for nome in arquivos_alvo:
    local_path, repo_path = find_template_file(nome)
    if not local_path:
        raise SystemExit(f"Erro: '{nome}' não encontrado dentro de templatemestre/")
    with open(local_path, "rb") as f:
        b64 = base64.b64encode(f.read()).decode("utf-8")
    arquivos_resolvidos.append((nome, repo_path, b64))

# 3. Escolha das lojas
if not os.path.isdir("lojas"):
    raise SystemExit("Erro: pasta 'lojas/' não encontrada na raiz.")

lojas = sorted([d for d in os.listdir("lojas") if os.path.isdir(os.path.join("lojas", d))])
if not lojas:
    raise SystemExit("Nenhuma loja encontrada dentro de 'lojas/'.")

print("\nLojas disponíveis:", ", ".join(lojas))
alvo = input("Digite o slug da loja (ou 'todas' para atualizar todas): ").strip()
selecionadas = lojas if alvo.lower() == "todas" else [alvo]

# 4. Envio para o GitHub (dispara redeploy automático na Vercel)
for slug in selecionadas:
    loja_dir = os.path.join("lojas", slug)
    if not os.path.isdir(loja_dir):
        print(f"[AVISO] Pasta lojas/{slug} não existe. Pulando...")
        continue

    loja_json = os.path.join(loja_dir, "loja.json")
    repo_name = slug
    if os.path.exists(loja_json):
        with open(loja_json, encoding="utf-8") as f:
            data = json.load(f)
            repo_url = data.get("github_repo") or data.get("repo_url") or ""
            if "/" in repo_url:
                repo_name = repo_url.rstrip("/").split("/")[-1].replace(".git", "")

    for nome_arq, repo_rel_path, encoded_content in arquivos_resolvidos:
        api_url = f"https://api.github.com/repos/{GITHUB_OWNER}/{repo_name}/contents/{repo_rel_path}"
        get_res = requests.get(api_url, headers=headers, timeout=15)

        payload = {
            "message": f"chore: atualiza {nome_arq} a partir do templatemestre",
            "content": encoded_content,
        }

        if get_res.status_code == 200:
            payload["sha"] = get_res.json()["sha"]
        elif get_res.status_code != 404:
            print(f"[ERRO] {slug} ({nome_arq}): HTTP {get_res.status_code} ao consultar GitHub")
            continue

        put_res = requests.put(api_url, headers=headers, json=payload, timeout=20)
        if put_res.status_code in (200, 201):
            print(f"[OK] {slug} -> {repo_rel_path} atualizado!")
        else:
            print(f"[ERRO] {slug} ({nome_arq}): HTTP {put_res.status_code} - {put_res.text[:160]}")

print("\nConcluído! A Vercel iniciará o redeploy automático das lojas atualizadas em alguns segundos.")