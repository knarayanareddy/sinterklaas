import os from "node:os";

export function lanAddresses(): string[] {
  const out: string[] = [];
  const ifs = os.networkInterfaces();
  for (const name of Object.keys(ifs)) {
    for (const i of ifs[name] ?? []) {
      if (i.family === "IPv4" && !i.internal && !i.address.startsWith("169.254.")) out.push(i.address);
    }
  }
  return out;
}

export function isLoopbackHost(host: string): boolean {
  const h = host.replace(/:\d+$/, "").replace(/^\[|\]$/g, "").toLowerCase();
  return h === "localhost" || h === "0.0.0.0" || h === "::1" || h === "::" || /^127\./.test(h) || h.endsWith(".localhost");
}

export function normalizeBase(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const s = raw.trim().slice(0, 200);
  if (!s) return null;
  try {
    const u = new URL(s);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    if (u.username || u.password) return null;
    return u.origin;
  } catch {
    return null;
  }
}

export interface BaseUrlInfo {
  baseUrl: string;
  source: "env" | "override" | "request" | "lan-detected";
  warnings: string[];
  lanIps: string[];
}

/**
 * Decide which URL the QR code should point at. Phones can never reach "localhost" on the TV, so:
 *  1. PUBLIC_BASE_URL env wins (use it for tunnels / deployed hosting),
 *  2. then a base URL typed on the TV (override),
 *  3. then the Host header of the request, with loopback hosts swapped for the machine's LAN IP.
 */
export function resolveBaseUrl(req: Request, override?: unknown): BaseUrlInfo {
  const lanIps = lanAddresses();
  const warnings: string[] = [];
  const env = normalizeBase(process.env.PUBLIC_BASE_URL);
  if (env) return { baseUrl: env, source: "env", warnings, lanIps };
  const ov = normalizeBase(override);
  if (ov) {
    if (isLoopbackHost(new URL(ov).host)) warnings.push("The base URL you entered points at this device only. Phones cannot open it.");
    return { baseUrl: ov, source: "override", warnings, lanIps };
  }
  const proto = (req.headers.get("x-forwarded-proto") || "http").split(",")[0].trim();
  const host = (req.headers.get("x-forwarded-host") || req.headers.get("host") || "localhost:3000").split(",")[0].trim();
  const safeProto = proto === "https" ? "https" : "http";
  if (isLoopbackHost(host)) {
    const port = host.match(/:(\d+)$/)?.[1];
    if (lanIps.length) {
      return { baseUrl: `${safeProto}://${lanIps[0]}${port ? ":" + port : ""}`, source: "lan-detected", warnings: [`TV opened via “${host}”: using LAN address ${lanIps[0]} for the QR code.`], lanIps };
    }
    warnings.push("No LAN address found. Set PUBLIC_BASE_URL (or type a base URL below) so phones can reach this server.");
  }
  return { baseUrl: `${safeProto}://${host}`, source: "request", warnings, lanIps };
}
