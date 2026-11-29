#!/usr/bin/env python3
"""
Publica um caso no Mapa Cidadão a partir de um arquivo YAML.

Uso:
    python3 scripts/publicar.py dados/casos/MC-0009.yaml
    python3 scripts/publicar.py dados/casos/MC-0009.yaml --local
    python3 scripts/publicar.py dados/casos/MC-0009.yaml --dry-run

Pré-requisitos:
    - PyYAML
    - ImageMagick (comando `convert`) para limpar EXIF e comprimir
    - Wrangler autenticado (npx wrangler) para R2 e D1
    - Bindings `DB` e `FOTOS` configurados no projeto

Nenhuma credencial fica no repositório: o Wrangler usa o login local.
"""

import argparse
import os
import re
import subprocess
import sys
import tempfile
import uuid

try:
    import yaml
except ImportError:
    sys.exit("Falta o PyYAML. Instale com: pip install pyyaml")


STATUS = {"nao", "notif", "resolvido"}
CATEGORIAS = {
    "Infraestrutura", "Educação", "Saúde", "Saneamento",
    "Iluminação", "Segurança", "Meio Ambiente", "Outros",
}
TIPOS_FOTO = {"antes", "depois"}
TIPOS_EVENTO = {"reportado", "notificado", "resposta", "indicacao", "acao", "resolvido", "reincidencia"}


def sql(v):
    if v is None:
        return "NULL"
    if isinstance(v, bool):
        return "1" if v else "0"
    if isinstance(v, (int, float)):
        return str(v)
    return "'" + str(v).replace("'", "''") + "'"


def run(cmd, dry=False):
    print("+ " + " ".join(cmd))
    if not dry:
        subprocess.run(cmd, check=True)


def carregar(caminho):
    with open(caminho, "r", encoding="utf-8") as f:
        dados = yaml.safe_load(f)
    if not isinstance(dados, dict):
        sys.exit("O YAML precisa ser um objeto com os campos do caso.")

    obrigatorios = ["codigo", "titulo", "categoria", "bairro", "latitude", "longitude", "status", "data_relato"]
    faltando = [c for c in obrigatorios if dados.get(c) in (None, "")]
    if faltando:
        sys.exit("Campos obrigatórios ausentes: " + ", ".join(faltando))

    if not re.fullmatch(r"MC-\d{4}", str(dados["codigo"])):
        sys.exit("codigo inválido: use o formato MC-0001")
    if dados["status"] not in STATUS:
        sys.exit(f"status inválido: {dados['status']} (use {', '.join(sorted(STATUS))})")
    if dados["categoria"] not in CATEGORIAS:
        sys.exit(f"categoria inválida: {dados['categoria']}")
    for e in dados.get("eventos", []) or []:
        if e.get("tipo") not in TIPOS_EVENTO:
            sys.exit(f"evento com tipo inválido: {e.get('tipo')}")
    for f in dados.get("fotos", []) or []:
        if f.get("tipo") not in TIPOS_FOTO:
            sys.exit(f"foto com tipo inválido: {f.get('tipo')}")
    return dados


def preparar_foto(origem, destino, maxdim=1600):
    subprocess.run([
        "convert", origem,
        "-auto-orient", "-strip",
        "-resize", f"{maxdim}x{maxdim}>",
        "-quality", "82",
        destino,
    ], check=True)


def publicar_fotos(dados, base_dir, bucket, wrangler, dry):
    chaves = []
    for f in dados.get("fotos", []) or []:
        arquivo = os.path.join(base_dir, f["arquivo"])
        if not os.path.exists(arquivo):
            sys.exit(f"Foto não encontrada: {arquivo}")
        chave = f"problemas/{dados['codigo']}/{f['tipo']}-{uuid.uuid4().hex[:10]}.jpg"
        with tempfile.TemporaryDirectory() as tmp:
            destino = os.path.join(tmp, "foto.jpg")
            print(f"Limpando EXIF e comprimindo {arquivo}…")
            preparar_foto(arquivo, destino)
            run(wrangler + ["r2", "object", "put", f"{bucket}/{chave}", f"--file={destino}", "--remote"], dry)
        chaves.append((chave, f))
    return chaves


