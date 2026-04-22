import { useState, useEffect, useCallback } from "react";

const glowGreen = "#00FF9C";
const dimGreen = "#00AA6A";
const darkBg = "#050F0A";
const cardBg = "#0A1A10";
const borderColor = "#0D3320";

const styles = {
  "@import": "https://fonts.googleapis.com/css2?family=Share+Tech+Mono&family=Rajdhani:wght@600;700&display=swap",
};

function Scanline() {
  return (
    <div style={{
      position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
      background: "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.05) 2px, rgba(0,0,0,0.05) 4px)",
      pointerEvents: "none", zIndex: 9999,
    }} />
  );
}

function BlinkCursor() {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const t = setInterval(() => setVisible(v => !v), 530);
    return () => clearInterval(t);
  }, []);
  return <span style={{ color: glowGreen, opacity: visible ? 1 : 0 }}>█</span>;
}

function StatCard({ label, value, icon, loading, accent = glowGreen }) {
  return (
    <div style={{
      background: cardBg,
      border: `1px solid ${borderColor}`,
      borderLeft: `3px solid ${accent}`,
      borderRadius: 4,
      padding: "14px 18px",
      display: "flex",
      flexDirection: "column",
      gap: 6,
      boxShadow: `0 0 12px rgba(0,255,156,0.04)`,
      transition: "box-shadow 0.3s",
      minWidth: 0,
    }}
      onMouseEnter={e => e.currentTarget.style.boxShadow = `0 0 20px rgba(0,255,156,0.15)`}
      onMouseLeave={e => e.currentTarget.style.boxShadow = `0 0 12px rgba(0,255,156,0.04)`}
    >
      <span style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: 10, color: dimGreen, letterSpacing: "0.15em", textTransform: "uppercase" }}>
        {icon} {label}
      </span>
      <span style={{
        fontFamily: "'Share Tech Mono', monospace",
        fontSize: 15,
        color: loading ? dimGreen : accent,
        wordBreak: "break-all",
        lineHeight: 1.4,
      }}>
        {loading ? <span style={{ opacity: 0.5 }}>resolving...</span> : (value || "N/A")}
      </span>
    </div>
  );
}

function PingBar({ value, max = 200 }) {
  const pct = Math.min((value / max) * 100, 100);
  const color = value < 50 ? "#00FF9C" : value < 120 ? "#FFD600" : "#FF4545";
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <div style={{ flex: 1, height: 6, background: "#0D1F15", borderRadius: 3, overflow: "hidden" }}>
        <div style={{
          width: `${pct}%`, height: "100%", background: color,
          boxShadow: `0 0 8px ${color}`, borderRadius: 3,
          transition: "width 0.6s ease",
        }} />
      </div>
      <span style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: 12, color, minWidth: 50 }}>
        {value}ms
      </span>
    </div>
  );
}

function getOSIcon(ua) {
  if (/Windows/i.test(ua)) return "🪟";
  if (/Mac/i.test(ua)) return "🍎";
  if (/Linux/i.test(ua)) return "🐧";
  if (/Android/i.test(ua)) return "🤖";
  if (/iPhone|iPad/i.test(ua)) return "📱";
  return "💻";
}

function getBrowserIcon(ua) {
  if (/Edg/i.test(ua)) return "🌊";
  if (/Chrome/i.test(ua)) return "🌐";
  if (/Firefox/i.test(ua)) return "🦊";
  if (/Safari/i.test(ua)) return "🧭";
  return "🌐";
}

function parseUA(ua) {
  let os = "Unknown OS";
  if (/Windows NT 10/i.test(ua)) os = "Windows 10/11";
  else if (/Windows NT 6.3/i.test(ua)) os = "Windows 8.1";
  else if (/Mac OS X/i.test(ua)) { const m = ua.match(/Mac OS X ([\d_]+)/); os = `macOS ${m ? m[1].replace(/_/g, ".") : ""}`; }
  else if (/Android/i.test(ua)) { const m = ua.match(/Android ([\d.]+)/); os = `Android ${m ? m[1] : ""}`; }
  else if (/Linux/i.test(ua)) os = "Linux";
  else if (/iPhone; CPU/i.test(ua)) os = "iOS (iPhone)";
  else if (/iPad/i.test(ua)) os = "iOS (iPad)";

  let browser = "Unknown Browser";
  if (/Edg\/([\d.]+)/.test(ua)) browser = `Edge ${ua.match(/Edg\/([\d.]+)/)[1]}`;
  else if (/Chrome\/([\d.]+)/.test(ua) && !/Chromium/.test(ua)) browser = `Chrome ${ua.match(/Chrome\/([\d.]+)/)[1]}`;
  else if (/Firefox\/([\d.]+)/.test(ua)) browser = `Firefox ${ua.match(/Firefox\/([\d.]+)/)[1]}`;
  else if (/Version\/([\d.]+).*Safari/.test(ua)) browser = `Safari ${ua.match(/Version\/([\d.]+)/)[1]}`;

  return { os, browser };
}

