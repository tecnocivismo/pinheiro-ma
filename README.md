# Mapa Cidadão Pinheiro

Site do mapa colaborativo de problemas urbanos de Pinheiro/MA. É um site **somente leitura**: os casos são cadastrados pela equipe (via `scripts/publicar.py` ou SQL) e publicados no banco. Não há envio de relatos, comentários, apoios ou aprovação pelo site.

- **Hugo** para o HTML/CSS/JS estático
- **Cloudflare Pages** para hospedagem e Functions
- **D1** (banco `pinheiro-dados`, binding `DB`) como fonte de verdade
- **R2** (binding `FOTOS`, bucket privado) para as fotos
- **Leaflet + OpenStreetMap** para o mapa (sem chave)

## Estrutura

```
content/            páginas do Hugo (painel, Câmara, Prefeitura, Como funciona)
layouts/            templates
static/css/main.css visual portado do mockup
static/js/          API client, mapa, painel, ficha, Câmara, Prefeitura
static/og.png       card Open Graph 1200x630
functions/api/mapa/ endpoints JSON de leitura
functions/caso/     /caso/:codigo com meta OG dinâmica
functions/sitemap-casos.xml.js
sql/                seed de exemplo e limpeza
dados/              modelo de YAML para cadastro
scripts/            publicar.py e gerar_og.sh
```

## Rodar localmente

Site estático:

```bash
mise x hugo@0.170.1 -- hugo server
```

API + Functions (precisa do Wrangler e dos bindings):

```bash
npx wrangler pages dev public --d1 DB --r2 FOTOS
```

O `wrangler.toml` é a fonte de verdade dos bindings: o que estiver só no painel do Pages é sobrescrito a cada deploy. Ele já traz o `database_id` real do D1 e o bucket R2 `mapa-cidadao` na binding `FOTOS`. Nenhuma chave ou token vai no repositório.

## Banco e seed de exemplo

O seed cria os 8 casos do mockup, ofícios, ações, opiniões e vínculos de exemplo com indicações reais (somente nas tabelas `mapa_*`; as tabelas de leis não são alteradas).

Em um banco novo, crie as tabelas antes do seed (o script é idempotente):

```bash
npx wrangler d1 execute pinheiro-dados --remote --file=sql/schema.sql
```

Depois carregue os exemplos:

```bash
# remoto
npx wrangler d1 execute pinheiro-dados --remote --file=sql/seed_exemplo.sql
# local
npx wrangler d1 execute pinheiro-dados --local --file=sql/seed_exemplo.sql
```

Para remover os exemplos:

```bash
npx wrangler d1 execute pinheiro-dados --remote --file=sql/limpar_exemplos.sql
```

Os dados de exemplo estão marcados como exemplo apenas no SQL. No site eles aparecem como casos normais. Eles não incluem fotos: o layout usa um marcador por categoria até você cadastrar imagens reais.

## Cadastrar um caso de verdade

1. Copie `dados/caso.exemplo.yaml` para `dados/casos/MC-0009.yaml`.
2. Descreva o caso, as fotos, eventos, ofícios, ações e opiniões.
3. Rode:

```bash
python3 scripts/publicar.py dados/casos/MC-0009.yaml
```

O script:

- remove EXIF e comprime as fotos com ImageMagick (`convert`);
- envia cada foto ao R2 em `problemas/<codigo>/...`;
- gera e executa o SQL no D1 (upsert do caso + substituição dos filhos).

Opções: `--local` (D1 local), `--dry-run` (mostra o SQL sem executar), `--db`, `--bucket`.

Dependências: `PyYAML`, ImageMagick e Wrangler autenticado.

## API (somente GET)

| Rota | Conteúdo |
|---|---|
| `/api/mapa/problemas` | até 200 casos publicados, com `tem_indicacao`, `tem_oficio`, capa e ações |
| `/api/mapa/problemas/MC-0001` | ficha completa: fotos, eventos, ofícios, ações, opiniões e indicações |
| `/api/mapa/camara` | indicações vinculadas (join com `materia`, `vereador`, `proposicoes`) |
| `/api/mapa/prefeitura` | ofícios e ações com opiniões |
| `/api/mapa/fotos/:id` | proxy da foto no R2 (bucket privado, só de caso publicado) |

Todas usam `env.DB.prepare(sql).bind(...)`, `publicado = 1` e limite de 200 linhas.

## Páginas e compartilhamento

- `/` painel com contadores, filtros, lista, mapa, bairros e CSV.
- `/camara/` indicações de vereadores.
- `/prefeitura/` ofícios e ações.
- `/como-funciona/` texto fixo.
- `/caso/MC-0001/` ficha servida por Function com `og:title`, `og:description` e `og:image` (primeira foto do caso; fallback `og.png`).
- `/sitemap-casos.xml` sitemap dinâmico dos casos; `robots.txt` aponta os dois sitemaps.

O card do site é gerado a partir de `scripts/og-card.svg`:

```bash
./scripts/gerar_og.sh   # gera static/og.png (rsvg-convert)
```

## Deploy no Cloudflare Pages

- Build command: `hugo --minify`
- Output directory: `public`
- Variável `HUGO_VERSION=0.170.1`
- Bindings do projeto: `DB` (D1 `pinheiro-dados`) e `FOTOS` (R2) — declarados no `wrangler.toml`, não no painel

O domínio previsto é `mapa-cidadao.sivaldodavi.com.br`; o DNS é configurado no painel do Cloudflare, fora deste repositório.

## Limitações conhecidas

- Os tiles do OpenStreetMap são usados dentro da política de uso do projeto; para tráfego alto, troque por um provedor de tiles.
- Leaflet e as fontes vêm de CDN (unpkg/Google Fonts).
- Se o número de casos passar de 200, será preciso paginar a lista e mover os agregados para o servidor.
- O seed cria vínculos fictícios com indicações reais para teste visual; remova com `sql/limpar_exemplos.sql` antes de publicar dados reais.
