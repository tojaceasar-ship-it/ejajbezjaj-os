'use client';

import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { useDAGStore } from '@/lib/dagStore';
import { TaskPlan, DAGNode } from '@/lib/api';

interface DAGCanvasProps {
  plan: TaskPlan;
  onNodeClick: (node: DAGNode) => void;
}

const getNodeColor = (status: DAGNode['status']) => {
  switch (status) {
    case 'pending':
      return { bg: 'bg-slate-600', border: 'border-slate-500', glow: 'shadow-slate-500/50' };
    case 'running':
      return { bg: 'bg-yellow-600', border: 'border-yellow-500', glow: 'shadow-yellow-500/50' };
    case 'completed':
      return { bg: 'bg-cyan-600', border: 'border-cyan-500', glow: 'shadow-cyan-500/50' };
    case 'failed':
      return { bg: 'bg-red-600', border: 'border-red-500', glow: 'shadow-red-500/50' };
    default:
      return { bg: 'bg-slate-600', border: 'border-slate-500', glow: 'shadow-slate-500/50' };
  }
};

export function DAGCanvas({ plan, onNodeClick }: DAGCanvasProps) {
  const svgRef = useRef<SVGSVGElement>(null);

  // Simple vertical layout for nodes
  const nodePositions = plan.nodes.map((node, index) => ({
    ...node,
    x: 200,
    y: 80 + index * 120
  }));

  // Create edges between nodes based on the plan.edges
  const edges = plan.edges.map(edge => {
    const fromNode = nodePositions.find(n => n.id === edge.from);
    const toNode = nodePositions.find(n => n.id === edge.to);

    if (!fromNode || !toNode) return null;

    return {
      x1: fromNode.x + 60, // Center of node (120/2)
      y1: fromNode.y + 60,
      x2: toNode.x + 60,
      y2: toNode.y + 60
    };
  }).filter(Boolean);

  return (
    <div className="relative w-full h-full bg-slate-900/50 rounded-lg overflow-hidden">
      {/* SVG for edges */}
      <svg
        ref={svgRef}
        className="absolute inset-0 w-full h-full pointer-events-none"
        style={{ zIndex: 1 }}
      >
        {edges.map((edge, index) => edge && (
          <motion.line
            key={index}
            x1={edge.x1}
            y1={edge.y1}
            x2={edge.x2}
            y2={edge.y2}
            stroke="#00eaff"
            strokeWidth="2"
            strokeOpacity="0.6"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.8, delay: index * 0.1 }}
          />
        ))}
      </svg>

      {/* Nodes */}
      {nodePositions.map((node, index) => {
        const colors = getNodeColor(node.status);

        return (
          <motion.div
            key={node.id}
            className="absolute cursor-pointer"
            style={{ left: node.x, top: node.y }}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.5, delay: index * 0.1 }}
            whileHover={{ scale: 1.05 }}
            onClick={() => onNodeClick(node)}
          >
            <div
              className={`
                glass w-32 h-32 rounded-xl border-2 flex flex-col items-center justify-center p-3
                ${colors.bg} ${colors.border} shadow-lg ${colors.glow}
                transition-all duration-300 hover:shadow-2xl
              `}
            >
              <div className="text-white text-sm font-semibold text-center leading-tight">
                {node.label}
              </div>
              <div className="text-xs text-slate-300 mt-1 capitalize">
                {node.status}
              </div>

              {/* Status indicator */}
              <div className="absolute -top-2 -right-2 w-4 h-4 rounded-full border-2 border-slate-900">
                {node.status === 'running' && (
                  <div className="w-full h-full bg-yellow-400 rounded-full animate-pulse"></div>
                )}
                {node.status === 'completed' && (
                  <div className="w-full h-full bg-green-400 rounded-full"></div>
                )}
                {node.status === 'failed' && (
                  <div className="w-full h-full bg-red-400 rounded-full"></div>
                )}
                {node.status === 'pending' && (
                  <div className="w-full h-full bg-slate-500 rounded-full"></div>
                )}
              </div>
            </div>
          </motion.div>
        );
      })}

      {/* Legend */}
      <div className="absolute top-4 left-4 glass p-3 rounded-lg">
        <div className="text-sm font-semibold text-slate-300 mb-2">Node Status</div>
        <div className="space-y-1 text-xs">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-slate-500 rounded-full"></div>
            <span className="text-slate-400">Pending</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-yellow-400 rounded-full animate-pulse"></div>
            <span className="text-slate-400">Running</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-green-400 rounded-full"></div>
            <span className="text-slate-400">Completed</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-red-400 rounded-full"></div>
            <span className="text-slate-400">Failed</span>
          </div>
        </div>
      </div>
    </div>
  );
}