def montar_sql(dados, chaves_foto):
    codigo = dados["codigo"]
    linhas = []

    linhas.append(
        "INSERT INTO mapa_problemas "
        "(codigo, titulo, descricao, categoria, bairro, latitude, longitude, afeta, status, data_relato, data_resolucao, apoios, publicado) VALUES ("
        + ", ".join([
            sql(codigo), sql(dados["titulo"]), sql(dados.get("descricao")),
            sql(dados["categoria"]), sql(dados["bairro"]),
            sql(dados["latitude"]), sql(dados["longitude"]), sql(dados.get("afeta")),
            sql(dados["status"]), sql(dados["data_relato"]), sql(dados.get("data_resolucao")),
            sql(dados.get("apoios", 0)), sql(dados.get("publicado", 1)),
        ])
        + ") ON CONFLICT(codigo) DO UPDATE SET "
        + ", ".join([
            f"titulo=excluded.titulo", "descricao=excluded.descricao", "categoria=excluded.categoria",
            "bairro=excluded.bairro", "latitude=excluded.latitude", "longitude=excluded.longitude",
            "afeta=excluded.afeta", "status=excluded.status", "data_relato=excluded.data_relato",
            "data_resolucao=excluded.data_resolucao", "apoios=excluded.apoios", "publicado=excluded.publicado",
        ])
        + ";"
    )

    pid = f"(SELECT id FROM mapa_problemas WHERE codigo = {sql(codigo)})"
    linhas.append(f"DELETE FROM mapa_opinioes WHERE problema_id = {pid} OR acao_id IN (SELECT id FROM mapa_acoes WHERE problema_id = {pid});")
    linhas.append(f"DELETE FROM mapa_eventos WHERE problema_id = {pid};")
    linhas.append(f"DELETE FROM mapa_oficios WHERE problema_id = {pid};")
    linhas.append(f"DELETE FROM mapa_fotos WHERE problema_id = {pid};")
    linhas.append(f"DELETE FROM mapa_acoes WHERE problema_id = {pid};")
    linhas.append(f"DELETE FROM mapa_problema_materia WHERE problema_id = {pid};")

    for chave, f in chaves_foto:
        linhas.append(
            "INSERT INTO mapa_fotos (problema_id, chave_r2, tipo, data_foto, publicado) VALUES ("
            + ", ".join([pid, sql(chave), sql(f["tipo"]), sql(f.get("data_foto")), sql(f.get("publicado", 1))])
            + ");"
        )

    for o in dados.get("oficios", []) or []:
        linhas.append(
            "INSERT OR REPLACE INTO mapa_oficios (protocolo, orgao, esfera, problema_id, data_envio, prazo_dias, resposta_data, resposta_texto) VALUES ("
            + ", ".join([
                sql(o["protocolo"]), sql(o["orgao"]), sql(o.get("esfera", "municipal")), pid,
                sql(o["data_envio"]), sql(o.get("prazo_dias", 30)), sql(o.get("resposta_data")),
                sql(o.get("resposta_texto")),
            ])
            + ");"
        )

    for e in dados.get("eventos", []) or []:
        linhas.append(
            "INSERT INTO mapa_eventos (problema_id, data, tipo, descricao, fonte_url, oficio_protocolo, materia_id, publicado) VALUES ("
            + ", ".join([
                pid, sql(e["data"]), sql(e["tipo"]), sql(e.get("descricao", "")),
                sql(e.get("fonte_url")), sql(e.get("oficio_protocolo")), sql(e.get("materia_id")),
                sql(e.get("publicado", 1)),
            ])
            + ");"
        )

    for a in dados.get("acoes", []) or []:
        linhas.append(
            "INSERT INTO mapa_acoes (titulo, esfera, tipo, status, data, fato, fonte_nome, fonte_url, versao_prefeitura, proximos_passos, problema_id, publicado) VALUES ("
            + ", ".join([
                sql(a["titulo"]), sql(a.get("esfera", "municipal")), sql(a["tipo"]), sql(a["status"]),
                sql(a["data"]), sql(a["fato"]), sql(a["fonte_nome"]), sql(a["fonte_url"]),
                sql(a.get("versao_prefeitura")), sql(a.get("proximos_passos")), pid,
                sql(a.get("publicado", 1)),
            ])
            + ");"
        )

    for op in dados.get("opinioes", []) or []:
        acao = "NULL"
        if op.get("acao_titulo"):
            acao = f"(SELECT id FROM mapa_acoes WHERE titulo = {sql(op['acao_titulo'])} AND problema_id = {pid} LIMIT 1)"
        linhas.append(
            "INSERT INTO mapa_opinioes (texto, data, fonte_url, acao_id, problema_id, publicado) VALUES ("
            + ", ".join([sql(op["texto"]), sql(op["data"]), sql(op["fonte_url"]), acao, pid, sql(op.get("publicado", 1))])
            + ");"
        )

    for m in dados.get("materias", []) or []:
        linhas.append(
            f"INSERT OR IGNORE INTO mapa_problema_materia (problema_id, materia_id) VALUES ({pid}, {sql(m)});"
        )

    return "\n".join(linhas) + "\n"


def main():
    ap = argparse.ArgumentParser(description="Publica um caso no D1 e sobe as fotos ao R2.")
    ap.add_argument("yaml", help="arquivo YAML do caso")
    ap.add_argument("--local", action="store_true", help="executa no D1 local do wrangler em vez do remoto")
    ap.add_argument("--db", default=os.environ.get("MAPA_DB", "mapa-cidadao"))
    ap.add_argument("--bucket", default=os.environ.get("MAPA_BUCKET", "mapa-cidadao-fotos"))
    ap.add_argument("--wrangler", default=os.environ.get("WRANGLER", "npx wrangler"))
    ap.add_argument("--dry-run", action="store_true", help="mostra os comandos e o SQL sem executar")
    args = ap.parse_args()

    dados = carregar(args.yaml)
    base_dir = os.path.dirname(os.path.abspath(args.yaml))
    wrangler = args.wrangler.split()

    print(f"Publicando {dados['codigo']} — {dados['titulo']}")
    chaves = publicar_fotos(dados, base_dir, args.bucket, wrangler, args.dry_run)
    if chaves:
        print(f"{len(chaves)} foto(s) enviada(s) ao R2.")

    conteudo = montar_sql(dados, chaves)
    if args.dry_run:
        print("\n--- SQL ---\n" + conteudo)
        return

    with tempfile.NamedTemporaryFile("w", suffix=".sql", delete=False, encoding="utf-8") as f:
        f.write(conteudo)
        sql_path = f.name

    try:
        cmd = wrangler + ["d1", "execute", args.db, "--file=" + sql_path]
        cmd.append("--local" if args.local else "--remote")
        run(cmd)
    finally:
        os.unlink(sql_path)

    print(f"OK: {dados['codigo']} publicado.")


if __name__ == "__main__":
    main()
