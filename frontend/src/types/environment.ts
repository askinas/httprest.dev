export interface EnvironmentVariable {
  key: string
  value: string
  type: 'string' | 'number' | 'boolean' | 'secret'
  description?: string
  enabled: boolean
}

export interface EnvironmentTemplate {
  name: string
  description: string
  variables: EnvironmentVariable[]
}

export interface EnvironmentVariableValidation {
  isValid: boolean
  errors: string[]
}

export interface VariableSubstitution {
  original: string
  resolved: string
  variables: Array<{
    key: string
    value: string
    found: boolean
  }>
}

export interface EnvironmentUsageStats {
  totalRequests: number
  recentRequests: number
  lastUsed?: number
}

export const ENVIRONMENT_TEMPLATES: EnvironmentTemplate[] = [
  {
    name: 'Development',
    description: 'Common variables for development environment',
    variables: [
      { key: 'baseUrl', value: 'http://localhost:3000', type: 'string', description: 'Base API URL', enabled: true },
      { key: 'apiKey', value: '', type: 'secret', description: 'Development API key', enabled: true },
      { key: 'timeout', value: '30000', type: 'number', description: 'Request timeout in ms', enabled: true },
      { key: 'debug', value: 'true', type: 'boolean', description: 'Enable debug mode', enabled: true }
    ]
  },
  {
    name: 'Staging',
    description: 'Common variables for staging environment',
    variables: [
      { key: 'baseUrl', value: 'https://staging-api.example.com', type: 'string', description: 'Staging API URL', enabled: true },
      { key: 'apiKey', value: '', type: 'secret', description: 'Staging API key', enabled: true },
      { key: 'timeout', value: '10000', type: 'number', description: 'Request timeout in ms', enabled: true },
      { key: 'debug', value: 'false', type: 'boolean', description: 'Enable debug mode', enabled: true }
    ]
  },
  {
    name: 'Production',
    description: 'Common variables for production environment',
    variables: [
      { key: 'baseUrl', value: 'https://api.example.com', type: 'string', description: 'Production API URL', enabled: true },
      { key: 'apiKey', value: '', type: 'secret', description: 'Production API key', enabled: true },
      { key: 'timeout', value: '5000', type: 'number', description: 'Request timeout in ms', enabled: true },
      { key: 'debug', value: 'false', type: 'boolean', description: 'Enable debug mode', enabled: true }
    ]
  }
]

export function validateVariableName(name: string): EnvironmentVariableValidation {
  const errors: string[] = []
  
  if (!name.trim()) {
    errors.push('Variable name is required')
  } else if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(name)) {
    errors.push('Variable name must start with a letter or underscore and contain only letters, numbers, and underscores')
  }
  
  return {
    isValid: errors.length === 0,
    errors
  }
}

export function processVariableSubstitution(text: string, variables: Record<string, string>): VariableSubstitution {
  const variableMatches: Array<{ key: string; value: string; found: boolean }> = []
  
  const resolved = text.replace(/\{\{([^}]+)\}\}/g, (match, key) => {
    const trimmedKey = key.trim()
    const value = variables[trimmedKey]
    const found = value !== undefined
    
    variableMatches.push({
      key: trimmedKey,
      value: value || '',
      found
    })
    
    return found ? value : match
  })
  
  return {
    original: text,
    resolved,
    variables: variableMatches
  }
}

export function convertEnvironmentVariables(variables: Record<string, string>): EnvironmentVariable[] {
  return Object.entries(variables).map(([key, value]) => ({
    key,
    value,
    type: 'string' as const,
    enabled: true
  }))
}

export function convertToEnvironmentVariables(variables: EnvironmentVariable[]): Record<string, string> {
  return variables
    .filter(v => v.enabled)
    .reduce((acc, v) => {
      acc[v.key] = v.value
      return acc
    }, {} as Record<string, string>)
}