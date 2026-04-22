import { useState, useEffect, useRef } from "react";

const AGENTS = {
  fact: { name: "Fact Analyzer", icon: "🔬", color: "#00d4ff", role: "Extracting candidate data" },
  hr: { name: "HR Expert", icon: "🧠", color: "#a78bfa", role: "Evaluating fit" },
  ethics: { name: "Ethics Auditor", icon: "⚖️", color: "#34d399", role: "Checking for bias" },
  devil: { name: "Devil's Advocate", icon: "😈", color: "#f97316", role: "Challenging assumptions" },
};

const SAMPLE_RESUME = `John Smith | john@email.com
Education: B.Tech Computer Science, IIT Delhi (2019)
Experience: 4 years at TechCorp as Software Engineer
Skills: Python, React, Node.js, AWS, Docker
Projects: Built a real-time analytics dashboard used by 10K+ users
Achievements: Led team of 5, reduced system latency by 40%`;

const SAMPLE_JD = `Senior Software Engineer - AI Products
Company: NovaTech Solutions
Requirements:
- 3+ years of software engineering experience
- Strong Python and JavaScript skills
- Experience with cloud platforms (AWS/GCP)
- Team leadership experience preferred
- Bachelor's degree in CS or related field`;

const TYPING_SPEED = 18;

function TypingText({ text, onDone, active }) {
  const [displayed, setDisplayed] = useState("");
  const idx = useRef(0);

  useEffect(() => {
    if (!active) return;
    idx.current = 0;
    setDisplayed("");
    const interval = setInterval(() => {
      if (idx.current < text.length) {
        setDisplayed(text.slice(0, idx.current + 1));
        idx.current++;
      } else {
        clearInterval(interval);
        onDone && onDone();
      }
    }, TYPING_SPEED);
    return () => clearInterval(interval);
  }, [text, active]);

  return <span>{displayed}<span style={{ opacity: active && displayed.length < text.length ? 1 : 0, animation: "blink 1s infinite" }}>▌</span></span>;
}

function AgentBubble({ msg, active, onDone }) {
  const agent = AGENTS[msg.agent];
  return (
    <div style={{
      display: "flex", gap: 12, marginBottom: 20,
      opacity: active ? 1 : 0.85,
      animation: "slideIn 0.4s ease forwards",
    }}>
      <div style={{
        width: 44, height: 44, borderRadius: "50%", flexShrink: 0,
        background: `${agent.color}22`, border: `2px solid ${agent.color}`,
        display: "flex", alignItems: "center", justifyContent: "center",
        fontSize: 20, boxShadow: active ? `0 0 16px ${agent.color}66` : "none",
        transition: "box-shadow 0.3s"
      }}>{agent.icon}</div>
      <div style={{ flex: 1 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
          <span style={{ color: agent.color, fontFamily: "'Courier Prime', monospace", fontWeight: 700, fontSize: 13 }}>{agent.name}</span>
          <span style={{ color: "#555", fontSize: 11, fontFamily: "monospace" }}>· {msg.decision} · {Math.round(msg.confidence * 100)}% confidence</span>
        </div>
        <div style={{
          background: "#0d1117", border: `1px solid ${agent.color}33`,
          borderRadius: "4px 16px 16px 16px", padding: "10px 14px",
          color: "#c9d1d9", fontFamily: "'Courier Prime', monospace", fontSize: 13.5, lineHeight: 1.6
        }}>
          {active
            ? <TypingText text={msg.reason} active={active} onDone={onDone} />
            : msg.reason}
        </div>
        <div style={{ marginTop: 6 }}>
          <div style={{ height: 3, background: "#1a1f2e", borderRadius: 2, width: "100%", overflow: "hidden" }}>
            <div style={{
              height: "100%", width: `${msg.confidence * 100}%`,
              background: `linear-gradient(90deg, ${agent.color}88, ${agent.color})`,
              borderRadius: 2, transition: "width 1s ease"
            }} />
          </div>
        </div>
      </div>
    </div>
  );
}

function BiasFlag({ flag }) {
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 8,
      padding: "6px 12px", background: "#ff6b6b11",
      border: "1px solid #ff6b6b44", borderRadius: 6, marginBottom: 6
    }}>
      <span style={{ color: "#ff6b6b", fontSize: 16 }}>⚠</span>
      <span style={{ color: "#ff9999", fontSize: 12, fontFamily: "monospace" }}>{flag}</span>
    </div>
  );
}

