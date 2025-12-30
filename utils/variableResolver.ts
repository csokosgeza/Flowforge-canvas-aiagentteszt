import type { Node, Edge, NodeData, VariableMap, FileData, VariableNodeData } from '../types';

export function inferType(value: any): string {
  if (typeof value === 'string') {
    if (value.startsWith('data:image/')) return 'Image';
    if (value.startsWith('data:application/pdf')) return 'PDF';
    return 'Text';
  }
  if (Array.isArray(value)) {
    if (value.length > 0 && value[0].mimeType) {
      return 'Files';
    }
    return 'Array';
  }
  if (typeof value === 'object' && value !== null) {
    return 'JSON';
  }
  return 'Unknown';
}

export function resolveAllVariables(
  nodeId: string,
  nodes: Node[],
  edges: Edge[]
): VariableMap {
  const variables: VariableMap = {};

  nodes
    .filter(n => n.type === 'variable' && (n.data as VariableNodeData).isGlobal)
    .forEach(node => {
      const varData = node.data as VariableNodeData;
      const name = varData.variableName;
      const type = inferType(varData.value);
      if (name && varData.value !== undefined) {
        variables[`${type}:${name}`] = varData.value;
      }
    });

  const incomingEdges = edges.filter(e => e.target === nodeId);
  incomingEdges.forEach(edge => {
    const sourceNode = nodes.find(n => n.id === edge.source);
    if (sourceNode && sourceNode.data.label) {
      const label = sourceNode.data.label;
      
      // Add value if it exists
      if (sourceNode.data.value !== undefined) {
        const type = inferType(sourceNode.data.value);
        variables[`${type}:${label}`] = sourceNode.data.value;
        
        // Also add as Prompt if source doesn't have a prompt field
        // This allows TextInputNode values to be used as prompts for AI nodes
        if (sourceNode.data.prompt === undefined) {
          variables[`Prompt:${label}`] = sourceNode.data.value;
        }
      }
      
      // Add prompt if it exists (for AI nodes)
      if (sourceNode.data.prompt !== undefined) {
        variables[`Prompt:${label}`] = sourceNode.data.prompt;
      }
    }
  });

  return variables;
}

export function resolveTemplate(
  template: string,
  variables: VariableMap
): string {
  return template.replace(/\{\{([^}]+)\}\}/g, (match, variableRef) => {
    const typedMatch = variableRef.match(/^(\w+):(.+)$/);
    if (typedMatch) {
      const [, type, name] = typedMatch;
      const typedKey = `${type}:${name}`;
      if (variables[typedKey] !== undefined) {
        return formatValue(variables[typedKey]);
      }
    }
    
    if (variables[variableRef] !== undefined) {
      return formatValue(variables[variableRef]);
    }
    
    const foundKey = Object.keys(variables).find(key => key.endsWith(`:${variableRef}`));
    if (foundKey) {
      return formatValue(variables[foundKey]);
    }
    
    return match;
  });
}

function formatValue(value: any): string {
  if (typeof value === 'string') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map(v => formatValue(v)).join(', ');
  }
  if (typeof value === 'object' && value !== null) {
    return JSON.stringify(value, null, 2);
  }
  return String(value);
}

export function getAvailableVariables(
  nodeId: string,
  nodes: Node[],
  edges: Edge[]
): Array<{ name: string; type: string; label: string }> {
  const variables = resolveAllVariables(nodeId, nodes, edges);
  
  return Object.entries(variables).map(([key, value]) => {
    const [type, name] = key.split(':');
    return {
      name,
      type,
      label: key
    };
  }).sort((a, b) => a.name.localeCompare(b.name));
}
