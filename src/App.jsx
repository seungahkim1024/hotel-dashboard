import React, { useState } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, 
         LineChart, Line, PieChart, Pie, Cell, RadarChart, PolarGrid, PolarAngleAxis, 
         PolarRadiusAxis, Radar, AreaChart, Area } from "recharts";

const COLORS = {
  primary: "#1a1a2e",
  secondary: "#16213e", 
  accent: "#0f3460",
  highlight: "#e94560",
  gold: "#f5a623",
  teal: "#00d2d3",
  soft: "#a29bfe",
  bg: "#0d1117",
  card: "#161b22",
  border: "#30363d",
  text: "#c9d1d9",
  textBright: "#f0f6fc",
  green: "#3fb950",
  red: "#f85149",
  blue: "#58a6ff",
  purple: "#bc8cff",
};

const modelResults = {
  LR: { acc: 0.8038, prec: 0.8476, rec: 0.575, f1: 0.6852, auc: 0.854, cm: [[14036,913],[3753,5078]], name: "Logistic Regression" },
  GB_base: { acc: 0.8302, prec: 0.8492, rec: 0.6599, f1: 0.7427, auc: 0.9005, cm: [[13914,1035],[3003,5828]], name: "GradientBoosting (기본)" },
  GB_tuned: { acc: 0.8402, prec: 0.8497, rec: 0.6921, f1: 0.7629, auc: 0.9074, cm: [[13868,1081],[2719,6112]], name: "GradientBoosting (튜닝)" }
};

const featureImportance = [
  { name: "deposit_type", value: 0.3192, label: "보증금 유형" },
  { name: "lead_time", value: 0.1137, label: "리드타임" },
  { name: "market_segment", value: 0.0937, label: "마켓 세그먼트" },
  { name: "special_requests", value: 0.0786, label: "특별 요청 수" },
  { name: "room_changed", value: 0.0776, label: "객실 변경 여부" },
  { name: "prev_cancel", value: 0.0718, label: "과거 취소 이력" },
  { name: "parking", value: 0.0433, label: "주차 요청" },
  { name: "adr", value: 0.0425, label: "일평균 요금(ADR)" },
  { name: "customer_type", value: 0.0408, label: "고객 유형" },
  { name: "booking_changes", value: 0.0334, label: "예약 변경 횟수" },
];

const cancelBySegment = [
  { segment: "Groups", city: 68.9, resort: 42.4, contribution: 27.4 },
  { segment: "Offline TA/TO", city: 42.8, resort: 15.1, contribution: 16.5 },
  { segment: "Online TA", city: 37.4, resort: 35.4, contribution: 47.0 },
  { segment: "Corporate", city: 21.4, resort: 15.9, contribution: 1.9 },
  { segment: "Direct", city: 17.3, resort: 13.6, contribution: 3.7 },
  { segment: "Complementary", city: 10.7, resort: 16.6, contribution: 0.5 },
];

const leadTimeData = [
  { group: "단기(0-60일)", city: 27.8, resort: 17.6 },
  { group: "중기(61-180일)", city: 45.8, resort: 36.7 },
  { group: "장기(181일+)", city: 64.0, resort: 41.5 },
];

const specialReqData = [
  { requests: "0건", rate: 47.9, count: 69990 },
  { requests: "1건", rate: 22.1, count: 33121 },
  { requests: "2건", rate: 22.1, count: 12922 },
  { requests: "3건", rate: 17.9, count: 2487 },
  { requests: "4건+", rate: 10.6, count: 377 },
];

const depositData = [
  { type: "보증금 없음", city: 30.5, resort: 24.9 },
  { type: "환불 불가", city: 99.8, resort: 96.0 },
  { type: "환불 가능", city: 70.0, resort: 15.5 },
];