export default function App() {
  const [screen, setScreen] = useState("input"); // input | loading | debate | verdict
  const [resume, setResume] = useState(SAMPLE_RESUME);
  const [jd, setJd] = useState(SAMPLE_JD);
  const [messages, setMessages] = useState([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [verdict, setVerdict] = useState(null);
  const [fairness, setFairness] = useState(null);
  const [loadStep, setLoadStep] = useState(0);
  const debateRef = useRef(null);

  const callAPI = async () => {
    setScreen("loading");
    setLoadStep(0);

    const systemPrompt = `You are a multi-agent hiring debate coordinator. Given a resume and job description, simulate 4 agents debating about whether to hire the candidate.

Return ONLY valid JSON like this:
{
  "debate": [
    {"agent":"fact","decision":"Hire","confidence":0.82,"reason":"Candidate has 4 years of Python/React experience matching core requirements. Led team of 5."},
    {"agent":"hr","decision":"Hire","confidence":0.78,"reason":"Strong technical alignment. IIT Delhi background is relevant. Leadership experience is a plus for senior role."},
    {"agent":"ethics","decision":"Hire","confidence":0.71,"reason":"Reasoning appears neutral. Minor concern: emphasis on IIT tier may introduce college prestige bias."},
    {"agent":"devil","decision":"Reject","confidence":0.35,"reason":"4 years may be borderline for 'senior' if internal standards are high. Cloud experience needs more validation."}
  ],
  "verdict": {
    "decision": "Hire",
    "confidence": 0.72,
    "reasons": ["Strong Python/JS skills match JD", "Leadership experience aligns with senior role", "Cloud platform experience verified"],
    "why_not": "Insufficient senior-level cloud architecture experience at scale"
  },
  "fairness": {
    "score": 74,
    "flags": ["College prestige bias detected (IIT mentioned favorably)", "Gender-neutral language used throughout"]
  }
}`;

    try {
      const steps = ["Initializing agents...", "Extracting candidate facts...", "Running HR evaluation...", "Ethics audit in progress...", "Devil's advocate challenging...", "Computing final verdict..."];
      for (let i = 0; i < steps.length; i++) {
        await new Promise(r => setTimeout(r, 700));
        setLoadStep(i);
      }

      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: systemPrompt,
          messages: [{ role: "user", content: `RESUME:\n${resume}\n\nJOB DESCRIPTION:\n${jd}\n\nAnalyze and return JSON only.` }]
        })
      });

      const data = await response.json();
      const raw = data.content.map(b => b.text || "").join("");
      const clean = raw.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(clean);

      setMessages(parsed.debate);
      setVerdict(parsed.verdict);
      setFairness(parsed.fairness);
      setActiveIdx(0);
      setScreen("debate");
    } catch (e) {
      console.error(e);
      setScreen("input");
      alert("API error. Check console.");
    }
  };

  const handleDebateDone = (idx) => {
    if (idx < messages.length - 1) {
      setTimeout(() => setActiveIdx(idx + 1), 300);
    } else {
      setTimeout(() => setScreen("verdict"), 800);
    }
  };

  useEffect(() => {
    if (screen === "debate" && debateRef.current) {
      debateRef.current.scrollTop = debateRef.current.scrollHeight;
    }
  }, [activeIdx, screen]);

  const loadSteps = ["Initializing agents...", "Extracting candidate facts...", "Running HR evaluation...", "Ethics audit in progress...", "Devil's advocate challenging...", "Computing final verdict..."];

  return (
    <div style={{
      minHeight: "100vh", background: "#080c14",
      fontFamily: "'Courier Prime', 'Courier New', monospace",
      color: "#c9d1d9", padding: 0, margin: 0,
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Courier+Prime:wght@400;700&family=Space+Mono:wght@400;700&display=swap');
        * { box-sizing: border-box; }
        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0} }
        @keyframes slideIn { from{opacity:0;transform:translateY(10px)} to{opacity:1;transform:translateY(0)} }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }
        @keyframes spin { to{transform:rotate(360deg)} }
        @keyframes fadeIn { from{opacity:0} to{opacity:1} }
        @keyframes glow { 0%,100%{box-shadow:0 0 10px #00d4ff33} 50%{box-shadow:0 0 30px #00d4ff66} }
        textarea { resize: vertical; }
        textarea:focus { outline: none; }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: #0d1117; }
        ::-webkit-scrollbar-thumb { background: #30363d; border-radius: 3px; }
      `}</style>

      {/* Header */}
      <div style={{
        borderBottom: "1px solid #1a2030", padding: "16px 32px",
        display: "flex", alignItems: "center", gap: 12,
        background: "#0a0e1a"
      }}>
        <div style={{
          width: 36, height: 36, borderRadius: 8,
          background: "linear-gradient(135deg, #00d4ff22, #a78bfa22)",
          border: "1px solid #00d4ff55",
          display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18
        }}>⚡</div>
        <div>
          <div style={{ fontFamily: "'Space Mono', monospace", fontWeight: 700, fontSize: 15, color: "#e6edf3", letterSpacing: 2 }}>
            OPEN<span style={{ color: "#00d4ff" }}>NEURO</span>VERDICT
          </div>
          <div style={{ fontSize: 10, color: "#484f58", letterSpacing: 3 }}>MULTI-AGENT HIRING SYSTEM v1.0</div>
        </div>
        {screen !== "input" && (
          <button onClick={() => { setScreen("input"); setMessages([]); setVerdict(null); }}
            style={{
              marginLeft: "auto", background: "none", border: "1px solid #30363d",
              color: "#8b949e", padding: "6px 14px", borderRadius: 6, cursor: "pointer",
              fontFamily: "monospace", fontSize: 12
            }}>← New Analysis</button>
        )}
      </div>

      {/* INPUT SCREEN */}
      {screen === "input" && (
        <div style={{ maxWidth: "100%", margin: "48px auto", padding: "0 48px", animation: "fadeIn 0.5s ease" }}>
          <div style={{ textAlign: "center", marginBottom: 40 }}>
            <div style={{ fontSize: 11, letterSpacing: 4, color: "#00d4ff", marginBottom: 12 }}>TRANSPARENT · UNBIASED · EXPLAINABLE</div>
            <h1 style={{
              fontFamily: "'Space Mono', monospace", fontSize: 32, fontWeight: 700,
              color: "#e6edf3", margin: 0, lineHeight: 1.2
            }}>
              AI Hiring That <span style={{
                background: "linear-gradient(90deg, #00d4ff, #a78bfa)",
                WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent"
              }}>Debates Itself</span>
            </h1>
            <p style={{ color: "#8b949e", fontSize: 14, marginTop: 12 }}>
              4 specialized agents analyze, argue, and vote — every decision explained.
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 24 }}>
            {[
              { label: "CANDIDATE RESUME", value: resume, setter: setResume, placeholder: "Paste resume here..." },
              { label: "JOB DESCRIPTION", value: jd, setter: setJd, placeholder: "Paste job description here..." }
            ].map(({ label, value, setter, placeholder }) => (
              <div key={label}>
                <div style={{ fontSize: 10, color: "#484f58", letterSpacing: 3, marginBottom: 8 }}>{label}</div>
                <textarea
                  value={value} onChange={e => setter(e.target.value)}
                  placeholder={placeholder}
                  rows={12}
                  style={{
                    width: "100%", background: "#0d1117",
                    border: "1px solid #1e2d3d", borderRadius: 8,
                    color: "#c9d1d9", padding: 14, fontSize: 12.5,
                    fontFamily: "'Courier Prime', monospace", lineHeight: 1.6,
                    transition: "border-color 0.2s"
                  }}
                  onFocus={e => e.target.style.borderColor = "#00d4ff55"}
                  onBlur={e => e.target.style.borderColor = "#1e2d3d"}
                />
              </div>
            ))}
          </div>

          {/* Agent preview */}
          <div style={{ display: "flex", gap: 10, justifyContent: "center", marginBottom: 28 }}>
            {Object.values(AGENTS).map(a => (
              <div key={a.name} style={{
                padding: "8px 14px", background: `${a.color}0d`,
                border: `1px solid ${a.color}33`, borderRadius: 20,
                fontSize: 12, color: a.color, display: "flex", alignItems: "center", gap: 6
              }}>
                <span>{a.icon}</span> <span>{a.name}</span>
              </div>
            ))}
          </div>

          <div style={{ textAlign: "center" }}>
            <button onClick={callAPI}
              disabled={!resume.trim() || !jd.trim()}
              style={{
                background: "linear-gradient(135deg, #00d4ff22, #a78bfa22)",
                border: "1px solid #00d4ff66", color: "#00d4ff",
                padding: "14px 48px", borderRadius: 8, cursor: "pointer",
                fontFamily: "'Space Mono', monospace", fontSize: 14, fontWeight: 700,
                letterSpacing: 2, transition: "all 0.2s",
                animation: "glow 2s infinite"
              }}
              onMouseEnter={e => { e.target.style.background = "#00d4ff22"; e.target.style.transform = "translateY(-1px)"; }}
              onMouseLeave={e => { e.target.style.background = "linear-gradient(135deg, #00d4ff22, #a78bfa22)"; e.target.style.transform = "none"; }}
            >
              ▶ INITIATE DEBATE
            </button>
          </div>
        </div>
      )}

      {/* LOADING SCREEN */}
      {screen === "loading" && (
        <div style={{
          maxWidth: 480, margin: "120px auto", textAlign: "center", padding: 24,
          animation: "fadeIn 0.3s ease"
        }}>
          <div style={{
            width: 64, height: 64, borderRadius: "50%",
            border: "3px solid #1a2030", borderTopColor: "#00d4ff",
            margin: "0 auto 32px", animation: "spin 1s linear infinite"
          }} />
          <div style={{ fontFamily: "'Space Mono', monospace", fontSize: 13, color: "#00d4ff", marginBottom: 24, letterSpacing: 2 }}>
            AGENTS DELIBERATING
          </div>
          <div style={{ background: "#0d1117", border: "1px solid #1a2030", borderRadius: 8, padding: 20, textAlign: "left" }}>
            {loadSteps.map((step, i) => (
              <div key={i} style={{
                display: "flex", alignItems: "center", gap: 10, marginBottom: 10,
                color: i < loadStep ? "#34d399" : i === loadStep ? "#c9d1d9" : "#2d333b",
                fontSize: 12, fontFamily: "monospace",
                animation: i === loadStep ? "pulse 1s infinite" : "none"
              }}>
                <span>{i < loadStep ? "✓" : i === loadStep ? "▶" : "·"}</span>
                <span>{step}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* DEBATE SCREEN */}
      {screen === "debate" && (
        <div style={{ maxWidth: "100%", margin: "32px auto", padding: "0 48px" }}>
          <div style={{ fontSize: 10, color: "#484f58", letterSpacing: 4, marginBottom: 16, textAlign: "center" }}>
            LIVE AGENT DEBATE — {messages.length} ROUNDS
          </div>
          <div ref={debateRef} style={{ maxHeight: "65vh", overflowY: "auto", padding: "4px 0" }}>
            {messages.slice(0, activeIdx + 1).map((msg, i) => (
              <AgentBubble
                key={i} msg={msg}
                active={i === activeIdx}
                onDone={() => handleDebateDone(i)}
              />
            ))}
          </div>
          {activeIdx < messages.length - 1 && (
            <div style={{ textAlign: "center", marginTop: 16, color: "#484f58", fontSize: 12, animation: "pulse 1.5s infinite" }}>
              {AGENTS[messages[activeIdx + 1]?.agent]?.icon} {AGENTS[messages[activeIdx + 1]?.agent]?.name} is thinking...
            </div>
          )}
        </div>
      )}

      {/* VERDICT SCREEN */}
      {screen === "verdict" && verdict && fairness && (
        <div style={{ maxWidth: "100%", margin: "32px auto", padding: "0 48px", animation: "fadeIn 0.5s ease" }}>
          <div style={{ fontSize: 10, color: "#484f58", letterSpacing: 4, marginBottom: 20, textAlign: "center" }}>
            FINAL VERDICT
          </div>

          {/* Verdict Card */}
          <div style={{
            background: verdict.decision === "Hire" ? "#00d4ff0a" : "#ff6b6b0a",
            border: `1px solid ${verdict.decision === "Hire" ? "#00d4ff44" : "#ff6b6b44"}`,
            borderRadius: 12, padding: 28, marginBottom: 20, textAlign: "center"
          }}>
            <div style={{
              fontSize: 42,
              filter: `drop-shadow(0 0 20px ${verdict.decision === "Hire" ? "#00d4ff" : "#ff6b6b"})`
            }}>
              {verdict.decision === "Hire" ? "✅" : "❌"}
            </div>
            <div style={{
              fontFamily: "'Space Mono', monospace", fontSize: 28, fontWeight: 700,
              color: verdict.decision === "Hire" ? "#00d4ff" : "#ff6b6b",
              letterSpacing: 4, margin: "8px 0"
            }}>{verdict.decision.toUpperCase()}</div>
            <div style={{ color: "#8b949e", fontSize: 13 }}>
              Weighted Confidence: <span style={{ color: "#e6edf3", fontWeight: 700 }}>{Math.round(verdict.confidence * 100)}%</span>
            </div>
            {/* Confidence bar */}
            <div style={{ margin: "16px auto 0", maxWidth: 300, height: 6, background: "#1a2030", borderRadius: 3, overflow: "hidden" }}>
              <div style={{
                height: "100%", width: `${verdict.confidence * 100}%`,
                background: verdict.decision === "Hire"
                  ? "linear-gradient(90deg, #00d4ff88, #00d4ff)"
                  : "linear-gradient(90deg, #ff6b6b88, #ff6b6b)",
                borderRadius: 3, transition: "width 1.5s ease"
              }} />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 20 }}>
            {/* Agent Votes */}
            <div style={{ background: "#0d1117", border: "1px solid #1a2030", borderRadius: 10, padding: 18 }}>
              <div style={{ fontSize: 10, color: "#484f58", letterSpacing: 3, marginBottom: 14 }}>AGENT VOTES</div>
              {messages.map((m, i) => {
                const agent = AGENTS[m.agent];
                return (
                  <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                    <span style={{ fontSize: 16 }}>{agent.icon}</span>
                    <span style={{ color: "#8b949e", fontSize: 12, flex: 1 }}>{agent.name}</span>
                    <span style={{
                      fontSize: 11, padding: "2px 8px", borderRadius: 4,
                      background: m.decision === "Hire" ? "#00d4ff1a" : "#ff6b6b1a",
                      color: m.decision === "Hire" ? "#00d4ff" : "#ff6b6b",
                      fontFamily: "monospace"
                    }}>{m.decision}</span>
                    <span style={{ color: "#484f58", fontSize: 11 }}>{Math.round(m.confidence * 100)}%</span>
                  </div>
                );
              })}
            </div>

            {/* Fairness Panel */}
            <div style={{ background: "#0d1117", border: "1px solid #1a2030", borderRadius: 10, padding: 18 }}>
              <div style={{ fontSize: 10, color: "#484f58", letterSpacing: 3, marginBottom: 14 }}>FAIRNESS SCORE</div>
              <div style={{ textAlign: "center", marginBottom: 14 }}>
                <div style={{
                  fontSize: 40, fontFamily: "'Space Mono', monospace", fontWeight: 700,
                  color: fairness.score >= 70 ? "#34d399" : fairness.score >= 50 ? "#fbbf24" : "#f87171"
                }}>{fairness.score}</div>
                <div style={{ fontSize: 11, color: "#484f58" }}>/ 100</div>
              </div>
              <div style={{ height: 6, background: "#1a2030", borderRadius: 3, overflow: "hidden", marginBottom: 14 }}>
                <div style={{
                  height: "100%", width: `${fairness.score}%`,
                  background: fairness.score >= 70
                    ? "linear-gradient(90deg, #34d39988, #34d399)"
                    : "linear-gradient(90deg, #fbbf2488, #fbbf24)",
                  borderRadius: 3, transition: "width 1.5s ease"
                }} />
              </div>
              {fairness.flags.map((f, i) => <BiasFlag key={i} flag={f} />)}
            </div>
          </div>

          {/* Key Reasons */}
          <div style={{ background: "#0d1117", border: "1px solid #1a2030", borderRadius: 10, padding: 18, marginBottom: 16 }}>
            <div style={{ fontSize: 10, color: "#484f58", letterSpacing: 3, marginBottom: 14 }}>KEY REASONS</div>
            {verdict.reasons.map((r, i) => (
              <div key={i} style={{ display: "flex", gap: 10, marginBottom: 8, fontSize: 13, color: "#c9d1d9" }}>
                <span style={{ color: "#34d399" }}>✓</span> {r}
              </div>
            ))}
          </div>

          {/* Why Not */}
          <div style={{
            background: "#ff6b6b08", border: "1px solid #ff6b6b22",
            borderRadius: 10, padding: 18, marginBottom: 24
          }}>
            <div style={{ fontSize: 10, color: "#ff6b6b", letterSpacing: 3, marginBottom: 8 }}>WHY NOT THE OPPOSITE?</div>
            <div style={{ fontSize: 13, color: "#8b949e" }}>{verdict.why_not}</div>
          </div>

          {/* Replay */}
          <div style={{ textAlign: "center" }}>
            <button onClick={() => { setActiveIdx(0); setScreen("debate"); }}
              style={{
                background: "none", border: "1px solid #30363d", color: "#8b949e",
                padding: "10px 28px", borderRadius: 6, cursor: "pointer",
                fontFamily: "monospace", fontSize: 12, marginRight: 12
              }}>⟳ REPLAY DEBATE</button>
            <button onClick={() => { setScreen("input"); setMessages([]); setVerdict(null); }}
              style={{
                background: "linear-gradient(135deg, #00d4ff22, #a78bfa22)",
                border: "1px solid #00d4ff44", color: "#00d4ff",
                padding: "10px 28px", borderRadius: 6, cursor: "pointer",
                fontFamily: "monospace", fontSize: 12
              }}>+ NEW CANDIDATE</button>
          </div>
        </div>
      )}
    </div>
  );
}
