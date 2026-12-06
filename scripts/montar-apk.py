#!/usr/bin/env python3
"""Monta o APK completo da Lâmpada (funciona 100% offline).

Junta a "casca" Android (compilada pelo GitHub Actions a partir de android/) com o app web,
as Bíblias, os dados de estudo, o índice de versículos, a biblioteca Transformers.js e o
modelo de IA local, e assina com APK Signature Scheme v2. Não precisa do Android SDK.

Uso:
  python3 scripts/montar-apk.py --casca app-release-unsigned.apk \
      --transformers node_modules/@huggingface/transformers/dist \
      --modelo caminho/Xenova/multilingual-e5-small \
      --chave lampada-chave.pem --certificado assinatura/certificado-lampada.der \
      --saida dist/Lampada.apk

A chave privada NUNCA vai para o repositório (no GitHub ela fica no segredo LAMPADA_CHAVE_PEM).
Sem --chave, usa uma chave temporária só para teste (não serve para atualizar o app depois).
"""
import argparse, datetime, hashlib, io, os, struct, sys, zipfile, zlib
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
APP = ['index.html', 'manifest.webmanifest', 'css', 'js', 'fonts', 'icons', 'data']
FORA = ('data/licensed',)  # traduções licenciadas nunca entram
LIB = ['transformers.min.js', 'ort-wasm-simd-threaded.jsep.mjs', 'ort-wasm-simd-threaded.jsep.wasm']
MODELO = ['config.json', 'tokenizer.json', 'tokenizer_config.json', 'special_tokens_map.json', 'onnx/model_quantized.onnx']
GUARDAR = ('.png', '.onnx', '.wasm', '.bin', '.woff2', 'resources.arsc')  # sem compressão (já são compactos / acesso direto)


def arquivos_www(transformers, modelo):
    itens = []
    for base in APP:
        p = RAIZ / base
        lista = [p] if p.is_file() else sorted(x for x in p.rglob('*') if x.is_file())
        for f in lista:
            rel = f.relative_to(RAIZ).as_posix()
            if rel.startswith(FORA) or f.name.startswith('.'):
                continue
            itens.append(('assets/www/' + rel, f.read_bytes()))
    for n in LIB:
        itens.append(('assets/www/lib/transformers/' + n, (Path(transformers) / n).read_bytes()))
    for n in MODELO:
        itens.append(('assets/www/models/Xenova/multilingual-e5-small/' + n, (Path(modelo) / n).read_bytes()))
    return itens


# ---------- Versões licenciadas (ex.: ACF, com autorização da SBTB) ----------
# Ficam no repositório só CIFRADAS (AES-256-GCM), com chave derivada da chave de assinatura.
# Sem a chave, ninguém lê o texto; o APK oficial inclui a versão decifrada.
CIFRADO = RAIZ / 'assinatura/textos-licenciados.enc'
LICENCIADAS = RAIZ / 'data/licensed'


def chave_textos(chave):
    from cryptography.hazmat.primitives import hashes, serialization
    from cryptography.hazmat.primitives.kdf.hkdf import HKDF
    der = chave.private_bytes(serialization.Encoding.DER, serialization.PrivateFormat.PKCS8, serialization.NoEncryption())
    return HKDF(algorithm=hashes.SHA256(), length=32, salt=b'lampada', info=b'textos-licenciados-v1').derive(der)


def cifrar_licenciadas(chave):
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, 'w', zipfile.ZIP_DEFLATED) as z:
        for f in sorted(x for x in LICENCIADAS.rglob('*') if x.is_file()):
            z.write(f, f.relative_to(RAIZ).as_posix())
    nonce = os.urandom(12)
    CIFRADO.write_bytes(b'LMPD1' + nonce + AESGCM(chave_textos(chave)).encrypt(nonce, buf.getvalue(), b'lampada'))
    print(f'Textos licenciados cifrados em {CIFRADO.relative_to(RAIZ)} ({CIFRADO.stat().st_size / 1e6:.1f} MB)')