const rocData = {
  LR: {fpr:[0,0.002,0.003,0.006,0.017,0.03,0.043,0.057,0.074,0.095,0.117,0.142,0.164,0.192,0.219,0.247,0.277,0.31,0.346,0.379,0.416,0.452,0.489,0.52,0.555,0.591,0.633,0.684,0.738,0.815,0.926],tpr:[0,0.134,0.277,0.389,0.445,0.488,0.529,0.565,0.599,0.629,0.653,0.677,0.698,0.718,0.74,0.761,0.78,0.803,0.821,0.841,0.859,0.875,0.892,0.912,0.931,0.948,0.962,0.973,0.983,0.992,1]},
  GB_base: {fpr:[0,0,0,0.006,0.016,0.026,0.038,0.051,0.065,0.079,0.097,0.116,0.136,0.159,0.187,0.212,0.238,0.267,0.295,0.325,0.357,0.39,0.426,0.469,0.516,0.563,0.616,0.68,0.744,0.825,0.979],tpr:[0,0.202,0.347,0.439,0.484,0.535,0.582,0.621,0.652,0.682,0.707,0.733,0.759,0.782,0.804,0.824,0.844,0.862,0.88,0.896,0.909,0.924,0.937,0.95,0.96,0.97,0.98,0.987,0.992,0.996,1]},
  GB_tuned: {fpr:[0,0,0,0.003,0.012,0.022,0.033,0.044,0.056,0.07,0.087,0.105,0.125,0.147,0.17,0.194,0.219,0.246,0.274,0.303,0.334,0.374,0.415,0.46,0.504,0.554,0.617,0.685,0.753,0.827,0.972],tpr:[0,0.187,0.325,0.428,0.483,0.532,0.573,0.618,0.653,0.688,0.713,0.738,0.761,0.783,0.805,0.826,0.844,0.863,0.88,0.896,0.912,0.926,0.939,0.951,0.962,0.973,0.982,0.988,0.992,0.997,1]}
};

function MetricCard({ label, value, subtext, color }) {
  return (
    <div style={{
      background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 12,
      padding: "20px", textAlign: "center", position: "relative", overflow: "hidden"
    }}>
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 3, background: color }} />
      <div style={{ fontSize: 13, color: COLORS.text, marginBottom: 8, letterSpacing: 0.5 }}>{label}</div>
      <div style={{ fontSize: 32, fontWeight: 700, color: COLORS.textBright, fontFamily: "'JetBrains Mono', monospace" }}>{value}</div>
      {subtext && <div style={{ fontSize: 11, color: color, marginTop: 6 }}>{subtext}</div>}
    </div>
  );
}

