// apps/web/src/components/JourneyRoadmap.tsx
import React from 'react';
import type { JourneyChapter, JourneyNode } from '@habit/core/journey';

interface JourneyRoadmapProps {
  chapter: JourneyChapter;
  currentNodeId: string;
  unlockedNodeIds: string[];
  masteredNodeIds: string[];
  currentStreaksByNode: Record<string, number>;
  onSelectNode: (node: JourneyNode) => void;
}

export const JourneyRoadmap: React.FC<JourneyRoadmapProps> = ({
  chapter,
  currentNodeId,
  unlockedNodeIds,
  masteredNodeIds,
  currentStreaksByNode,
  onSelectNode,
}) => {
  return (
    <div style={{ width: '100%', maxWidth: '480px', margin: '0 auto', padding: '20px 12px' }}>
      {/* Chapter Banner */}
      <div
        style={{
          textAlign: 'center',
          marginBottom: '32px',
          padding: '16px 20px',
          background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.12), rgba(249, 115, 22, 0.06))',
          borderRadius: '20px',
          border: '1px solid rgba(245, 158, 11, 0.25)',
        }}
      >
        <span
          style={{
            fontSize: '0.75rem',
            fontWeight: 800,
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            color: '#d97706',
          }}
        >
          {chapter.title}
        </span>
        <h2
          style={{
            fontSize: '1.2rem',
            fontWeight: 900,
            color: 'var(--text, #1e293b)',
            marginTop: '4px',
            marginBottom: '4px',
          }}
        >
          {chapter.description}
        </h2>
        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted, #64748b)' }}>
          รางวัลเมื่อพิชิตบทนี้: ตรา {chapter.completionRewardBadgeId} • โบนัส +{chapter.pranaBonusOnCompletion} Prana
        </div>
      </div>

      {/* Stepped Winding Path */}
      <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '38px' }}>
        {chapter.nodes.map((node, index) => {
          const isMastered = masteredNodeIds.includes(node.id);
          const isUnlocked = unlockedNodeIds.includes(node.id);
          const isCurrent = node.id === currentNodeId;
          const streak = currentStreaksByNode[node.id] || 0;

          // Alternating offset for organic winding road feel
          const offsetPx = index % 2 === 0 ? -32 : 32;

          return (
            <div
              key={node.id}
              style={{
                position: 'relative',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                transform: `translateX(${offsetPx}px)`,
                transition: 'transform 0.3s ease',
              }}
            >
              {/* Connector line to next node */}
              {index < chapter.nodes.length - 1 && (
                <div
                  style={{
                    position: 'absolute',
                    top: '72px',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    width: '6px',
                    height: '42px',
                    borderRadius: '999px',
                    backgroundColor: isMastered ? '#f59e0b' : 'var(--border, rgba(0, 0, 0, 0.12))',
                    boxShadow: isMastered ? '0 0 10px rgba(245, 158, 11, 0.5)' : 'none',
                    zIndex: 0,
                  }}
                />
              )}

              {/* Node Button */}
              <button
                type="button"
                onClick={() => onSelectNode(node)}
                disabled={!isUnlocked}
                style={{
                  position: 'relative',
                  width: '76px',
                  height: '76px',
                  borderRadius: '50%',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  border: 'none',
                  cursor: isUnlocked ? 'pointer' : 'not-allowed',
                  zIndex: 1,
                  background: isMastered
                    ? 'linear-gradient(135deg, #f59e0b, #eab308)'
                    : isCurrent
                    ? 'linear-gradient(135deg, #ea580c, #f59e0b)'
                    : isUnlocked
                    ? 'var(--card-bg, #ffffff)'
                    : 'var(--border, rgba(0, 0, 0, 0.08))',
                  boxShadow: isMastered
                    ? '0 10px 20px -5px rgba(245, 158, 11, 0.4), inset 0 2px 4px rgba(255, 255, 255, 0.6)'
                    : isCurrent
                    ? '0 10px 25px -4px rgba(234, 88, 12, 0.5), 0 0 0 4px rgba(245, 158, 11, 0.3)'
                    : isUnlocked
                    ? '0 6px 16px -2px rgba(0, 0, 0, 0.1), 0 0 0 3px #f59e0b'
                    : 'none',
                  opacity: isUnlocked ? 1 : 0.5,
                  transition: 'all 0.25s cubic-bezier(0.34, 1.56, 0.64, 1)',
                }}
              >
                <span style={{ fontSize: '1.6rem', lineHeight: 1 }}>
                  {isMastered ? '⭐' : isUnlocked ? (index === 0 ? '💧' : index === 1 ? '☀️' : '🥗') : '🔒'}
                </span>
                <span
                  style={{
                    fontSize: '0.65rem',
                    fontWeight: 800,
                    marginTop: '2px',
                    color: isMastered || isCurrent ? '#ffffff' : '#b45309',
                  }}
                >
                  {isMastered ? 'สำเร็จ' : isUnlocked ? `${streak}/${node.minStreakToUnlockNext}ว` : 'ล็อก'}
                </span>
              </button>

              {/* Node Title & Subtitle Card */}
              <div
                style={{
                  marginTop: '8px',
                  textAlign: 'center',
                  maxWidth: '140px',
                }}
              >
                <div
                  style={{
                    fontSize: '0.8rem',
                    fontWeight: 800,
                    color: isUnlocked ? 'var(--text, #1e293b)' : 'var(--text-muted, #94a3b8)',
                    lineHeight: 1.25,
                  }}
                >
                  {node.title}
                </div>
                <div
                  style={{
                    fontSize: '0.68rem',
                    color: 'var(--text-muted, #64748b)',
                    marginTop: '2px',
                    lineHeight: 1.2,
                  }}
                >
                  {node.subtitle}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
