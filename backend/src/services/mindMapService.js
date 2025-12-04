const { query } = require('../utils/database');

/**
 * Mind Map Service
 * Converts problem decomposition results into mind-map visualization data
 */

/**
 * Generate mind-map data structure from decomposition result
 * @param {Object} decompositionResult - Result from problem decomposition
 * @returns {Object} Mind-map data structure for visualization
 */
function generateMindMapData(decompositionResult) {
  if (!decompositionResult || !decompositionResult.sub_parts) {
    return {
      nodes: [],
      edges: [],
      root: null
    };
  }

  const nodes = [];
  const edges = [];

  // Root node (the original problem)
  const rootNode = {
    id: 'root',
    label: decompositionResult.problem || 'Problem',
    type: 'root',
    level: 0
  };
  nodes.push(rootNode);

  // Create nodes for each sub-part
  decompositionResult.sub_parts.forEach((subPart, index) => {
    const nodeId = `subpart-${index + 1}`;
    
    nodes.push({
      id: nodeId,
      label: subPart.name,
      type: 'subpart',
      level: 1,
      data: {
        objective: subPart.objective,
        insights: subPart.insights
      }
    });

    // Create edge from root to sub-part
    edges.push({
      id: `edge-root-${nodeId}`,
      source: 'root',
      target: nodeId,
      type: 'decomposition'
    });
  });

  return {
    nodes,
    edges,
    root: rootNode
  };
}

/**
 * Format problem breakdown for visualization
 * @param {Array} problemParts - Array of problem parts
 * @returns {Object} Formatted data for visualization library
 */
function formatForVisualization(problemParts) {
  const nodes = [];
  const edges = [];

  // Root node
  nodes.push({
    id: '0',
    label: 'Problem',
    type: 'root',
    position: { x: 0, y: 0 }
  });

  // Create nodes for each part
  problemParts.forEach((part, index) => {
    const nodeId = `${index + 1}`;
    const angle = (2 * Math.PI * index) / problemParts.length;
    const radius = 200;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;

    nodes.push({
      id: nodeId,
      label: part.name || `Part ${index + 1}`,
      type: 'part',
      position: { x, y },
      data: part
    });

    edges.push({
      id: `edge-0-${nodeId}`,
      source: '0',
      target: nodeId
    });
  });

  return { nodes, edges };
}

module.exports = {
  generateMindMapData,
  formatForVisualization
};

