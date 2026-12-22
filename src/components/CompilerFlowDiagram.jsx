import { useState, useMemo, useEffect } from 'react';
import { highlightJavaLines } from '../utils/javaHighlight';
import RichText from './RichText';

const NODE_H = 94;
const PAD_X = 16;
const PAD_Y = 28;

const KIND_STYLES = {
  start: { fill: 'var(--brand-soft)', stroke: 'var(--brand)', titleColor: 'var(--brand)' },
  check: { fill: 'var(--warn-bg)', stroke: 'var(--warn)', titleColor: 'var(--warn)' },
  action: { fill: 'var(--surface-subtle)', stroke: 'var(--border)', titleColor: 'var(--text)' },
  ok: { fill: 'var(--ok-bg)', stroke: 'var(--ok)', titleColor: 'var(--ok)' },
  error: { fill: 'var(--err-bg)', stroke: 'var(--err)', titleColor: 'var(--err)' },
};

/**
 * Splits a label into at most 2 balanced lines so SVG node text stays inside box bounds.
 */
function wrapSvgText(text, maxChars) {
  if (!text) return [''];
  const s = String(text).trim();
  if (s.length <= maxChars) return [s];

  const words = s.split(/\s+/);
  if (words.length === 1) {
    return [s.slice(0, maxChars), s.slice(maxChars, maxChars * 2)];
  }

  let bestSplit = 1;
  let bestScore = Infinity;
  for (let i = 1; i < words.length; i++) {
    const line1 = words.slice(0, i).join(' ');
    const line2 = words.slice(i).join(' ');
    const maxLen = Math.max(line1.length, line2.length);
    const diff = Math.abs(line1.length - line2.length);
    const score = maxLen * 10 + diff;
    if (score < bestScore) {
      bestScore = score;
      bestSplit = i;
    }
  }

  const l1 = words.slice(0, bestSplit).join(' ');
  const l2 = words.slice(bestSplit).join(' ');
  return [l1, l2];
}

export default function CompilerFlowDiagram({ diagram }) {
  const [scenarioIdx, setScenarioIdx] = useState(0);

  useEffect(() => {
    setScenarioIdx(0);
  }, [diagram]);

  const scenario = diagram.scenarios[scenarioIdx] ?? diagram.scenarios[0];
  const highlighted = useMemo(() => highlightJavaLines(scenario.code), [scenario.code]);

  const wrappedNodes = useMemo(
    () =>
      scenario.nodes.map((node) => ({
        ...node,
        titleLines: wrapSvgText(node.title, 24),
        subLines: wrapSvgText(node.sub, 25),
      })),
    [scenario.nodes],
  );

  const maxLineChars = wrappedNodes.reduce((max, n) => {
    const tMax = Math.max(...n.titleLines.map((l) => l.length));
    const sMax = Math.max(...n.subLines.map((l) => l.length));
    return Math.max(max, tMax, sMax);
  }, 20);

  const maxEdgeChars = scenario.nodes.reduce(
    (max, n, idx) => (idx > 0 && n.edgeLabel ? Math.max(max, n.edgeLabel.length) : max),
    0,
  );

  const nodeW = Math.min(270, Math.max(216, Math.round(maxLineChars * 7.6 + 26)));
  const gapX = Math.max(64, Math.round(maxEdgeChars * 7.4 + 22));
  const count = wrappedNodes.length;
  const svgW = PAD_X * 2 + count * nodeW + Math.max(0, count - 1) * gapX;
  const svgH = PAD_Y * 2 + NODE_H;

  return (
    <div className="diagram-card">
      <div className="diagram-head">
        <div>
          <h3 className="diagram-title">🧭 {diagram.title}</h3>
          <p className="diagram-subtitle">
            <RichText text={diagram.subtitle} inline />
          </p>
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

          {wrappedNodes.map((node, idx) => {
            const x = PAD_X + idx * (nodeW + gapX);
            const y = PAD_Y;
            const style = KIND_STYLES[node.kind] ?? KIND_STYLES.action;
            const midY = y + NODE_H / 2;
            const cx = x + nodeW / 2;
            const titleStartY = node.titleLines.length > 1 ? y + 24 : y + 32;
            const subStartY = node.subLines.length > 1 ? y + 60 : y + 64;

            return (
              <g key={node.id}>
                {idx > 0 && (
                  <g>
                    <line
                      x1={x - gapX + 4}
                      y1={midY}
                      x2={x - 6}
                      y2={midY}
                      stroke="var(--text-muted)"
                      strokeWidth="2"
                      markerEnd="url(#flow-arrow)"
                    />
                    {node.edgeLabel && (
                      <text
                        x={x - gapX / 2}
                        y={midY - 9}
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
                  width={nodeW}
                  height={NODE_H}
                  rx="10"
                  fill={style.fill}
                  stroke={style.stroke}
                  strokeWidth="1.8"
                />
                <text
                  x={cx}
                  y={titleStartY}
                  textAnchor="middle"
                  fill={style.titleColor}
                  className="flow-node-title"
                >
                  {node.titleLines.map((ln, lIdx) => (
                    <tspan key={lIdx} x={cx} dy={lIdx === 0 ? 0 : 15}>
                      {ln}
                    </tspan>
                  ))}
                </text>
                <text
                  x={cx}
                  y={subStartY}
                  textAnchor="middle"
                  fill="var(--text)"
                  className="flow-node-sub"
                >
                  {node.subLines.map((ln, lIdx) => (
                    <tspan key={lIdx} x={cx} dy={lIdx === 0 ? 0 : 14}>
                      {ln}
                    </tspan>
                  ))}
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