export default function NetworkViewer() {
  const [ipData, setIpData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [ping, setPing] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [time, setTime] = useState(new Date());
  const [logLines, setLogLines] = useState([]);

  const addLog = useCallback((msg) => {
    setLogLines(prev => [...prev.slice(-6), `> ${msg}`]);
  }, []);

  const measurePing = useCallback(async () => {
    const t0 = performance.now();
    try {
      await fetch("https://api.ipapi.is/", { method: "HEAD", mode: "no-cors", cache: "no-store" });
    } catch {}
    return Math.round(performance.now() - t0);
  }, []);

  const fetchData = useCallback(async () => {
    setRefreshing(true);
    addLog("Initiating network scan...");
    try {
      addLog("Querying geolocation API...");
      const res = await fetch("https://api.ipapi.is/");
      const data = await res.json();
      setIpData(data);
      addLog(`IP resolved: ${data.ip}`);
      addLog(`ASN: ${data.asn?.org || "Unknown"}`);
    } catch (e) {
      addLog("Primary API failed, trying fallback...");
      try {
        const res2 = await fetch("https://ipapi.co/json/");
        const d = await res2.json();
        setIpData({ ip: d.ip, location: { country: d.country_name, city: d.city, region: d.region, latitude: d.latitude, longitude: d.longitude, timezone: d.timezone }, asn: { org: d.org }, is_vpn: false, is_proxy: false });
        addLog(`IP resolved via fallback: ${d.ip}`);
      } catch {
        addLog("ERROR: All APIs unreachable.");
      }
    }
    addLog("Measuring latency...");
    const p = await measurePing();
    setPing(p);
    addLog(`Latency: ${p}ms — Scan complete.`);
    setLoading(false);
    setRefreshing(false);
  }, [addLog, measurePing]);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  const { os, browser } = parseUA(navigator.userAgent);

  const loc = ipData?.location;
  const asn = ipData?.asn;

  return (
    <div style={{
      minHeight: "100vh", background: darkBg,
      fontFamily: "'Share Tech Mono', monospace",
      color: glowGreen, padding: "0 0 40px",
      backgroundImage: "radial-gradient(ellipse at 60% 10%, #021208 0%, #050F0A 70%)",
    }}>
      <Scanline />

      {/* Header */}
      <div style={{
        borderBottom: `1px solid ${borderColor}`,
        padding: "18px 32px",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        background: "rgba(0,10,5,0.9)",
        backdropFilter: "blur(4px)",
        position: "sticky", top: 0, zIndex: 100,
      }}>
        <div>
          <div style={{ fontSize: 20, fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, letterSpacing: "0.12em", color: glowGreen, textShadow: `0 0 14px ${glowGreen}` }}>
            ◈ NET·PROBE
          </div>
          <div style={{ fontSize: 10, color: dimGreen, letterSpacing: "0.2em" }}>CONNECTIVITY INSPECTOR v2.0</div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: 13, color: dimGreen }}>{time.toLocaleTimeString()}</div>
          <div style={{ fontSize: 10, color: "#0A5530", marginTop: 2 }}>{time.toLocaleDateString()}</div>
        </div>
      </div>

      <div style={{ maxWidth: 960, margin: "0 auto", padding: "28px 24px" }}>

        {/* Status bar */}
        <div style={{
          display: "flex", alignItems: "center", gap: 16, marginBottom: 28,
          padding: "10px 16px", background: cardBg, border: `1px solid ${borderColor}`, borderRadius: 4,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{
              width: 8, height: 8, borderRadius: "50%",
              background: navigator.onLine ? glowGreen : "#FF4545",
              boxShadow: `0 0 8px ${navigator.onLine ? glowGreen : "#FF4545"}`,
              animation: "pulse 2s infinite",
            }} />
            <span style={{ fontSize: 11, color: navigator.onLine ? glowGreen : "#FF4545" }}>
              {navigator.onLine ? "CONNECTED" : "OFFLINE"}
            </span>
          </div>
          <span style={{ color: borderColor }}>|</span>
          <span style={{ fontSize: 11, color: dimGreen }}>
            {getOSIcon(navigator.userAgent)} {os}
          </span>
          <span style={{ color: borderColor }}>|</span>
          <span style={{ fontSize: 11, color: dimGreen }}>
            {getBrowserIcon(navigator.userAgent)} {browser}
          </span>
          <div style={{ marginLeft: "auto" }}>
            <button
              onClick={fetchData}
              disabled={refreshing}
              style={{
                background: "transparent", border: `1px solid ${refreshing ? borderColor : glowGreen}`,
                color: refreshing ? dimGreen : glowGreen, fontFamily: "'Share Tech Mono', monospace",
                fontSize: 11, padding: "5px 14px", cursor: refreshing ? "not-allowed" : "pointer",
                letterSpacing: "0.1em", borderRadius: 2,
                boxShadow: refreshing ? "none" : `0 0 8px rgba(0,255,156,0.2)`,
                transition: "all 0.2s",
              }}
            >
              {refreshing ? "SCANNING..." : "↺ REFRESH"}
            </button>
          </div>
        </div>

        {/* IP Hero */}
        <div style={{
          background: cardBg,
          border: `1px solid ${borderColor}`,
          borderRadius: 6,
          padding: "24px 28px",
          marginBottom: 20,
          textAlign: "center",
          boxShadow: `inset 0 0 40px rgba(0,255,156,0.03)`,
        }}>
          <div style={{ fontSize: 10, color: dimGreen, letterSpacing: "0.2em", marginBottom: 8 }}>◆ YOUR PUBLIC IP ADDRESS</div>
          <div style={{
            fontSize: 42, fontFamily: "'Rajdhani', sans-serif", fontWeight: 700,
            color: glowGreen,
            textShadow: `0 0 30px rgba(0,255,156,0.6), 0 0 60px rgba(0,255,156,0.2)`,
            letterSpacing: "0.08em",
          }}>
            {loading ? <><BlinkCursor /></> : (ipData?.ip || "Unavailable")}
          </div>
          {!loading && ipData && (
            <div style={{ fontSize: 12, color: dimGreen, marginTop: 8 }}>
              {loc?.city && `${loc.city}, `}{loc?.region && `${loc.region}, `}{loc?.country}
            </div>
          )}
          {!loading && ipData && (ipData.is_vpn || ipData.is_proxy) && (
            <div style={{ marginTop: 8, fontSize: 11, color: "#FFD600", background: "rgba(255,214,0,0.08)", padding: "4px 12px", borderRadius: 3, display: "inline-block" }}>
              ⚠ VPN / PROXY DETECTED
            </div>
          )}
        </div>

        {/* Grid of stats */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 12, marginBottom: 20 }}>
          <StatCard label="ISP / Operator" value={asn?.org} loading={loading} icon="🏢" />
          <StatCard label="ASN" value={asn?.asn ? `AS${asn.asn}` : null} loading={loading} icon="🔢" />
          <StatCard label="Timezone" value={loc?.timezone} loading={loading} icon="🕐" />
          <StatCard label="Coordinates" value={loc?.latitude && loc?.longitude ? `${loc.latitude.toFixed(4)}, ${loc.longitude.toFixed(4)}` : null} loading={loading} icon="📍" />
          <StatCard label="Screen Resolution" value={`${window.screen.width} × ${window.screen.height}`} loading={false} icon="🖥" />
          <StatCard label="Language" value={navigator.language} loading={false} icon="🌐" />
          <StatCard label="CPU Cores" value={navigator.hardwareConcurrency ? `${navigator.hardwareConcurrency} cores` : null} loading={false} icon="⚙️" />
          <StatCard label="Device Memory" value={navigator.deviceMemory ? `${navigator.deviceMemory} GB` : null} loading={false} icon="💾" />
        </div>

        {/* Latency */}
        <div style={{
          background: cardBg, border: `1px solid ${borderColor}`,
          borderRadius: 4, padding: "16px 20px", marginBottom: 20,
        }}>
          <div style={{ fontSize: 10, color: dimGreen, letterSpacing: "0.15em", marginBottom: 12 }}>◆ NETWORK LATENCY (ROUND TRIP)</div>
          {ping !== null ? <PingBar value={ping} /> : (
            <div style={{ fontSize: 12, color: dimGreen, opacity: 0.5 }}>Measuring...</div>
          )}
          <div style={{ marginTop: 8, display: "flex", gap: 20, fontSize: 10, color: "#0A5530" }}>
            <span>● &lt;50ms EXCELLENT</span>
            <span style={{ color: "#6B5800" }}>● 50–120ms GOOD</span>
            <span style={{ color: "#5A1515" }}>● &gt;120ms POOR</span>
          </div>
        </div>

        {/* Terminal log */}
        <div style={{
          background: "#030A06",
          border: `1px solid ${borderColor}`,
          borderRadius: 4,
          padding: "14px 18px",
          fontFamily: "'Share Tech Mono', monospace",
          fontSize: 12,
        }}>
          <div style={{ fontSize: 10, color: dimGreen, letterSpacing: "0.15em", marginBottom: 10 }}>◆ SCAN LOG</div>
          {logLines.map((line, i) => (
            <div key={i} style={{
              color: i === logLines.length - 1 ? glowGreen : "#2A6040",
              marginBottom: 3,
              opacity: 0.6 + 0.4 * (i / logLines.length),
            }}>
              {line}
            </div>
          ))}
          <div style={{ marginTop: 6, color: dimGreen }}>
            {!loading && <BlinkCursor />}
          </div>
        </div>

        {/* Footer */}
        <div style={{ textAlign: "center", marginTop: 24, fontSize: 10, color: "#0A3320", letterSpacing: "0.15em" }}>
          ◈ NET·PROBE — DATOS INFORMATIVOS · NINGÚN DATO SE ALMACENA ◈
        </div>
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Share+Tech+Mono&family=Rajdhani:wght@600;700&display=swap');
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #050F0A; }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: #050F0A; }
        ::-webkit-scrollbar-thumb { background: #0D3320; border-radius: 3px; }
      `}</style>
    </div>
  );
}