def licenciadas_decifradas(chave):
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    if not CIFRADO.exists():
        return []
    d = CIFRADO.read_bytes()
    try:
        dados = AESGCM(chave_textos(chave)).decrypt(d[5:17], d[17:], b'lampada')
    except Exception:
        print('AVISO: esta chave não abre os textos licenciados; o APK sai sem eles.')
        return []
    with zipfile.ZipFile(io.BytesIO(dados)) as z:
        return [('assets/www/' + n, z.read(n)) for n in z.namelist()]


def montar_zip(itens):
    corpo, central = bytearray(), bytearray()
    for nome, dados in itens:
        crc = zlib.crc32(dados)
        if nome.endswith(GUARDAR):
            metodo, comp = 0, dados
        else:
            c = zlib.compressobj(6, zlib.DEFLATED, -15)
            metodo, comp = 8, c.compress(dados) + c.flush()
            if len(comp) >= len(dados):
                metodo, comp = 0, dados
        fn = nome.encode()
        off = len(corpo)
        extra = b'\0' * ((-(off + 30 + len(fn))) % 4) if metodo == 0 else b''
        corpo += struct.pack('<IHHHHHIIIHH', 0x04034b50, 20, 0x0800, metodo, 0, 0x21,
                             crc, len(comp), len(dados), len(fn), len(extra)) + fn + extra + comp
        central += struct.pack('<IHHHHHHIIIHHHHHII', 0x02014b50, 20, 20, 0x0800, metodo, 0, 0x21,
                               crc, len(comp), len(dados), len(fn), 0, 0, 0, 0, 0, off) + fn
    return bytes(corpo), bytes(central), len(itens)


# ---------- assinatura v2 (mesmo esquema do app Trecho) ----------
def lp(b):
    return struct.pack('<I', len(b)) + b


def resumo(secoes):
    partes = []
    for sec in secoes:
        mv = memoryview(sec)
        for k in range(0, len(sec), 1 << 20):
            pedaco = mv[k:k + (1 << 20)]
            partes.append(hashlib.sha256(b'\xa5' + struct.pack('<I', len(pedaco)) + pedaco).digest())
    return hashlib.sha256(b'\x5a' + struct.pack('<I', len(partes)) + b''.join(partes)).digest()


def assinar(corpo, central, total, chave, cert):
    from cryptography.hazmat.primitives import hashes, serialization
    from cryptography.hazmat.primitives.asymmetric import padding

    def eocd(off):
        return struct.pack('<IHHHHIIH', 0x06054b50, 0, 0, total, total, len(central), off, 0)

    pub = chave.public_key().public_bytes(serialization.Encoding.DER, serialization.PublicFormat.SubjectPublicKeyInfo)
    alg = 0x0103  # RSASSA-PKCS1-v1_5 + SHA-256
    dig = resumo([corpo, central, eocd(len(corpo))])
    dados_assinados = lp(lp(struct.pack('<I', alg) + lp(dig))) + lp(lp(cert)) + lp(b'')
    sig = chave.sign(dados_assinados, padding.PKCS1v15(), hashes.SHA256())
    assinante = lp(dados_assinados) + lp(lp(struct.pack('<I', alg) + lp(sig))) + lp(pub)
    valor = lp(lp(assinante))
    par = struct.pack('<Q', 4 + len(valor)) + struct.pack('<I', 0x7109871a) + valor
    tam = len(par) + 8 + 16
    bloco = struct.pack('<Q', tam) + par + struct.pack('<Q', tam) + b'APK Sig Block 42'
    return [corpo, bloco, central, eocd(len(corpo) + len(bloco))]


