export interface ResponseState {
  body: string
  headers: Record<string, string>
  status: number
  size: number
  time: number
  contentType: string
  isLoading: boolean
  error: string | null
}

export interface Cookie {
  name: string
  value: string
  domain?: string
  path?: string
  expires?: string
  maxAge?: string
  httpOnly?: boolean
  secure?: boolean
  sameSite?: 'Strict' | 'Lax' | 'None'
}

export interface ParsedCookie extends Cookie {
  raw: string
}

export type ViewMode = 'pretty' | 'raw' | 'preview'

export interface ResponseViewerProps {
  response: ResponseState
  cookies: Cookie[]
}

export interface ResponseBodyProps {
  body: string
  contentType: string
  size: number
}

export interface ResponseHeadersProps {
  headers: Record<string, string>
  status: number
}

export interface ResponseStatusProps {
  status: number
  time: number
  size: number
  contentType: string
}

export interface ResponseCookiesProps {
  headers: Record<string, string>
  cookies: Cookie[]
}

export interface ResponseActionsProps {
  response: ResponseState
}

export interface JsonNodeProps {
  data: any
  name?: string
  expanded?: boolean
  level?: number
  searchQuery?: string
}

export interface JsonTreeViewProps {
  data: any
  rootName?: string
  searchQuery?: string
}