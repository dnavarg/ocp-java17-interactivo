import { useState, useMemo, useEffect } from 'react';
import { highlightJavaLines } from '../utils/javaHighlight';
import RichText from './RichText';

const NODE_W = 210;
const NODE_H = 82;
const GAP_X = 56;
const PAD_X = 16;
const PAD_Y = 26;

const KIND_STYLES = {
  start: { fill: 'var(--brand-soft)', stroke: 'var(--brand)', titleColor: 'var(--brand)' },
  check: { fill: 'var(--warn-bg)', stroke: 'var(--warn)', titleColor: 'var(--warn)' },
  action: { fill: 'var(--surface-subtle)', stroke: 'var(--border)', titleColor: 'var(--text)' },
  ok: { fill: 'var(--ok-bg)', stroke: 'var(--ok)', titleColor: 'var(--ok)' },
  error: { fill: 'var(--err-bg)', stroke: 'var(--err)', titleColor: 'var(--err)' },
};

export default function CompilerFlowDiagram({ diagram }) {
  const [scenarioIdx, setScenarioIdx] = useState(0);

  useEffect(() => {
    setScenarioIdx(0);
  }, [diagram]);

  const scenario = diagram.scenarios[scenarioIdx] ?? diagram.scenarios[0];
  const highlighted = useMemo(() => highlightJavaLines(scenario.code), [scenario.code]);

  const count = scenario.nodes.length;
  const svgW = PAD_X * 2 + count * NODE_W + Math.max(0, count - 1) * GAP_X;
  const svgH = PAD_Y * 2 + NODE_H;

  return (
    <div className="diagram-card">
      <div className="diagram-head">
        <div>
          <h3 className="diagram-title">🧭 {diagram.title}</h3>
          <p className="diagram-subtitle">{diagram.subtitle}</p>
        </div>
        <span
          className={`javac-pill ${scenario.verdict === 'ERROR' ? 'javac-err' : 'javac-ok'}`}
        >
          {scenario.verdictLabel}
        </span>
      </div>

      <div className="scenario-pills" role="group" aria-label="Escenarios del compilador">
        {diagram.scenarios.map((sc, idx) => (
          <button
            key={sc.id}
            type="button"
            className={`filter-pill ${idx === scenarioIdx ? 'is-active' : ''}`}
            aria-pressed={idx === scenarioIdx}
            onClick={() => setScenarioIdx(idx)}
          >
            {sc.label}
          </button>
        ))}
      </div>

      <div className="code-frame diagram-code" role="region" aria-label="Código del escenario">
        {highlighted.map((tokens, idx) => (
          <div key={idx} className="code-line">
            <span className="line-num">{idx + 1}</span>
            <code className="line-text">{tokens}</code>
          </div>
        ))}
      </div>

      <div className="flow-svg-wrap">
        <svg
          className="flow-svg"
          viewBox={`0 0 ${svgW} ${svgH}`}
          role="img"
          aria-label={`Diagrama de flujo del compilador para ${scenario.label}`}
        >
          <defs>
            <marker
              id="flow-arrow"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--text-muted)" />
            </marker>
          </defs>

          {scenario.nodes.map((node, idx) => {
            const x = PAD_X + idx * (NODE_W + GAP_X);
            const y = PAD_Y;
            const style = KIND_STYLES[node.kind] ?? KIND_STYLES.action;
            const midY = y + NODE_H / 2;

            return (
              <g key={node.id}>
                {idx > 0 && (
                  <g>
                    <line
                      x1={x - GAP_X + 4}
                      y1={midY}
                      x2={x - 6}
                      y2={midY}
                      stroke="var(--text-muted)"
                      strokeWidth="2"
                      markerEnd="url(#flow-arrow)"
                    />
                    {node.edgeLabel && (
                      <text
                        x={x - GAP_X / 2}
                        y={midY - 8}
                        textAnchor="middle"
                        className="flow-edge-label"
                      >
                        {node.edgeLabel}
                      </text>
                    )}
                  </g>
                )}

                <rect
                  x={x}
                  y={y}
                  width={NODE_W}
                  height={NODE_H}
                  rx="10"
                  fill={style.fill}
                  stroke={style.stroke}
                  strokeWidth="1.8"
                />
                <text
                  x={x + NODE_W / 2}
                  y={y + 32}
                  textAnchor="middle"
                  fill={style.titleColor}
                  className="flow-node-title"
                >
                  {node.title}
                </text>
                <text
                  x={x + NODE_W / 2}
                  y={y + 56}
                  textAnchor="middle"
                  fill="var(--text)"
                  className="flow-node-sub"
                >
                  {node.sub}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="diagram-note" aria-live="polite">
        <strong>Qué hace javac:</strong> <RichText text={scenario.note} inline />
      </div>
    </div>
  );
}
