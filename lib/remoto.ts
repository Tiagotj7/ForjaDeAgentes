import { isIPv4 } from "node:net";
import { Client, type ConnectConfig } from "ssh2";

/** Só IPv4 público: impede o site de ser usado para alcançar redes internas. */
export function ipPublico(ip: string): boolean {
  if (!isIPv4(ip)) return false;
  const [a, b] = ip.split(".").map(Number);
  return !(a === 0 || a === 10 || a === 127 || a >= 224 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127));
}

/** Formato igual ao do OpenSSH, ex.: SHA256:abc... */
export const formatoImpressao = /^SHA256:[A-Za-z0-9+/]{43}$/;

export class ImpressaoDiferente extends Error {
  constructor(public encontrada: string) {
    super("A impressão digital do servidor não confere.");
  }
}

/**
 * Conecta como root por SSH, roda o comando (com stdin opcional) e devolve a saída
 * junto com a impressão digital do servidor. Se `esperada` vier, a conexão só segue
 * quando o servidor tiver exatamente essa impressão (protege contra interceptação).
 */
export function executar(ip: string, senha: string, cmd: string, entrada?: string, esperada?: string): Promise<{ saida: string; impressao: string }> {
  return new Promise((resolve, reject) => {
    const c = new Client();
    let impressao = "";
    let diferente = false;
    const falhar = (e: Error) => { c.end(); reject(diferente ? new ImpressaoDiferente(impressao) : e); };
    c.on("ready", () => {
      c.exec(cmd, (err, st) => {
        if (err) return falhar(err);
        let out = "";
        st.on("data", (d: Buffer) => (out += d)).on("close", () => { c.end(); resolve({ saida: out, impressao }); });
        st.stderr.on("data", () => {});
        if (entrada !== undefined) st.end(entrada);
      });
    });
    c.on("keyboard-interactive", (_n, _i, _l, _p, fim) => fim([senha]));
    c.on("error", falhar);
    const verificar = (hex: string | Buffer) => {
      const bytes = typeof hex === "string" ? Buffer.from(hex, "hex") : hex;
      impressao = "SHA256:" + bytes.toString("base64").replace(/=+$/, "");
      diferente = !!esperada && impressao !== esperada;
      return !diferente;
    };
    c.connect({
      host: ip,
      port: 22,
      username: "root",
      password: senha,
      tryKeyboard: true,
      readyTimeout: 15000,
      hostHash: "sha256",
      hostVerifier: verificar as ConnectConfig["hostVerifier"],
    });
  });
}
