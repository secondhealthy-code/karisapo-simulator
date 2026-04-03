import { useState, useMemo, useRef, useEffect } from "react";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from "recharts";

// ── Calculation Logic ──
function calcMonthly(principal, annualRate, years) {
  if (annualRate === 0) return principal / (years * 12);
  const r = annualRate / 100 / 12;
  const n = years * 12;
  return (principal * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
}

function calcBreakdown(principal, annualRate) {
  if (annualRate === 0) return { interest: 0, principalPart: principal };
  const r = annualRate / 100 / 12;
  const interest = principal * r;
  return { interest, principalPart: 0 };
}

function fmt(n) {
  return Math.round(n).toLocaleString("ja-JP");
}
function fmtMan(n) {
  return Math.round(n / 10000).toLocaleString("ja-JP");
}

// ── Reform Presets ──
const reformPresets = [
  { name: "10年まるごとメンテパック", cost: 300, desc: "外壁屋根塗装＋防蟻＋バルコニー防水＋10年延長保証" },
  { name: "外壁塗装", cost: 150, desc: "外壁塗装単体工事" },
  { name: "太陽光・蓄電池", cost: 450, desc: "太陽光パネル＋蓄電池設置" },
  { name: "中規模リフォーム", cost: 200, desc: "水回り・内装リフォーム" },
  { name: "大規模リフォーム", cost: 500, desc: "水回り全体＋外装工事" },
];

// ── Bank Data ──
const banks = [
  { name: "千葉銀行", variable: 0.725, fixed10: 1.55 },
  { name: "千葉興業銀行", variable: 0.775, fixed10: 1.50 },
  { name: "京葉銀行", variable: 0.750, fixed10: 1.60 },
  { name: "ろうきん", variable: 0.80, fixed10: 1.35 },
  { name: "千葉信用金庫", variable: 0.85, fixed10: 1.65 },
  { name: "JA（農協）", variable: 0.80, fixed10: 1.45 },
];

// ── Styled Components ──
const cardStyle = {
  background: "#fff",
  borderRadius: 16,
  padding: "24px 20px",
  boxShadow: "0 2px 16px rgba(15,40,72,0.06)",
  marginBottom: 20,
};

const sectionTitle = (text, sub) => (
  <div style={{ marginBottom: 16 }}>
    <h2 style={{
      fontSize: 18, fontWeight: 800, color: "#0f2848", margin: 0, letterSpacing: "0.02em",
      display: "flex", alignItems: "center", gap: 8
    }}>
      <span style={{
        display: "inline-block", width: 4, height: 22, background: "linear-gradient(180deg,#e8963e,#d4782a)",
        borderRadius: 2, flexShrink: 0
      }} />
      {text}
    </h2>
    {sub && <p style={{ fontSize: 13, color: "#7a8a9e", margin: "4px 0 0 12px" }}>{sub}</p>}
  </div>
);

export default function KariSapoSimulator() {
  // ── State ──
  const [balance, setBalance] = useState(2000);
  const [currentRate, setCurrentRate] = useState(1.2);
  const [remainYears, setRemainYears] = useState(20);
  const [newRate, setNewRate] = useState(0.7);
  const [newYears, setNewYears] = useState(20);
  const [extendYears, setExtendYears] = useState(false);
  const [reformCost, setReformCost] = useState(0);
  const [selectedReform, setSelectedReform] = useState(-1);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showBanks, setShowBanks] = useState(false);
  const [animIn, setAnimIn] = useState(false);
  const resultRef = useRef(null);

  useEffect(() => { setAnimIn(true); }, []);
  useEffect(() => { setNewYears(remainYears); }, [remainYears]);

  // ── Calculations ──
  const result = useMemo(() => {
    const P_current = balance * 10000;
    const P_new = (balance + reformCost) * 10000;
    const yrs = extendYears ? newYears : remainYears;

    const monthlyCurrent = calcMonthly(P_current, currentRate, remainYears);
    const monthlyNew = calcMonthly(P_new, newRate, yrs);
    const totalCurrent = monthlyCurrent * remainYears * 12;
    const totalNew = monthlyNew * yrs * 12;

    const rCur = currentRate / 100 / 12;
    const rNew = newRate / 100 / 12;
    const interestCurrent = currentRate > 0 ? P_current * rCur : 0;
    const principalCurrent = monthlyCurrent - interestCurrent;
    const interestNew = newRate > 0 ? P_new * rNew : 0;
    const principalNew = monthlyNew - interestNew;

    const totalInterestCurrent = totalCurrent - P_current;
    const totalInterestNew = totalNew - P_new;

    const expenses = Math.round(P_new * 0.022 + 20000 + 120000);

    return {
      monthlyCurrent, monthlyNew,
      monthlySave: monthlyCurrent - monthlyNew,
      totalCurrent, totalNew,
      totalSave: totalCurrent - totalNew - expenses,
      rateDiff: currentRate - newRate,
      interestCurrent, principalCurrent,
      interestNew, principalNew,
      totalInterestCurrent, totalInterestNew,
      expenses, yrs,
    };
  }, [balance, currentRate, remainYears, newRate, newYears, extendYears, reformCost]);

  const pieDataCurrent = [
    { name: "元本", value: Math.max(0, result.principalCurrent) },
    { name: "利息", value: Math.max(0, result.interestCurrent) },
  ];
  const pieDataNew = [
    { name: "元本", value: Math.max(0, result.principalNew) },
    { name: "利息", value: Math.max(0, result.interestNew) },
  ];

  const barData = [
    { name: "現在", total: Math.round(result.totalCurrent), interest: Math.round(result.totalInterestCurrent) },
    { name: "借り換え後", total: Math.round(result.totalNew), interest: Math.round(result.totalInterestNew) },
  ];

  const PIE_COLORS = ["#0f2848", "#e8963e"];

  const sliderTrack = (val, min, max, color = "#0f2848") => ({
    width: "100%", height: 6, appearance: "none", WebkitAppearance: "none",
    background: `linear-gradient(to right, ${color} 0%, ${color} ${((val - min) / (max - min)) * 100}%, #dde3ec ${((val - min) / (max - min)) * 100}%, #dde3ec 100%)`,
    borderRadius: 3, outline: "none", cursor: "pointer",
  });

  return (
    <div style={{
      minHeight: "100vh", background: "linear-gradient(175deg, #f0f4f8 0%, #e8ecf2 40%, #f5f0eb 100%)",
      fontFamily: "'Noto Sans JP', 'Hiragino Sans', 'Yu Gothic UI', sans-serif",
      maxWidth: 480, margin: "0 auto", padding: "0 0 40px",
      opacity: animIn ? 1 : 0, transition: "opacity 0.6s ease",
    }}>
      {/* ── Header ── */}
      <div style={{
        background: "linear-gradient(135deg, #0f2848 0%, #1a3a5c 50%, #0f2848 100%)",
        padding: "32px 20px 28px", textAlign: "center", position: "relative", overflow: "hidden",
      }}>
        <div style={{
          position: "absolute", top: -40, right: -40, width: 160, height: 160,
          borderRadius: "50%", background: "rgba(232,150,62,0.12)",
        }} />
        <div style={{
          position: "absolute", bottom: -30, left: -30, width: 120, height: 120,
          borderRadius: "50%", background: "rgba(255,255,255,0.04)",
        }} />
        <div style={{
          display: "inline-block", padding: "4px 16px", borderRadius: 20,
          background: "rgba(232,150,62,0.2)", marginBottom: 12,
        }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: "#e8963e", letterSpacing: "0.1em" }}>
            カリサポ ー 住宅ローン借り換えサービス
          </span>
        </div>
        <h1 style={{
          fontSize: 22, fontWeight: 900, color: "#fff", margin: "0 0 8px",
          lineHeight: 1.4, letterSpacing: "0.02em",
        }}>
          住宅ローン<br />借り換えシミュレーター
        </h1>
        <p style={{ fontSize: 13, color: "rgba(255,255,255,0.7)", margin: 0, lineHeight: 1.6 }}>
          3つの情報を入力するだけで<br />借り換えメリットを無料診断
        </p>
        <div style={{
          marginTop: 16, display: "inline-flex", alignItems: "center", gap: 6,
          background: "linear-gradient(90deg, #e8963e, #d4782a)", borderRadius: 24,
          padding: "8px 20px",
        }}>
          <span style={{ fontSize: 13, fontWeight: 700, color: "#fff" }}>月々最大</span>
          <span style={{ fontSize: 28, fontWeight: 900, color: "#fff", lineHeight: 1 }}>4万円</span>
          <span style={{ fontSize: 13, fontWeight: 700, color: "#fff" }}>削減！</span>
        </div>
      </div>

      {/* ── Alert Banner ── */}
      <div style={{
        margin: "16px 16px 0", padding: "14px 16px", borderRadius: 12,
        background: "linear-gradient(90deg, #fff8f0, #fff5eb)",
        border: "1px solid #f0d4b0",
      }}>
        <p style={{ fontSize: 13, color: "#8b5e2a", margin: 0, lineHeight: 1.7, fontWeight: 500 }}>
          <span style={{ fontWeight: 800 }}>2026年4月現在</span>、10年前に比べ金利は約<span style={{ fontWeight: 800, color: "#d4782a" }}>0.5%上昇</span>しています。
          借りたままの方は、<span style={{ fontWeight: 800 }}>金利を見直して借り換えるチャンス</span>です！
        </p>
      </div>

      {/* ── Input Section ── */}
      <div style={{ padding: "16px 16px 0" }}>
        <div style={cardStyle}>
          {sectionTitle("基本情報を入力", "現在の住宅ローンの情報を入力してください")}

          {/* Balance */}
          <div style={{ marginBottom: 24 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 }}>
              <label style={{ fontSize: 14, fontWeight: 700, color: "#2c3e50" }}>住宅ローン残債金額</label>
              <div style={{ display: "flex", alignItems: "baseline", gap: 4 }}>
                <input type="number" value={balance} onChange={e => setBalance(Math.min(5000, Math.max(100, Number(e.target.value))))}
                  style={{
                    width: 80, textAlign: "right", fontSize: 22, fontWeight: 800, color: "#0f2848",
                    border: "none", borderBottom: "2px solid #e8963e", background: "transparent",
                    outline: "none", padding: "2px 0",
                  }} />
                <span style={{ fontSize: 14, fontWeight: 700, color: "#5a6a7e" }}>万円</span>
              </div>
            </div>
            <input type="range" min={100} max={5000} step={50} value={balance}
              onChange={e => setBalance(Number(e.target.value))}
              style={sliderTrack(balance, 100, 5000)} />
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "#9aa5b4", marginTop: 4 }}>
              <span>100万円</span><span>5,000万円</span>
            </div>
          </div>

          {/* Current Rate */}
          <div style={{ marginBottom: 24 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 }}>
              <label style={{ fontSize: 14, fontWeight: 700, color: "#2c3e50" }}>現在の住宅ローン金利</label>
              <div style={{ display: "flex", alignItems: "baseline", gap: 4 }}>
                <input type="number" value={currentRate} step={0.1}
                  onChange={e => setCurrentRate(Math.min(5.0, Math.max(0.1, Number(e.target.value))))}
                  style={{
                    width: 60, textAlign: "right", fontSize: 22, fontWeight: 800, color: "#0f2848",
                    border: "none", borderBottom: "2px solid #e8963e", background: "transparent",
                    outline: "none", padding: "2px 0",
                  }} />
                <span style={{ fontSize: 14, fontWeight: 700, color: "#5a6a7e" }}>%</span>
              </div>
            </div>
            <input type="range" min={0.1} max={5.0} step={0.1} value={currentRate}
              onChange={e => setCurrentRate(Number(e.target.value))}
              style={sliderTrack(currentRate, 0.1, 5.0)} />
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "#9aa5b4", marginTop: 4 }}>
              <span>0.1%</span><span>5.0%</span>
            </div>
            <p style={{ fontSize: 11, color: "#9aa5b4", margin: "6px 0 0", lineHeight: 1.5 }}>
              ※ 現在お借入れの住宅ローンの金利をご入力ください。ご不明な場合は返済明細書をご確認ください。
            </p>
          </div>

          {/* Remaining Years */}
          <div style={{ marginBottom: 8 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 }}>
              <label style={{ fontSize: 14, fontWeight: 700, color: "#2c3e50" }}>残りの返済年数</label>
              <div style={{ display: "flex", alignItems: "baseline", gap: 4 }}>
                <input type="number" value={remainYears}
                  onChange={e => setRemainYears(Math.min(35, Math.max(1, Number(e.target.value))))}
                  style={{
                    width: 50, textAlign: "right", fontSize: 22, fontWeight: 800, color: "#0f2848",
                    border: "none", borderBottom: "2px solid #e8963e", background: "transparent",
                    outline: "none", padding: "2px 0",
                  }} />
                <span style={{ fontSize: 14, fontWeight: 700, color: "#5a6a7e" }}>年</span>
              </div>
            </div>
            <input type="range" min={1} max={35} step={1} value={remainYears}
              onChange={e => setRemainYears(Number(e.target.value))}
              style={sliderTrack(remainYears, 1, 35)} />
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "#9aa5b4", marginTop: 4 }}>
              <span>1年</span><span>35年</span>
            </div>
          </div>
        </div>

        {/* ── Advanced Settings ── */}
        <div style={cardStyle}>
          <button onClick={() => setShowAdvanced(!showAdvanced)} style={{
            width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center",
            background: "none", border: "none", cursor: "pointer", padding: 0,
          }}>
            {sectionTitle("詳細設定", "借り換え後の条件を変更できます")}
            <span style={{
              fontSize: 20, color: "#7a8a9e", transition: "transform 0.3s",
              transform: showAdvanced ? "rotate(180deg)" : "rotate(0deg)",
            }}>▼</span>
          </button>

          {showAdvanced && (
            <div style={{ marginTop: 8 }}>
              {/* New Rate */}
              <div style={{ marginBottom: 20 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 }}>
                  <label style={{ fontSize: 13, fontWeight: 700, color: "#2c3e50" }}>借り換え後の金利（変動）</label>
                  <div style={{ display: "flex", alignItems: "baseline", gap: 4 }}>
                    <input type="number" value={newRate} step={0.1}
                      onChange={e => setNewRate(Math.min(5.0, Math.max(0.1, Number(e.target.value))))}
                      style={{
                        width: 56, textAlign: "right", fontSize: 20, fontWeight: 800, color: "#0f2848",
                        border: "none", borderBottom: "2px solid #e8963e", background: "transparent",
                        outline: "none",
                      }} />
                    <span style={{ fontSize: 13, fontWeight: 700, color: "#5a6a7e" }}>%</span>
                  </div>
                </div>
                <input type="range" min={0.1} max={5.0} step={0.1} value={newRate}
                  onChange={e => setNewRate(Number(e.target.value))}
                  style={sliderTrack(newRate, 0.1, 5.0, "#e8963e")} />
              </div>

              {/* Extend Years Toggle */}
              <div style={{
                marginBottom: 16, padding: "12px 16px", borderRadius: 10,
                background: extendYears ? "#f0f7ff" : "#f8f9fa",
                border: `1px solid ${extendYears ? "#b0d0f0" : "#e8ecf0"}`,
                transition: "all 0.3s",
              }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <label style={{ fontSize: 13, fontWeight: 700, color: "#2c3e50" }}>返済年数を延長する</label>
                  <div onClick={() => setExtendYears(!extendYears)} style={{
                    width: 48, height: 26, borderRadius: 13, cursor: "pointer", position: "relative",
                    background: extendYears ? "#0f2848" : "#ccc", transition: "background 0.3s",
                  }}>
                    <div style={{
                      width: 22, height: 22, borderRadius: "50%", background: "#fff",
                      position: "absolute", top: 2, left: extendYears ? 24 : 2,
                      transition: "left 0.3s", boxShadow: "0 1px 4px rgba(0,0,0,0.2)",
                    }} />
                  </div>
                </div>
                {extendYears && (
                  <div style={{ marginTop: 12 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 6 }}>
                      <span style={{ fontSize: 13, color: "#5a6a7e" }}>延長後の返済年数</span>
                      <div style={{ display: "flex", alignItems: "baseline", gap: 4 }}>
                        <input type="number" value={newYears}
                          onChange={e => setNewYears(Math.min(35, Math.max(remainYears, Number(e.target.value))))}
                          style={{
                            width: 46, textAlign: "right", fontSize: 18, fontWeight: 800, color: "#0f2848",
                            border: "none", borderBottom: "2px solid #0f2848", background: "transparent", outline: "none",
                          }} />
                        <span style={{ fontSize: 13, fontWeight: 600, color: "#5a6a7e" }}>年</span>
                      </div>
                    </div>
                    <input type="range" min={remainYears} max={35} step={1} value={newYears}
                      onChange={e => setNewYears(Number(e.target.value))}
                      style={sliderTrack(newYears, remainYears, 35, "#0f2848")} />
                  </div>
                )}
              </div>

              {/* Reform Cost */}
              <div>
                <label style={{ fontSize: 13, fontWeight: 700, color: "#2c3e50", display: "block", marginBottom: 8 }}>
                  リフォーム費用合算
                </label>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
                  <button onClick={() => { setReformCost(0); setSelectedReform(-1); }}
                    style={{
                      padding: "6px 14px", borderRadius: 20, fontSize: 12, fontWeight: 600, cursor: "pointer",
                      border: selectedReform === -1 ? "2px solid #0f2848" : "1px solid #ccc",
                      background: selectedReform === -1 ? "#0f2848" : "#fff",
                      color: selectedReform === -1 ? "#fff" : "#5a6a7e",
                    }}>なし</button>
                  {reformPresets.map((r, i) => (
                    <button key={i} onClick={() => { setReformCost(r.cost); setSelectedReform(i); }}
                      style={{
                        padding: "6px 14px", borderRadius: 20, fontSize: 12, fontWeight: 600, cursor: "pointer",
                        border: selectedReform === i ? "2px solid #e8963e" : "1px solid #ccc",
                        background: selectedReform === i ? "#fff8f0" : "#fff",
                        color: selectedReform === i ? "#d4782a" : "#5a6a7e",
                      }}>
                      {r.name} ({r.cost}万円)
                    </button>
                  ))}
                </div>
                {selectedReform >= 0 && (
                  <p style={{ fontSize: 12, color: "#8b5e2a", background: "#fff8f0", padding: "8px 12px", borderRadius: 8, margin: 0 }}>
                    {reformPresets[selectedReform].desc}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* ══════════════════════════════════════ */}
        {/* ── Result Section ── */}
        {/* ══════════════════════════════════════ */}
        <div ref={resultRef} style={{
          ...cardStyle, background: "linear-gradient(135deg, #0f2848 0%, #1a3a5c 100%)",
          padding: "28px 20px", position: "relative", overflow: "hidden",
        }}>
          <div style={{
            position: "absolute", top: -20, right: -20, width: 120, height: 120,
            borderRadius: "50%", background: "rgba(232,150,62,0.1)",
          }} />

          <h2 style={{ fontSize: 17, fontWeight: 800, color: "#fff", margin: "0 0 20px", textAlign: "center" }}>
            シミュレーション結果
          </h2>

          {/* Monthly Savings Highlight */}
          <div style={{
            textAlign: "center", padding: "20px 16px", borderRadius: 14,
            background: "linear-gradient(135deg, rgba(232,150,62,0.15), rgba(232,150,62,0.08))",
            border: "1px solid rgba(232,150,62,0.3)", marginBottom: 20,
          }}>
            <p style={{ fontSize: 12, color: "rgba(255,255,255,0.7)", margin: "0 0 4px" }}>月々の削減額</p>
            <div style={{ display: "flex", alignItems: "baseline", justifyContent: "center", gap: 4 }}>
              {result.monthlySave > 0 ? (
                <>
                  <span style={{ fontSize: 14, color: "#e8963e", fontWeight: 700 }}>▼</span>
                  <span style={{ fontSize: 40, fontWeight: 900, color: "#e8963e", lineHeight: 1 }}>
                    {fmt(result.monthlySave)}
                  </span>
                  <span style={{ fontSize: 16, fontWeight: 700, color: "#e8963e" }}>円</span>
                </>
              ) : (
                <span style={{ fontSize: 18, fontWeight: 700, color: "rgba(255,255,255,0.6)" }}>
                  借り換え後の方が高くなります
                </span>
              )}
            </div>
            {result.monthlySave > 0 && (
              <p style={{ fontSize: 12, color: "rgba(255,255,255,0.5)", margin: "8px 0 0" }}>
                年間 約{fmtMan(result.monthlySave * 12)}万円のお得
              </p>
            )}
          </div>

          {/* Comparison Grid */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
            <div style={{
              background: "rgba(255,255,255,0.06)", borderRadius: 12, padding: "16px 12px", textAlign: "center",
            }}>
              <p style={{ fontSize: 11, color: "rgba(255,255,255,0.5)", margin: "0 0 4px" }}>現在の月々返済額</p>
              <p style={{ fontSize: 22, fontWeight: 800, color: "#fff", margin: 0 }}>{fmt(result.monthlyCurrent)}<span style={{ fontSize: 12 }}>円</span></p>
              <p style={{ fontSize: 11, color: "rgba(255,255,255,0.4)", margin: "4px 0 0" }}>金利 {currentRate}%</p>
            </div>
            <div style={{
              background: "rgba(232,150,62,0.12)", borderRadius: 12, padding: "16px 12px", textAlign: "center",
              border: "1px solid rgba(232,150,62,0.3)",
            }}>
              <p style={{ fontSize: 11, color: "rgba(255,255,255,0.5)", margin: "0 0 4px" }}>借り換え後の月々</p>
              <p style={{ fontSize: 22, fontWeight: 800, color: "#e8963e", margin: 0 }}>{fmt(result.monthlyNew)}<span style={{ fontSize: 12 }}>円</span></p>
              <p style={{ fontSize: 11, color: "rgba(255,255,255,0.4)", margin: "4px 0 0" }}>金利 {newRate}% / {result.yrs}年</p>
            </div>
          </div>

          {/* Total Comparison */}
          <div style={{
            background: "rgba(255,255,255,0.05)", borderRadius: 12, padding: "16px", marginBottom: 16,
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <span style={{ fontSize: 13, color: "rgba(255,255,255,0.6)" }}>総返済額（現在）</span>
              <span style={{ fontSize: 16, fontWeight: 700, color: "#fff" }}>{fmtMan(result.totalCurrent)}万円</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <span style={{ fontSize: 13, color: "rgba(255,255,255,0.6)" }}>総返済額（借り換え後）</span>
              <span style={{ fontSize: 16, fontWeight: 700, color: "#e8963e" }}>{fmtMan(result.totalNew)}万円</span>
            </div>
            <div style={{
              borderTop: "1px solid rgba(255,255,255,0.1)", paddingTop: 12,
              display: "flex", justifyContent: "space-between", alignItems: "center",
            }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: "rgba(255,255,255,0.8)" }}>総額削減（諸費用差引後）</span>
              <span style={{ fontSize: 18, fontWeight: 900, color: result.totalSave > 0 ? "#4ade80" : "#ff6b6b" }}>
                {result.totalSave > 0 ? "▼" : "▲"} {fmtMan(Math.abs(result.totalSave))}万円
              </span>
            </div>
          </div>

          {/* Rate Diff + Expenses */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <div style={{ background: "rgba(255,255,255,0.06)", borderRadius: 10, padding: "12px", textAlign: "center" }}>
              <p style={{ fontSize: 11, color: "rgba(255,255,255,0.5)", margin: "0 0 4px" }}>金利差</p>
              <p style={{ fontSize: 20, fontWeight: 800, color: result.rateDiff > 0 ? "#4ade80" : "#ff6b6b", margin: 0 }}>
                {result.rateDiff > 0 ? "-" : "+"}{Math.abs(result.rateDiff).toFixed(1)}%
              </p>
            </div>
            <div style={{ background: "rgba(255,255,255,0.06)", borderRadius: 10, padding: "12px", textAlign: "center" }}>
              <p style={{ fontSize: 11, color: "rgba(255,255,255,0.5)", margin: "0 0 4px" }}>借り換え諸費用概算</p>
              <p style={{ fontSize: 16, fontWeight: 700, color: "rgba(255,255,255,0.8)", margin: 0 }}>
                約{fmtMan(result.expenses)}万円
              </p>
            </div>
          </div>
        </div>

        {/* ── Charts ── */}
        <div style={cardStyle}>
          {sectionTitle("返済内訳（月々）", "元本と利息の内訳")}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            {[
              { label: "現在", data: pieDataCurrent, rate: currentRate },
              { label: "借り換え後", data: pieDataNew, rate: newRate },
            ].map((item, idx) => (
              <div key={idx} style={{ textAlign: "center" }}>
                <p style={{ fontSize: 12, fontWeight: 700, color: "#5a6a7e", margin: "0 0 4px" }}>{item.label}（{item.rate}%）</p>
                <ResponsiveContainer width="100%" height={140}>
                  <PieChart>
                    <Pie data={item.data} dataKey="value" cx="50%" cy="50%"
                      innerRadius={30} outerRadius={55} strokeWidth={0}>
                      {item.data.map((_, i) => (
                        <Cell key={i} fill={PIE_COLORS[i]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={v => `${fmt(v)}円`} />
                  </PieChart>
                </ResponsiveContainer>
                <div style={{ display: "flex", justifyContent: "center", gap: 12, marginTop: 4 }}>
                  <span style={{ fontSize: 11, color: "#0f2848" }}>● 元本</span>
                  <span style={{ fontSize: 11, color: "#e8963e" }}>● 利息</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Total Comparison Bar Chart */}
        <div style={cardStyle}>
          {sectionTitle("総返済額の比較")}
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={barData} barCategoryGap="30%">
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#5a6a7e" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "#9aa5b4" }} axisLine={false} tickLine={false}
                tickFormatter={v => `${Math.round(v / 10000)}万`} width={50} />
              <Tooltip formatter={v => `${fmtMan(v)}万円`} />
              <Bar dataKey="total" name="総返済額" fill="#0f2848" radius={[6, 6, 0, 0]} />
              <Bar dataKey="interest" name="うち利息" fill="#e8963e" radius={[6, 6, 0, 0]} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* ── Bank Comparison ── */}
        <div style={cardStyle}>
          <button onClick={() => setShowBanks(!showBanks)} style={{
            width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center",
            background: "none", border: "none", cursor: "pointer", padding: 0,
          }}>
            {sectionTitle("金融機関 金利比較", "千葉エリア主要金融機関")}
            <span style={{
              fontSize: 20, color: "#7a8a9e", transition: "transform 0.3s",
              transform: showBanks ? "rotate(180deg)" : "rotate(0deg)",
            }}>▼</span>
          </button>
          {showBanks && (
            <div style={{ overflowX: "auto", marginTop: 8 }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr style={{ background: "#0f2848" }}>
                    <th style={{ padding: "10px 12px", color: "#fff", fontWeight: 700, textAlign: "left", borderRadius: "8px 0 0 0" }}>金融機関</th>
                    <th style={{ padding: "10px 12px", color: "#fff", fontWeight: 700, textAlign: "center" }}>変動金利</th>
                    <th style={{ padding: "10px 12px", color: "#fff", fontWeight: 700, textAlign: "center", borderRadius: "0 8px 0 0" }}>10年固定</th>
                  </tr>
                </thead>
                <tbody>
                  {banks.map((b, i) => (
                    <tr key={i} style={{ background: i % 2 === 0 ? "#f8fafb" : "#fff" }}>
                      <td style={{ padding: "10px 12px", fontWeight: 600, color: "#2c3e50", borderBottom: "1px solid #eef1f5" }}>{b.name}</td>
                      <td style={{ padding: "10px 12px", textAlign: "center", fontWeight: 700, color: "#0f2848", borderBottom: "1px solid #eef1f5" }}>{b.variable.toFixed(3)}%</td>
                      <td style={{ padding: "10px 12px", textAlign: "center", fontWeight: 700, color: "#5a6a7e", borderBottom: "1px solid #eef1f5" }}>{b.fixed10.toFixed(2)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p style={{ fontSize: 11, color: "#9aa5b4", margin: "8px 0 0", lineHeight: 1.5 }}>
                ※ 金利は2026年4月時点の参考値です。最新の金利は各金融機関にお問い合わせください。
              </p>
            </div>
          )}
        </div>

        {/* ── CTA Section ── */}
        <div style={{
          ...cardStyle, background: "linear-gradient(135deg, #fff8f0, #fff5eb)",
          border: "1px solid #f0d4b0", textAlign: "center", padding: "28px 20px",
        }}>
          <p style={{ fontSize: 20, fontWeight: 900, color: "#0f2848", margin: "0 0 8px" }}>
            借り換えの無料相談はこちら
          </p>
          <p style={{ fontSize: 13, color: "#7a8a9e", margin: "0 0 20px", lineHeight: 1.6 }}>
            金融機関の比較・最適プランのご提案を<br />専門スタッフが無料でサポートします
          </p>
          <a href="https://www.karikae-madoguchi.com/" target="_blank" rel="noopener noreferrer"
            style={{
              display: "block", padding: "16px 24px", borderRadius: 12, textDecoration: "none",
              background: "linear-gradient(135deg, #e8963e, #d4782a)", color: "#fff",
              fontSize: 16, fontWeight: 800, marginBottom: 10,
              boxShadow: "0 4px 16px rgba(232,150,62,0.35)", letterSpacing: "0.05em",
            }}>
            カリサポ 公式サイトで相談する
          </a>
          <a href="https://www.instagram.com/karisapokuramoto/" target="_blank" rel="noopener noreferrer"
            style={{
              display: "block", padding: "14px 24px", borderRadius: 12, textDecoration: "none",
              background: "#fff", color: "#0f2848", border: "2px solid #0f2848",
              fontSize: 14, fontWeight: 700, marginBottom: 10,
            }}>
            Instagram をフォローする
          </a>
         <a href="https://line.me/R/ti/p/@440txxip?ts=02150008&oat_content=url" target="_blank" rel="noopener noreferrer" style={{
            display: "inline-flex", alignItems: "center", gap: 6, padding: "10px 20px",
            borderRadius: 10, background: "#06C755", marginTop: 4, textDecoration: "none",
          }}>
            <span style={{ fontSize: 18 }}>💬</span>
            <span style={{ fontSize: 14, fontWeight: 800, color: "#fff" }}>LINE で無料診断する</span>
          </a>
        </div>

        {/* ── Disclaimer ── */}
        <div style={{
          padding: "16px 20px", borderRadius: 12, background: "rgba(255,255,255,0.6)",
          marginTop: 4,
        }}>
          <p style={{ fontSize: 11, fontWeight: 700, color: "#7a8a9e", margin: "0 0 6px" }}>ご注意事項</p>
          <ul style={{ fontSize: 11, color: "#9aa5b4", margin: 0, padding: "0 0 0 16px", lineHeight: 1.8 }}>
            <li>本シミュレーションの結果は概算です。実際の借り換え条件・諸費用は金融機関により異なります。</li>
            <li>表示される金利は2026年4月時点の参考値です。</li>
            <li>借り換えには審査があり、ご希望に添えない場合があります。</li>
            <li>リフォーム費用は概算です。実際の施工費用は現地調査後の見積りにて確定します。</li>
          </ul>
        </div>

        {/* Footer */}
        <div style={{ textAlign: "center", padding: "24px 0 0" }}>
          <p style={{ fontSize: 11, color: "#9aa5b4", margin: 0 }}>
            Powered by カリサポ ー 住宅ローン借り換えサービス
          </p>
        </div>
      </div>

      {/* ── Global Slider Styles ── */}
      <style>{`
        input[type="range"]::-webkit-slider-thumb {
          -webkit-appearance: none; appearance: none;
          width: 22px; height: 22px; border-radius: 50%;
          background: #fff; border: 3px solid #0f2848;
          box-shadow: 0 2px 6px rgba(0,0,0,0.15); cursor: pointer;
        }
        input[type="range"]::-moz-range-thumb {
          width: 22px; height: 22px; border-radius: 50%;
          background: #fff; border: 3px solid #0f2848;
          box-shadow: 0 2px 6px rgba(0,0,0,0.15); cursor: pointer;
        }
        input[type="number"]::-webkit-inner-spin-button,
        input[type="number"]::-webkit-outer-spin-button {
          -webkit-appearance: none; margin: 0;
        }
        input[type="number"] { -moz-appearance: textfield; }
        * { box-sizing: border-box; }
      `}</style>
    </div>
  );
}