function ConfusionMatrix({ cm, title }) {
  const total = cm[0][0] + cm[0][1] + cm[1][0] + cm[1][1];
  const cells = [
    { r: 0, c: 0, label: "TN", val: cm[0][0], color: COLORS.green },
    { r: 0, c: 1, label: "FP", val: cm[0][1], color: COLORS.red },
    { r: 1, c: 0, label: "FN", val: cm[1][0], color: COLORS.red },
    { r: 1, c: 1, label: "TP", val: cm[1][1], color: COLORS.green },
  ];
  return (
    <div style={{ textAlign: "center" }}>
      <div style={{ fontSize: 13, color: COLORS.text, marginBottom: 10 }}>{title}</div>
      <div style={{ display: "grid", gridTemplateColumns: "60px 1fr 1fr", gridTemplateRows: "30px 1fr 1fr", gap: 3, maxWidth: 220, margin: "0 auto" }}>
        <div />
        <div style={{ fontSize: 10, color: COLORS.text, display: "flex", alignItems: "center", justifyContent: "center" }}>예측: 유지</div>
        <div style={{ fontSize: 10, color: COLORS.text, display: "flex", alignItems: "center", justifyContent: "center" }}>예측: 취소</div>
        <div style={{ fontSize: 10, color: COLORS.text, display: "flex", alignItems: "center", justifyContent: "center", writingMode: "vertical-rl" }}>실제: 유지</div>
        {cells.slice(0, 2).map((cell, i) => (
          <div key={i} style={{ background: cell.color + "22", border: `1px solid ${cell.color}44`, borderRadius: 6, padding: "8px 4px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
            <span style={{ fontSize: 9, color: cell.color }}>{cell.label}</span>
            <span style={{ fontSize: 14, fontWeight: 700, color: COLORS.textBright }}>{(cell.val / 1000).toFixed(1)}k</span>
          </div>
        ))}
        <div style={{ fontSize: 10, color: COLORS.text, display: "flex", alignItems: "center", justifyContent: "center", writingMode: "vertical-rl" }}>실제: 취소</div>
        {cells.slice(2).map((cell, i) => (
          <div key={i} style={{ background: cell.color + "22", border: `1px solid ${cell.color}44`, borderRadius: 6, padding: "8px 4px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
            <span style={{ fontSize: 9, color: cell.color }}>{cell.label}</span>
            <span style={{ fontSize: 14, fontWeight: 700, color: COLORS.textBright }}>{(cell.val / 1000).toFixed(1)}k</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState("overview");
  const [selectedModel, setSelectedModel] = useState("GB_tuned");

  const tabs = [
    { id: "overview", label: "📊 취소율 현황" },
    { id: "hypothesis", label: "🔍 가설 검증" },
    { id: "model", label: "🤖 모델 성능" },
    { id: "business", label: "💰 비즈니스 임팩트" },
  ];

  const rocLineData = rocData.GB_tuned.fpr.map((fpr, i) => ({
    fpr: fpr,
    LR: rocData.LR.tpr[i] || null,
    GB_base: rocData.GB_base.tpr[i] || null,
    GB_tuned: rocData.GB_tuned.tpr[i] || null,
    random: fpr,
  }));

  return (
    <div style={{ background: COLORS.bg, minHeight: "100vh", color: COLORS.text, fontFamily: "'Segoe UI', -apple-system, sans-serif" }}>
      {/* Header */}
      <div style={{ padding: "24px 24px 0", borderBottom: `1px solid ${COLORS.border}` }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 12, marginBottom: 4 }}>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: COLORS.textBright, margin: 0 }}>🏨 호텔 예약 취소 분석 대시보드</h1>
          <span style={{ fontSize: 12, color: COLORS.text, background: COLORS.accent, padding: "2px 8px", borderRadius: 4 }}>119,390건</span>
        </div>
        <p style={{ fontSize: 13, color: COLORS.text, margin: "4px 0 16px" }}>리드타임 × 보증금 정책 × B2B 채널 구조 — 3대 트리거 기반 분석</p>
        <div style={{ display: "flex", gap: 0 }}>
          {tabs.map(t => (
            <button key={t.id} onClick={() => setActiveTab(t.id)}
              style={{
                padding: "10px 18px", fontSize: 13, fontWeight: activeTab === t.id ? 600 : 400,
                background: "transparent", border: "none", borderBottom: activeTab === t.id ? `2px solid ${COLORS.highlight}` : "2px solid transparent",
                color: activeTab === t.id ? COLORS.textBright : COLORS.text, cursor: "pointer", transition: "all 0.2s"
              }}>{t.label}</button>
          ))}
        </div>
      </div>

      <div style={{ padding: 24 }}>
        {/* Tab: Overview */}
        {activeTab === "overview" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16 }}>
              <MetricCard label="전체 취소율" value="37.0%" color={COLORS.highlight} />
              <MetricCard label="시티호텔 취소율" value="41.7%" subtext="전체 대비 +4.7%p" color={COLORS.red} />
              <MetricCard label="리조트호텔 취소율" value="27.8%" subtext="전체 대비 -9.2%p" color={COLORS.green} />
              <MetricCard label="전처리 후 데이터" value="118,897" subtext="99.6% 유지" color={COLORS.blue} />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <div style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 12, padding: 20 }}>
                <h3 style={{ fontSize: 14, color: COLORS.textBright, marginBottom: 16 }}>리드타임 구간별 취소율</h3>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={leadTimeData} barGap={4}>
                    <CartesianGrid strokeDasharray="3 3" stroke={COLORS.border} />
                    <XAxis dataKey="group" tick={{ fontSize: 11, fill: COLORS.text }} />
                    <YAxis tick={{ fontSize: 11, fill: COLORS.text }} domain={[0, 80]} />
                    <Tooltip contentStyle={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 8, fontSize: 12 }}
                      formatter={(v) => `${v}%`} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="city" name="시티호텔" fill={COLORS.highlight} radius={[4, 4, 0, 0]} />
                    <Bar dataKey="resort" name="리조트호텔" fill={COLORS.teal} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 12, padding: 20 }}>
                <h3 style={{ fontSize: 14, color: COLORS.textBright, marginBottom: 16 }}>특별 요청 수 vs 취소율</h3>
                <ResponsiveContainer width="100%" height={220}>
                  <AreaChart data={specialReqData}>
                    <CartesianGrid strokeDasharray="3 3" stroke={COLORS.border} />
                    <XAxis dataKey="requests" tick={{ fontSize: 11, fill: COLORS.text }} />
                    <YAxis tick={{ fontSize: 11, fill: COLORS.text }} domain={[0, 55]} />
                    <Tooltip contentStyle={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 8, fontSize: 12 }}
                      formatter={(v, name) => name === "rate" ? `${v}%` : v.toLocaleString()} />
                    <Area type="monotone" dataKey="rate" name="취소율(%)" stroke={COLORS.highlight} fill={COLORS.highlight + "33"} strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {/* Tab: Hypothesis */}
        {activeTab === "hypothesis" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16 }}>
              {[
                { h: "가설 1: 리드타임", result: "채택 ✅", stat: "χ² = 8,765.07", p: "p < 0.001", detail: "장기 예약(181일+) 시티호텔 취소율 64.0%" },
                { h: "가설 2: 환불불가 보증금", result: "기각 ❌", stat: "χ² = 27,550.64", p: "p < 0.001", detail: "Non Refund 취소율 99.8% → B2B 패턴" },
                { h: "가설 3: B2B 채널", result: "채택 ✅", stat: "F = 1,505.12", p: "p < 0.001", detail: "Groups 비중 16.7%, 취소기여도 27.4%" },
              ].map((item, i) => (
                <div key={i} style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 12, padding: 20 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: COLORS.textBright, marginBottom: 8 }}>{item.h}</div>
                  <div style={{ fontSize: 18, fontWeight: 700, color: item.result.includes("채택") ? COLORS.green : COLORS.red, marginBottom: 12 }}>{item.result}</div>
                  <div style={{ fontSize: 12, color: COLORS.blue, marginBottom: 4, fontFamily: "monospace" }}>{item.stat}</div>
                  <div style={{ fontSize: 11, color: COLORS.gold, marginBottom: 8 }}>{item.p}</div>
                  <div style={{ fontSize: 11, color: COLORS.text, lineHeight: 1.5 }}>{item.detail}</div>
                </div>
              ))}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1.2fr 0.8fr", gap: 16 }}>
              <div style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 12, padding: 20 }}>
                <h3 style={{ fontSize: 14, color: COLORS.textBright, marginBottom: 16 }}>마켓 세그먼트별 취소율 (호텔 유형별)</h3>
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={cancelBySegment} layout="vertical" barGap={2}>
                    <CartesianGrid strokeDasharray="3 3" stroke={COLORS.border} />
                    <XAxis type="number" domain={[0, 80]} tick={{ fontSize: 10, fill: COLORS.text }} />
                    <YAxis dataKey="segment" type="category" width={90} tick={{ fontSize: 10, fill: COLORS.text }} />
                    <Tooltip contentStyle={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 8, fontSize: 12 }}
                      formatter={(v) => `${v}%`} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="city" name="시티호텔" fill={COLORS.highlight} radius={[0, 4, 4, 0]} barSize={12} />
                    <Bar dataKey="resort" name="리조트호텔" fill={COLORS.teal} radius={[0, 4, 4, 0]} barSize={12} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 12, padding: 20 }}>
                <h3 style={{ fontSize: 14, color: COLORS.textBright, marginBottom: 16 }}>보증금 유형별 취소율</h3>
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={depositData}>
                    <CartesianGrid strokeDasharray="3 3" stroke={COLORS.border} />
                    <XAxis dataKey="type" tick={{ fontSize: 10, fill: COLORS.text }} />
                    <YAxis domain={[0, 110]} tick={{ fontSize: 10, fill: COLORS.text }} />
                    <Tooltip contentStyle={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 8, fontSize: 12 }}
                      formatter={(v) => `${v}%`} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="city" name="시티호텔" fill={COLORS.highlight} radius={[4, 4, 0, 0]} />
                    <Bar dataKey="resort" name="리조트호텔" fill={COLORS.teal} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {/* Tab: Model */}
        {activeTab === "model" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div style={{ display: "flex", gap: 8, marginBottom: 4 }}>
              {Object.entries(modelResults).map(([key, m]) => (
                <button key={key} onClick={() => setSelectedModel(key)}
                  style={{
                    padding: "8px 16px", fontSize: 12, borderRadius: 8, cursor: "pointer",
                    background: selectedModel === key ? COLORS.highlight : COLORS.card,
                    border: `1px solid ${selectedModel === key ? COLORS.highlight : COLORS.border}`,
                    color: COLORS.textBright, fontWeight: selectedModel === key ? 600 : 400
                  }}>{m.name}</button>
              ))}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 12 }}>
              {[
                { label: "Accuracy", value: modelResults[selectedModel].acc },
                { label: "Precision", value: modelResults[selectedModel].prec },
                { label: "Recall", value: modelResults[selectedModel].rec },
                { label: "F1-Score", value: modelResults[selectedModel].f1 },
                { label: "ROC-AUC", value: modelResults[selectedModel].auc },
              ].map((m, i) => (
                <MetricCard key={i} label={m.label} value={m.value.toFixed(4)}
                  color={i === 4 ? COLORS.gold : i === 2 ? COLORS.highlight : COLORS.blue}
                  subtext={selectedModel === "GB_tuned" && i === 4 ? "Best" : selectedModel === "GB_tuned" && i === 2 ? "↑ +3.2%p vs 기본" : null} />
              ))}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16 }}>
              <div style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 12, padding: 20 }}>
                <h3 style={{ fontSize: 14, color: COLORS.textBright, marginBottom: 16 }}>ROC Curve 비교</h3>
                <ResponsiveContainer width="100%" height={240}>
                  <LineChart data={rocLineData}>
                    <CartesianGrid strokeDasharray="3 3" stroke={COLORS.border} />
                    <XAxis dataKey="fpr" tick={{ fontSize: 9, fill: COLORS.text }} label={{ value: "FPR", position: "insideBottomRight", fontSize: 10, fill: COLORS.text }} />
                    <YAxis tick={{ fontSize: 9, fill: COLORS.text }} label={{ value: "TPR", angle: -90, position: "insideLeft", fontSize: 10, fill: COLORS.text }} />
                    <Tooltip contentStyle={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 8, fontSize: 11 }} />
                    <Line dataKey="random" stroke={COLORS.border} strokeDasharray="5 5" dot={false} name="Random" />
                    <Line dataKey="LR" stroke={COLORS.soft} strokeWidth={1.5} dot={false} name="LR (0.854)" />
                    <Line dataKey="GB_base" stroke={COLORS.blue} strokeWidth={1.5} dot={false} name="GB기본 (0.901)" />
                    <Line dataKey="GB_tuned" stroke={COLORS.highlight} strokeWidth={2.5} dot={false} name="GB튜닝 (0.907)" />
                    <Legend wrapperStyle={{ fontSize: 10 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <div style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 12, padding: 20 }}>
                <h3 style={{ fontSize: 14, color: COLORS.textBright, marginBottom: 16 }}>Feature Importance Top 10</h3>
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={[...featureImportance].reverse()} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke={COLORS.border} />
                    <XAxis type="number" tick={{ fontSize: 9, fill: COLORS.text }} />
                    <YAxis dataKey="label" type="category" width={85} tick={{ fontSize: 9, fill: COLORS.text }} />
                    <Tooltip contentStyle={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 8, fontSize: 11 }}
                      formatter={(v) => v.toFixed(4)} />
                    <Bar dataKey="value" fill={COLORS.blue} radius={[0, 4, 4, 0]}>
                      {featureImportance.map((_, i) => (
                        <Cell key={i} fill={i < 3 ? COLORS.highlight : i < 5 ? COLORS.gold : COLORS.blue} />
                      )).reverse()}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 12, padding: 20 }}>
                <h3 style={{ fontSize: 14, color: COLORS.textBright, marginBottom: 12 }}>Confusion Matrix</h3>
                <ConfusionMatrix cm={modelResults[selectedModel].cm} title={modelResults[selectedModel].name} />
                <div style={{ marginTop: 16, fontSize: 11, color: COLORS.text, textAlign: "center", lineHeight: 1.6 }}>
                  정확 예측: <span style={{ color: COLORS.green, fontWeight: 600 }}>{((modelResults[selectedModel].cm[0][0] + modelResults[selectedModel].cm[1][1]) / 23780 * 100).toFixed(1)}%</span>
                  <br />FN(놓친 취소): <span style={{ color: COLORS.red, fontWeight: 600 }}>{modelResults[selectedModel].cm[1][0].toLocaleString()}건</span>
                </div>
              </div>
            </div>

            <div style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 12, padding: 20 }}>
              <h3 style={{ fontSize: 14, color: COLORS.textBright, marginBottom: 12 }}>모델 성능 비교 요약</h3>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                <thead>
                  <tr style={{ borderBottom: `1px solid ${COLORS.border}` }}>
                    {["모델", "Accuracy", "Precision", "Recall", "F1-Score", "ROC-AUC"].map(h => (
                      <th key={h} style={{ padding: "8px 12px", textAlign: "left", color: COLORS.text, fontWeight: 500 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(modelResults).map(([key, m]) => (
                    <tr key={key} style={{ borderBottom: `1px solid ${COLORS.border}22`, background: key === selectedModel ? COLORS.highlight + "15" : "transparent" }}>
                      <td style={{ padding: "10px 12px", color: COLORS.textBright, fontWeight: 500 }}>{m.name}</td>
                      {["acc", "prec", "rec", "f1", "auc"].map(metric => (
                        <td key={metric} style={{ padding: "10px 12px", fontFamily: "monospace", color: key === "GB_tuned" && (metric === "auc" || metric === "rec") ? COLORS.gold : COLORS.text }}>
                          {m[metric].toFixed(4)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              <div style={{ marginTop: 12, padding: "10px 14px", background: COLORS.accent + "33", borderRadius: 8, fontSize: 11, color: COLORS.text }}>
                💡 <strong style={{ color: COLORS.gold }}>튜닝 효과</strong>: ROC-AUC 0.9005 → 0.9074 (+0.69%p), Recall 0.6599 → 0.6921 (+3.22%p). 
                비즈니스 관점에서 Recall 향상은 약 <strong style={{ color: COLORS.green }}>284건</strong>의 추가 취소 예측 성공을 의미.
              </div>
            </div>
          </div>
        )}

        {/* Tab: Business */}
        {activeTab === "business" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16 }}>
              <MetricCard label="시티호텔 연간 예약" value="79,302" color={COLORS.blue} />
              <MetricCard label="5%p 감소 시 추가 유지" value="3,965건" color={COLORS.green} />
              <MetricCard label="평균 ADR × 숙박일" value="€306.5" subtext="105.7유로 × 2.9박" color={COLORS.gold} />
              <MetricCard label="연간 추가 매출" value="≈18.4억원" subtext="약 1,225,852유로" color={COLORS.highlight} />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <div style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 12, padding: 20 }}>
                <h3 style={{ fontSize: 14, color: COLORS.textBright, marginBottom: 16 }}>취소 기여도 분석 (Impact)</h3>
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={cancelBySegment}>
                    <CartesianGrid strokeDasharray="3 3" stroke={COLORS.border} />
                    <XAxis dataKey="segment" tick={{ fontSize: 10, fill: COLORS.text }} />
                    <YAxis tick={{ fontSize: 10, fill: COLORS.text }} />
                    <Tooltip contentStyle={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 8, fontSize: 12 }}
                      formatter={(v) => `${v}%`} />
                    <Bar dataKey="contribution" name="취소 기여도(%)" fill={COLORS.gold} radius={[4, 4, 0, 0]}>
                      {cancelBySegment.map((_, i) => (
                        <Cell key={i} fill={i === 0 ? COLORS.highlight : i === 2 ? COLORS.gold : COLORS.blue} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 12, padding: 20 }}>
                <h3 style={{ fontSize: 14, color: COLORS.textBright, marginBottom: 16 }}>호텔 유형별 맞춤 전략</h3>
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {[
                    { area: "리드타임", city: "90일+ → 단계적 확인 연락", resort: "180일+ → 조기예약 할인" },
                    { area: "보증금", city: "B2B 단계적 보증금 (30%→70%)", resort: "현행 유지" },
                    { area: "채널", city: "Groups 최소보장 객실 계약", resort: "Online TA 수수료 재협상" },
                    { area: "직접예약", city: "자사 홈페이지 할인 5-10%", resort: "재방문 Direct 전용 혜택" },
                  ].map((s, i) => (
                    <div key={i} style={{ display: "grid", gridTemplateColumns: "80px 1fr 1fr", gap: 8, fontSize: 11 }}>
                      <div style={{ color: COLORS.gold, fontWeight: 600, display: "flex", alignItems: "center" }}>{s.area}</div>
                      <div style={{ background: COLORS.highlight + "15", padding: "6px 10px", borderRadius: 6, color: COLORS.text, borderLeft: `2px solid ${COLORS.highlight}` }}>{s.city}</div>
                      <div style={{ background: COLORS.teal + "15", padding: "6px 10px", borderRadius: 6, color: COLORS.text, borderLeft: `2px solid ${COLORS.teal}` }}>{s.resort}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div style={{ background: `linear-gradient(135deg, ${COLORS.accent}44, ${COLORS.highlight}22)`, border: `1px solid ${COLORS.highlight}44`, borderRadius: 12, padding: 24 }}>
              <h3 style={{ fontSize: 16, color: COLORS.textBright, marginBottom: 12 }}>🎯 취소 예측 모델 활용 워크플로우</h3>
              <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
                {[
                  { step: "1", text: "매일 아침 체크인 7일 내 예약 취소 확률 산출" },
                  { step: "2", text: "확률 0.7 이상 → '고위험' 플래그" },
                  { step: "3", text: "Top 20 리스트 자동 생성" },
                  { step: "4", text: "확인 전화/이메일 → 예약 확정 유도" },
                  { step: "5", text: "장기+고위험 → 오버부킹 포함" },
                ].map((s, i) => (
                  <div key={i} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <div style={{ width: 28, height: 28, borderRadius: "50%", background: COLORS.highlight, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, color: "white", flexShrink: 0 }}>{s.step}</div>
                    <span style={{ fontSize: 12, color: COLORS.textBright }}>{s.text}</span>
                    {i < 4 && <span style={{ color: COLORS.highlight, fontSize: 16 }}>→</span>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