def nova_chave(nome='Lâmpada'):
    from cryptography import x509
    from cryptography.x509.oid import NameOID
    from cryptography.hazmat.primitives import hashes, serialization
    from cryptography.hazmat.primitives.asymmetric import rsa
    chave = rsa.generate_private_key(public_exponent=65537, key_size=3072)
    n = x509.Name([x509.NameAttribute(NameOID.COMMON_NAME, nome), x509.NameAttribute(NameOID.ORGANIZATION_NAME, 'Lâmpada')])
    agora = datetime.datetime(2026, 1, 1)
    cert = (x509.CertificateBuilder().subject_name(n).issuer_name(n).public_key(chave.public_key())
            .serial_number(x509.random_serial_number()).not_valid_before(agora)
            .not_valid_after(agora + datetime.timedelta(days=365 * 30)).sign(chave, hashes.SHA256()))
    pem = chave.private_bytes(serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8, serialization.NoEncryption())
    return chave, cert.public_bytes(serialization.Encoding.DER), pem


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--cifrar-licenciadas', action='store_true', help='cifra data/licensed/ em assinatura/textos-licenciados.enc (precisa de --chave) e sai')
    ap.add_argument('--casca', help='APK sem assinatura gerado pelo Gradle (android/)')
    ap.add_argument('--transformers', help='pasta dist de @huggingface/transformers 3.5.1')
    ap.add_argument('--modelo', help='pasta do modelo Xenova/multilingual-e5-small')
    ap.add_argument('--chave', help='chave privada PEM (segredo LAMPADA_CHAVE_PEM)')
    ap.add_argument('--certificado', default=str(RAIZ / 'assinatura/certificado-lampada.der'))
    ap.add_argument('--saida', default='dist/Lampada.apk')
    ap.add_argument('--gerar-chave', metavar='ARQUIVO_PEM', help='cria uma chave nova (guarde fora do repositório!) e o certificado')
    a = ap.parse_args()
    from cryptography.hazmat.primitives import serialization

    if a.gerar_chave:
        chave, cert, pem = nova_chave()
        Path(a.gerar_chave).write_bytes(pem)
        Path(a.certificado).parent.mkdir(parents=True, exist_ok=True)
        Path(a.certificado).write_bytes(cert)
        print('Chave criada em', a.gerar_chave, '· certificado em', a.certificado)
    elif a.chave:
        chave = serialization.load_pem_private_key(Path(a.chave).read_bytes(), None)
        cert = Path(a.certificado).read_bytes()
        from cryptography import x509
        if x509.load_der_x509_certificate(cert).public_key().public_numbers() != chave.public_key().public_numbers():
            sys.exit('A chave não corresponde ao certificado do repositório.')
    else:
        print('AVISO: sem chave oficial; usando chave temporária (só para teste).')
        chave, cert, _ = nova_chave('Lâmpada (teste)')

    if a.cifrar_licenciadas:
        if not a.chave:
            sys.exit('Use --chave para cifrar.')
        cifrar_licenciadas(chave)
        return
    if not (a.casca and a.transformers and a.modelo):
        sys.exit('Informe --casca, --transformers e --modelo.')

    itens = []
    with zipfile.ZipFile(a.casca) as z:
        for info in z.infolist():
            n = info.filename
            assinatura_antiga = n.startswith('META-INF/') and (n.endswith(('.SF', '.RSA', '.DSA', '.EC')) or n == 'META-INF/MANIFEST.MF')
            if assinatura_antiga or n.startswith('assets/www/') or info.is_dir():
                continue
            itens.append((info.filename, z.read(info)))
    # AndroidManifest primeiro, como o Android espera de costume
    itens.sort(key=lambda x: x[0] != 'AndroidManifest.xml')
    itens += arquivos_www(a.transformers, a.modelo)
    lic = licenciadas_decifradas(chave) if a.chave else []
    itens += lic
    if lic:
        print(f'Versões licenciadas incluídas ({len(lic)} arquivos)')
    corpo, central, total = montar_zip(itens)
    partes = assinar(corpo, central, total, chave, cert)
    saida = Path(a.saida)
    saida.parent.mkdir(parents=True, exist_ok=True)
    with open(saida, 'wb') as f:
        for p in partes:
            f.write(p)
    print(f'APK gerado: {saida} · {saida.stat().st_size / 1e6:.1f} MB · {total} arquivos')


if __name__ == '__main__':
    main()
