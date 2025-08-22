# Mock Server Platform Architecture and Specification

Status: Draft v1.0 (Implementation-ready)

This document specifies an implementation-ready, production-grade mock server platform that provides functional parity with Postman Mock Servers, plus targeted enhancements. It includes product scope, UX flows for three reference screens, security and multi-tenancy, a complete OpenAPI 3.1 specification, JSON Schemas, matching algorithms, templating, observability, deployment guidance, performance targets, acceptance criteria, and risks/trade-offs. Inline, accessible SVG diagrams are embedded for architecture, deployment, ERD, sequence flows, and three annotated UI wireframes.

Note on nomenclature and tone: aligned to this repository’s docs style from [README.md](README.md) and [SECURITY.md](SECURITY.md).



## 1. Product Overview

The Mock Server Platform enables teams to create HTTP mock servers from existing API collections or by creating new collections from scratch. It matches inbound requests to routes using a deterministic, configurable algorithm and returns templated responses based on examples, environment variables, and helper functions. It supports public and private mocks with per-mock API keys, analytics, and request logs, with strong RBAC, rate limits, quotas, and observability.

Primary value:
- Unblocks frontend and integration development without waiting for live backends
- Enables contract-first and design-first API workflows
- Provides deterministic testing with flexible request matching and templating
- Drop-in compatibility with Postman Collection v2.1 and v2.0 (see compatibility section)



## 2. Goals and Non-goals

Goals
- Parity with Postman Mock Server core flows: 
  - Create mock from an existing collection
  - Create mock with a new collection (and optional OpenAPI import)
  - Comprehensive mock detail page to manage runtime and examples
- Deterministic and configurable request matching with clear precedence
- Dynamic templating with environment resolution and helpers (timestamps, UUID, random)
- Strong security and multi-tenant RBAC
- Per-mock API keys for private mocks
- First-class analytics and request logs
- Import of Postman collections and environments
- Modern, scalable stack: TypeScript backend (NestJS or Express), Postgres, Redis, React (Next.js), Docker, Kubernetes-ready

Non-goals
- Full fidelity of Postman scripting (pre-request/test scripts) at launch; we provide selected compatible interpolations and note deviations
- Traffic recording/replay proxy
- Synthetic load generation
- Full ACME certificate automation (assume platform ingress provides TLS termination)



## 3. User Personas

- API Producer (Backend Engineer): owns API contracts and examples; configures mocks and matching rules
- API Consumer (Frontend/Integration Engineer): uses mocks to develop and test; switches examples/status
- QA Engineer: configures edge-case examples, validates behavior, inspects logs and analytics
- Workspace Admin: manages RBAC, visibility, quotas, keys
- Platform/SRE: operates the platform, monitors health, scales, and runs incident response



## 4. Primary User Journeys (aligned to reference screens)

Journey A — Create new mock server from collection (Mock 1)
1) Select Workspace
2) Pick existing Collection and Environment
3) Choose version: latest or tagged
4) Configure request matching options (headers/body strictness)
5) Set default example selection and runtime latency
6) Choose visibility (public/private)
7) Generate mock and base URL
8) Copy URL and start using; logs and analytics start capturing

Journey B — Create new mock server with a new collection (Mock 2)
1) Name mock and new collection
2) Optionally import an OpenAPI document to seed endpoints; or start blank
3) Add starter requests and examples; add environment variables
4) Configure matching and visibility; set latency/error injection
5) Create the mock and collection; base URL provided

Journey C — Mock server detail page (Mock 3)
1) View mock name, base URL and copy actions; see usage instructions and cURL examples
2) Manage environment bindings; edit variables
3) Toggle latency/error injection; public/private; manage API keys
4) Inspect searchable, filterable routes table (method, path pattern, default example, status, actions)
5) Edit examples (body, headers, status); live “Try it” console
6) Review request logs with filters; analytics summaries (counts, latency histograms, top routes, error rates)



## 5. Prioritized Feature Set with Postman Parity

Priority 0 (Parity)
- Create mock from existing collection (latest or tagged version)
- Create mock with new collection
- Environment binding and variable substitution
- Example-based responses; choose by default, name, or status code
- Basic request matching: method + path with parameters/wildcards
- Private mocks with API keys; public mocks without keys
- Configurable fixed latency
- Request logs, simple analytics

Priority 1 (Enhanced over Postman)
- Strict header/body matching (optional, configurable per route)
- Weighted path matching precedence with deterministic tie-breaking
- Error injection (ratio and forced error codes)
- Dynamic templating helpers (timestamps, UUIDs, random)
- Rate limiting and quotas per mock/workspace
- Audit logs and RBAC at workspace/resource level
- Full OpenAPI management surface for mocks and collections
- Postman v2.1/v2.0 import with normalization feedback

Priority 2 (Deferred)
- Advanced faker data generators
- Version pinning by semantic labels with rules
- Traffic recording from runtime backends (future)



## 6. Domain Model and Relationships

Entities
- User: platform user
- Workspace: multi-tenant isolation scope; RBAC anchor
- Collection: group of requests; versionable; may originate from Postman import or OpenAPI import; belongs to Workspace
- Request: HTTP request definition in a Collection; method, path template, headers, body schema
- Example: example response for a Request/Route; has name, status, headers, and body template
- Environment: named set of variables; linked to Workspace and optionally bound to Mock
- Variable: key-value entries within an Environment; “secret” flag available
- MockServer: runtime entity referencing a Collection (and optional specific version tag); visibility and runtime settings
- Route: materialized matchable route for a Mock (derived from Collection requests), containing matching rules and default example
- ResponseTemplate: template body and headers; supports variable interpolation and helpers
- MatchingRules: configuration for header/body strictness and custom selectors
- LogEntry: persistent record of mock requests, selected example, status, latency, and diagnostics
- ApiKey: per-mock API key with scopes and quotas; optionally workspace-level keys (admin operations)
- Analytics: aggregated metrics views from LogEntry

Key relationships (cardinality)
- Workspace 1—N Users (via membership with role)
- Workspace 1—N Collections
- Collection 1—N Requests
- Request 1—N Examples
- Workspace 1—N Environments
- Environment 1—N Variables
- Workspace 1—N MockServers
- MockServer 1—N Routes (each route references a Request)
- Route 1—N Examples (references the Request’s examples filtered to this route)
- MockServer 1—N ApiKeys
- MockServer 1—N LogEntries



## 7. Entity-Relationship Diagram (inline SVG)

The following SVG is accessible with title and description.

<svg role="img" aria-labelledby="erdTitle erdDesc" viewBox="0 0 1200 720">
  <title id="erdTitle">Mock Server Entity Relationship Diagram</title>
  <desc id="erdDesc">Diagram showing relationships between workspace, users, collections, requests, examples, environments, variables, mock servers, routes, api keys, and logs.</desc>
  <rect x="10" y="10" width="1180" height="700" rx="8" fill="#ffffff" stroke="#ddd"></rect>

  <!-- Workspace -->
  <rect x="40" y="40" width="200" height="90" fill="#eef6ff" stroke="#99c1ff"></rect>
  <text x="50" y="70" font-family="Arial" font-size="14" font-weight="bold">Workspace</text>
  <text x="50" y="92" font-family="Arial" font-size="12">id, name, createdAt</text>

  <!-- UserMembership -->
  <rect x="40" y="150" width="200" height="70" fill="#f7f7f7" stroke="#ccc"></rect>
  <text x="50" y="180" font-family="Arial" font-size="12">UserMembership</text>
  <text x="50" y="202" font-family="Arial" font-size="11">userId, role</text>

  <!-- Users -->
  <rect x="40" y="240" width="200" height="90" fill="#eef6ff" stroke="#99c1ff"></rect>
  <text x="50" y="270" font-family="Arial" font-size="14" font-weight="bold">User</text>
  <text x="50" y="292" font-family="Arial" font-size="12">id, email</text>

  <!-- Collections -->
  <rect x="300" y="40" width="220" height="90" fill="#fff7e6" stroke="#f3ba63"></rect>
  <text x="310" y="70" font-family="Arial" font-size="14" font-weight="bold">Collection</text>
  <text x="310" y="92" font-family="Arial" font-size="12">id, name, version</text>

  <!-- Requests -->
  <rect x="560" y="40" width="220" height="90" fill="#fff7e6" stroke="#f3ba63"></rect>
  <text x="570" y="70" font-family="Arial" font-size="14" font-weight="bold">Request</text>
  <text x="570" y="92" font-family="Arial" font-size="12">id, method, path</text>

  <!-- Examples -->
  <rect x="820" y="40" width="220" height="110" fill="#fff7e6" stroke="#f3ba63"></rect>
  <text x="830" y="70" font-family="Arial" font-size="14" font-weight="bold">Example</text>
  <text x="830" y="92" font-family="Arial" font-size="12">id, name, status, headers, body</text>

  <!-- Environments -->
  <rect x="300" y="170" width="220" height="90" fill="#e6fff2" stroke="#76d39b"></rect>
  <text x="310" y="200" font-family="Arial" font-size="14" font-weight="bold">Environment</text>
  <text x="310" y="222" font-family="Arial" font-size="12">id, name</text>

  <!-- Variables -->
  <rect x="560" y="170" width="220" height="90" fill="#e6fff2" stroke="#76d39b"></rect>
  <text x="570" y="200" font-family="Arial" font-size="14" font-weight="bold">Variable</text>
  <text x="570" y="222" font-family="Arial" font-size="12">key, value, secret</text>

  <!-- MockServer -->
  <rect x="300" y="300" width="220" height="110" fill="#f0e6ff" stroke="#b29bff"></rect>
  <text x="310" y="330" font-family="Arial" font-size="14" font-weight="bold">MockServer</text>
  <text x="310" y="352" font-family="Arial" font-size="12">id, baseUrl, visibility, latency</text>

  <!-- Routes -->
  <rect x="560" y="300" width="220" height="110" fill="#f0e6ff" stroke="#b29bff"></rect>
  <text x="570" y="330" font-family="Arial" font-size="14" font-weight="bold">Route</text>
  <text x="570" y="352" font-family="Arial" font-size="12">id, method, pathPattern, defaultExampleId</text>

  <!-- ApiKeys -->
  <rect x="820" y="300" width="220" height="90" fill="#f0e6ff" stroke="#b29bff"></rect>
  <text x="830" y="330" font-family="Arial" font-size="14" font-weight="bold">ApiKey</text>
  <text x="830" y="352" font-family="Arial" font-size="12">id, prefix, lastUsed, scopes</text>

  <!-- Logs -->
  <rect x="820" y="430" width="220" height="90" fill="#f0e6ff" stroke="#b29bff"></rect>
  <text x="830" y="460" font-family="Arial" font-size="14" font-weight="bold">LogEntry</text>
  <text x="830" y="482" font-family="Arial" font-size="12">id, ts, method, path, status, example</text>

  <!-- Relationships -->
  <line x1="140" y1="130" x2="140" y2="150" stroke="#888" marker-end="url(#arrow)"></line>
  <line x1="140" y1="210" x2="140" y2="240" stroke="#888" marker-end="url(#arrow)"></line>
  <line x1="240" y1="85" x2="300" y2="85" stroke="#888" marker-end="url(#arrow)"></line>
  <line x1="520" y1="85" x2="560" y2="85" stroke="#888" marker-end="url(#arrow)"></line>
  <line x1="780" y1="85" x2="820" y2="85" stroke="#888" marker-end="url(#arrow)"></line>
  <line x1="240" y1="215" x2="300" y2="215" stroke="#888" marker-end="url(#arrow)"></line>
  <line x1="520" y1="215" x2="560" y2="215" stroke="#888" marker-end="url(#arrow)"></line>
  <line x1="240" y1="345" x2="300" y2="345" stroke="#888" marker-end="url(#arrow)"></line>
  <line x1="520" y1="345" x2="560" y2="345" stroke="#888" marker-end="url(#arrow)"></line>
  <line x1="780" y1="345" x2="820" y2="345" stroke="#888" marker-end="url(#arrow)"></line>
  <line x1="780" y1="385" x2="820" y2="475" stroke="#888" marker-end="url(#arrow)"></line>

  <defs>
    <marker id="arrow" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto">
      <path d="M0,0 L8,4 L0,8 z" fill="#888"></path>
    </marker>
  </defs>
</svg>



## 8. Component Architecture (inline SVG)

<svg role="img" aria-labelledby="compTitle compDesc" viewBox="0 0 1200 620">
  <title id="compTitle">Component Architecture</title>
  <desc id="compDesc">Frontend, API Gateway, Authentication, Mock Runtime, Collection Service, Matching Engine, Storage, Cache, Observability</desc>
  <rect x="10" y="10" width="1180" height="600" fill="#fff" stroke="#ddd"/>

  <!-- Frontend -->
  <rect x="30" y="60" width="260" height="120" fill="#eef6ff" stroke="#99c1ff"/>
  <text x="40" y="90" font-family="Arial" font-size="14" font-weight="bold">Frontend (Next.js)</text>
  <text x="40" y="112" font-family="Arial" font-size="12">UI, flows, Try console</text>
  <text x="40" y="132" font-family="Arial" font-size="12">Calls API Gateway</text>

  <!-- API Gateway -->
  <rect x="330" y="40" width="280" height="160" fill="#fff7e6" stroke="#f3ba63"/>
  <text x="340" y="70" font-family="Arial" font-size="14" font-weight="bold">API Gateway</text>
  <text x="340" y="92" font-family="Arial" font-size="12">AuthN/Z, rate limiting</text>
  <text x="340" y="112" font-family="Arial" font-size="12">Routing, CORS</text>

  <!-- Auth -->
  <rect x="640" y="40" width="220" height="80" fill="#f0e6ff" stroke="#b29bff"/>
  <text x="650" y="70" font-family="Arial" font-size="14" font-weight="bold">Authentication</text>
  <text x="650" y="92" font-family="Arial" font-size="12">JWT + per-mock keys</text>

  <!-- Mock Runtime -->
  <rect x="330" y="240" width="280" height="140" fill="#e6fff2" stroke="#76d39b"/>
  <text x="340" y="270" font-family="Arial" font-size="14" font-weight="bold">Mock Runtime</text>
  <text x="340" y="292" font-family="Arial" font-size="12">Ingress -> Matching</text>
  <text x="340" y="312" font-family="Arial" font-size="12">Templating, latency/error</text>

  <!-- Collection Service -->
  <rect x="640" y="220" width="240" height="80" fill="#e6fff2" stroke="#76d39b"/>
  <text x="650" y="250" font-family="Arial" font-size="14" font-weight="bold">Collection Service</text>
  <text x="650" y="272" font-family="Arial" font-size="12">CRUD, import, versioning</text>

  <!-- Matching Engine -->
  <rect x="640" y="320" width="240" height="80" fill="#e6fff2" stroke="#76d39b"/>
  <text x="650" y="350" font-family="Arial" font-size="14" font-weight="bold">Matching Engine</text>
  <text x="650" y="372" font-family="Arial" font-size="12">Path/headers/body</text>

  <!-- Storage -->
  <rect x="920" y="220" width="240" height="120" fill="#fff" stroke="#888"/>
  <text x="930" y="250" font-family="Arial" font-size="14" font-weight="bold">PostgreSQL (primary)</text>
  <text x="930" y="272" font-family="Arial" font-size="12">Collections, mocks, logs</text>

  <!-- Cache -->
  <rect x="920" y="360" width="240" height="80" fill="#fff" stroke="#888"/>
  <text x="930" y="390" font-family="Arial" font-size="14" font-weight="bold">Redis (cache + RL)</text>
  <text x="930" y="412" font-family="Arial" font-size="12">Rate limit, hot routes</text>

  <!-- Observability -->
  <rect x="920" y="80" width="240" height="100" fill="#fff" stroke="#888"/>
  <text x="930" y="110" font-family="Arial" font-size="14" font-weight="bold">Observability</text>
  <text x="930" y="132" font-family="Arial" font-size="12">Logs, metrics, traces</text>

  <!-- Lines -->
  <line x1="290" y1="120" x2="330" y2="120" stroke="#666" marker-end="url(#arr)"/>
  <line x1="470" y1="200" x2="470" y2="240" stroke="#666" marker-end="url(#arr)"/>
  <line x1="610" y1="120" x2="640" y2="80" stroke="#666" marker-end="url(#arr)"/>
  <line x1="610" y1="120" x2="640" y2="160" stroke="#666" marker-end="url(#arr)"/>
  <line x1="610" y1="300" x2="640" y2="260" stroke="#666" marker-end="url(#arr)"/>
  <line x1="610" y1="300" x2="640" y2="360" stroke="#666" marker-end="url(#arr)"/>
  <line x1="880" y1="260" x2="920" y2="260" stroke="#666" marker-end="url(#arr)"/>
  <line x1="880" y1="360" x2="920" y2="400" stroke="#666" marker-end="url(#arr)"/>
  <line x1="880" y1="120" x2="920" y2="120" stroke="#666" marker-end="url(#arr)"/>

  <defs>
    <marker id="arr" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto">
      <path d="M0,0 L8,4 L0,8 z" fill="#666"></path>
    </marker>
  </defs>
</svg>



## 9. Deployment Topology (inline SVG)

Local (Docker Compose) and Cloud (Kubernetes) side-by-side.

<svg role="img" aria-labelledby="deployTitle deployDesc" viewBox="0 0 1200 680">
  <title id="deployTitle">Deployment Topologies</title>
  <desc id="deployDesc">Left shows local Docker Compose; right shows Kubernetes with Ingress, API, runtime, Postgres, Redis, and observability.</desc>
  <rect x="10" y="10" width="1180" height="660" fill="#fff" stroke="#ddd"/>

  <!-- Local -->
  <text x="40" y="50" font-family="Arial" font-size="16" font-weight="bold">Local (Docker Compose)</text>
  <rect x="30" y="70" width="520" height="560" fill="#f9f9f9" stroke="#ccc"/>
  <rect x="60" y="110" width="220" height="80" fill="#eef6ff" stroke="#99c1ff"/><text x="70" y="140" font-size="13" font-family="Arial" font-weight="bold">Next.js Frontend</text>
  <rect x="320" y="110" width="200" height="80" fill="#fff7e6" stroke="#f3ba63"/><text x="330" y="140" font-size="13" font-family="Arial" font-weight="bold">API (NestJS/Express)</text>
  <rect x="60" y="220" width="220" height="80" fill="#e6fff2" stroke="#76d39b"/><text x="70" y="250" font-size="13" font-family="Arial" font-weight="bold">Mock Runtime</text>
  <rect x="320" y="220" width="200" height="80" fill="#fff" stroke="#999"/><text x="330" y="250" font-size="13" font-family="Arial" font-weight="bold">Redis</text>
  <rect x="60" y="330" width="220" height="80" fill="#fff" stroke="#999"/><text x="70" y="360" font-size="13" font-family="Arial" font-weight="bold">Postgres</text>
  <rect x="320" y="330" width="200" height="80" fill="#fff" stroke="#999"/><text x="330" y="360" font-size="13" font-family="Arial" font-weight="bold">Observability</text>
  <line x1="170" y1="190" x2="170" y2="220" stroke="#888" marker-end="url(#darr)"/>
  <line x1="430" y1="190" x2="430" y2="220" stroke="#888" marker-end="url(#darr)"/>
  <line x1="170" y1="300" x2="170" y2="330" stroke="#888" marker-end="url(#darr)"/>
  <line x1="430" y1="300" x2="430" y2="330" stroke="#888" marker-end="url(#darr)"/>

  <!-- Cloud -->
  <text x="620" y="50" font-family="Arial" font-size="16" font-weight="bold">Cloud (Kubernetes)</text>
  <rect x="610" y="70" width="560" height="560" fill="#f9f9f9" stroke="#ccc"/>
  <rect x="630" y="90" width="520" height="60" fill="#ddd" stroke="#aaa"/><text x="640" y="125" font-size="13" font-family="Arial" font-weight="bold">Ingress + TLS</text>
  <rect x="640" y="170" width="240" height="100" fill="#fff7e6" stroke="#f3ba63"/><text x="650" y="205" font-size="13" font-family="Arial" font-weight="bold">API Deployment</text>
  <rect x="900" y="170" width="240" height="100" fill="#e6fff2" stroke="#76d39b"/><text x="910" y="205" font-size="13" font-family="Arial" font-weight="bold">Mock Runtime DS</text>
  <rect x="640" y="290" width="240" height="90" fill="#fff" stroke="#999"/><text x="650" y="325" font-size="13" font-family="Arial" font-weight="bold">Postgres Cluster</text>
  <rect x="900" y="290" width="240" height="90" fill="#fff" stroke="#999"/><text x="910" y="325" font-size="13" font-family="Arial" font-weight="bold">Redis</text>
  <rect x="640" y="400" width="240" height="90" fill="#fff" stroke="#999"/><text x="650" y="435" font-size="13" font-family="Arial" font-weight="bold">Observability Stack</text>
  <rect x="900" y="400" width="240" height="90" fill="#fff" stroke="#999"/><text x="910" y="435" font-size="13" font-family="Arial" font-weight="bold">Object Storage (logs)</text>
  <line x1="890" y1="150" x2="890" y2="170" stroke="#888" marker-end="url(#darr)"/>
  <line x1="760" y1="270" x2="760" y2="290" stroke="#888" marker-end="url(#darr)"/>
  <line x1="1020" y1="270" x2="1020" y2="290" stroke="#888" marker-end="url(#darr)"/>
  <line x1="760" y1="380" x2="760" y2="400" stroke="#888" marker-end="url(#darr)"/>
  <line x1="1020" y1="380" x2="1020" y2="400" stroke="#888" marker-end="url(#darr)"/>

  <defs>
    <marker id="darr" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto">
      <path d="M0,0 L8,4 L0,8 z" fill="#666"></path>
    </marker>
  </defs>
</svg>



## 10. Request Matching Algorithm

Overview
- Inputs: method, path, headers, query, body; mock runtime configuration; environment variables
- Output: chosen Route and Example; response with templated body/headers and configured latency/error behavior

Steps
1) Resolve Mock and Environment
- Identify mock by host: {mockId}.mock.example.com or path: /m/{mockId}/
- Verify visibility and API key:
  - Public: no key required
  - Private: x-api-key header or api_key query param; look up active key for mock
- Load bound Environment and variables
- Merge precedence: request-provided mock variables (x-mock-var-*) > mock-bound environment > collection-level variables (imported) > system defaults

2) Candidate Route Selection
- Filter routes by method:
  - Exact method preferred (e.g., GET vs ANY)
  - If method=ANY (optional), used only when no exact-method route matches

3) Path Matching with Parameters and Wildcards
- Supported patterns: 
  - Static segments: /users/list
  - Path parameters: /users/:id
  - Wildcards: /files/*path (greedy at end)
- Score calculation per route:
  - exact segment = 3
  - parameter segment = 2
  - wildcard segment = 1
  - non-matching segment = 0 (discard)
- Total score = sum across segments; higher wins
- Tie-breakers in order:
  - Fewer wildcards
  - More static segments
  - Higher explicit route.priority (integer; default 0)
  - Earliest createdAt (stable)

4) Strict Matching (optional per route)
- Headers strictness:
  - mode: none | subset | exact
  - subset: configured requiredHeaders must be present with matching values (regex allowed)
  - exact: request headers must equal configured headers (after normalization) except hop-by-hop headers
- Body strictness (applicable for content-type JSON, form, or raw):
  - mode: none | schema | contains | exact
  - schema: validate against JSON Schema (stored on route)
  - contains: raw string/regex match
  - exact: byte-for-byte equality
- If strict conditions fail, route is excluded

5) Example Selection
- Inputs (checked in order):
  - x-mock-example header or example query param to select example by name (case-sensitive)
  - x-mock-status header or status query param to select by HTTP status code
  - route.defaultExampleId
  - first example by createdAt
- If requested example name/status absent -> 422 with error body (configurable to 404 if strict)

6) Dynamic Templating
- Mustache-like with helpers:
  - {{ now.iso }} => ISO timestamp
  - {{ now.epochMs }} => epoch milliseconds
  - {{ uuid.v4 }} => RFC4122 v4
  - {{ random.int min=1 max=10 }} => integer range
  - {{ random.float min=0 max=1 precision=3 }} => float
  - {{ pick one="a,b,c" }} => random pick
- Variables: {{ env.VAR_NAME }}, {{ request.path.id }}, {{ request.query.page }}, {{ request.header.userId }}
- Secrets never logged; values redacted in logs

7) Latency and Error Injection
- latency:
  - mode: none | fixed | range
  - fixedMs or minMs/maxMs
- errorInjection:
  - mode: none | ratio | force
  - ratio: p in [0,1], choose errorStatus from configured set (e.g., [500, 503])
  - force: always emit configured errorStatus

8) Response and Logging
- Add x-mock-info header when debug=true query param: includes matched routeId, exampleId, timing, and decision path
- Persist LogEntry: method, path, status, exampleId, latencyMs, matchedRouteId, errorReason if any

Fallbacks and Errors
- No route candidates: 404 Mock Route Not Found
- Ambiguous matches after scoring/ties: 409 Ambiguous Route
- Auth or key failures: 401/403
- Disabled mock: 503 Service Unavailable



## 11. Backend API Surface — OpenAPI 3.1

The following OpenAPI document is implementation-ready and designed to generate the backend scaffold (NestJS or Express). It includes CRUD for collections and mocks, import endpoints, environment and example management, matching/rules configuration, runtime controls, API key management, logs, and analytics.

```yaml
openapi: 3.1.0
info:
  title: Mock Server Platform API
  version: 1.0.0
  description: >
    API for managing workspaces, collections, environments, mock servers,
    routes, examples, runtime settings, API keys, logs, and analytics.
servers:
  - url: https://api.httprest.dev/v1
    description: Production API
  - url: http://localhost:8080/v1
    description: Local development
  - url: https://{mockId}.mock.httprest.dev
    description: Mock Runtime Host (read-only, responds to any path)
    variables:
      mockId:
        default: MOCK_ID
security:
  - bearerAuth: []
  - workspaceKey: []
tags:
  - name: Workspaces
  - name: Collections
  - name: Environments
  - name: Mocks
  - name: Routes
  - name: Examples
  - name: Runtime
  - name: API Keys
  - name: Logs
  - name: Analytics
  - name: Import

paths:
  /workspaces:
    get:
      tags: [Workspaces]
      summary: List workspaces for current user
      responses: { "200": { "$ref": "#/components/responses/WorkspaceList" } }
    post:
      tags: [Workspaces]
      summary: Create workspace
      requestBody: { $ref: "#/components/requestBodies/WorkspaceCreate" }
      responses:
        "201": { $ref: "#/components/responses/WorkspaceItem" }

  /workspaces/{workspaceId}:
    parameters:
      - name: workspaceId
        in: path
        required: true
        schema: { type: string, format: uuid }
    get:
      tags: [Workspaces]
      summary: Get workspace
      responses: { "200": { $ref: "#/components/responses/WorkspaceItem" }, "404": { $ref: "#/components/responses/Error" } }
    patch:
      tags: [Workspaces]
      summary: Update workspace
      requestBody: { $ref: "#/components/requestBodies/WorkspaceUpdate" }
      responses: { "200": { $ref: "#/components/responses/WorkspaceItem" } }
    delete:
      tags: [Workspaces]
      summary: Delete workspace
      responses: { "204": { description: Deleted } }

  /collections:
    get:
      tags: [Collections]
      summary: List collections in current workspace
      parameters:
        - name: workspaceId
          in: query
          required: true
          schema: { type: string, format: uuid }
      responses: { "200": { $ref: "#/components/responses/CollectionList" } }
    post:
      tags: [Collections]
      summary: Create collection
      requestBody: { $ref: "#/components/requestBodies/CollectionCreate" }
      responses: { "201": { $ref: "#/components/responses/CollectionItem" } }

  /collections/{collectionId}:
    parameters:
      - name: collectionId
        in: path
        required: true
        schema: { type: string, format: uuid }
    get:
      tags: [Collections]
      summary: Get collection
      responses: { "200": { $ref: "#/components/responses/CollectionItem" }, "404": { $ref: "#/components/responses/Error" } }
    patch:
      tags: [Collections]
      summary: Update collection
      requestBody: { $ref: "#/components/requestBodies/CollectionUpdate" }
      responses: { "200": { $ref: "#/components/responses/CollectionItem" } }
    delete:
      tags: [Collections]
      summary: Delete collection
      responses: { "204": { description: Deleted } }

  /collections/{collectionId}/versions:
    get:
      tags: [Collections]
      summary: List collection versions
      parameters:
        - name: collectionId
          in: path
          required: true
          schema: { type: string, format: uuid }
    post:
      tags: [Collections]
      summary: Create tagged version
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              properties: { tag: { type: string } }
              required: [tag]
      responses: { "201": { $ref: "#/components/responses/CollectionVersionItem" } }

  /environments:
    get:
      tags: [Environments]
      summary: List environments
      parameters:
        - name: workspaceId
          in: query
          required: true
          schema: { type: string, format: uuid }
      responses: { "200": { $ref: "#/components/responses/EnvironmentList" } }
    post:
      tags: [Environments]
      summary: Create environment
      requestBody: { $ref: "#/components/requestBodies/EnvironmentCreate" }
      responses: { "201": { $ref: "#/components/responses/EnvironmentItem" } }

  /environments/{environmentId}:
    parameters:
      - name: environmentId
        in: path
        required: true
        schema: { type: string, format: uuid }
    get:
      tags: [Environments]
      summary: Get environment
      responses: { "200": { $ref: "#/components/responses/EnvironmentItem" }, "404": { $ref: "#/components/responses/Error" } }
    patch:
      tags: [Environments]
      summary: Update environment
      requestBody: { $ref: "#/components/requestBodies/EnvironmentUpdate" }
      responses: { "200": { $ref: "#/components/responses/EnvironmentItem" } }
    delete:
      tags: [Environments]
      summary: Delete environment
      responses: { "204": { description: Deleted } }

  /mocks:
    get:
      tags: [Mocks]
      summary: List mock servers
      parameters:
        - name: workspaceId
          in: query
          required: true
          schema: { type: string, format: uuid }
      responses: { "200": { $ref: "#/components/responses/MockList" } }
    post:
      tags: [Mocks]
      summary: Create mock server
      requestBody: { $ref: "#/components/requestBodies/MockCreate" }
      responses: { "201": { $ref: "#/components/responses/MockItem" } }

  /mocks/{mockId}:
    parameters:
      - name: mockId
        in: path
        required: true
        schema: { type: string, format: uuid }
    get:
      tags: [Mocks]
      summary: Get mock server
      responses: { "200": { $ref: "#/components/responses/MockItem" }, "404": { $ref: "#/components/responses/Error" } }
    patch:
      tags: [Mocks]
      summary: Update mock server
      requestBody: { $ref: "#/components/requestBodies/MockUpdate" }
      responses: { "200": { $ref: "#/components/responses/MockItem" } }
    delete:
      tags: [Mocks]
      summary: Delete mock
      responses: { "204": { description: Deleted } }

  /mocks/{mockId}/settings:
    get:
      tags: [Runtime]
      summary: Get runtime settings for a mock
      responses: { "200": { $ref: "#/components/responses/RuntimeSettings" } }
    patch:
      tags: [Runtime]
      summary: Update runtime settings
      requestBody: { $ref: "#/components/requestBodies/RuntimeSettingsUpdate" }
      responses: { "200": { $ref: "#/components/responses/RuntimeSettings" } }

  /mocks/{mockId}/routes:
    get:
      tags: [Routes]
      summary: List routes
      responses: { "200": { $ref: "#/components/responses/RouteList" } }
    post:
      tags: [Routes]
      summary: Create route
      requestBody: { $ref: "#/components/requestBodies/RouteCreate" }
      responses: { "201": { $ref: "#/components/responses/RouteItem" } }

  /mocks/{mockId}/routes/{routeId}:
    parameters:
      - name: routeId
        in: path
        required: true
        schema: { type: string, format: uuid }
    get:
      tags: [Routes]
      summary: Get route
      responses: { "200": { $ref: "#/components/responses/RouteItem" }, "404": { $ref: "#/components/responses/Error" } }
    patch:
      tags: [Routes]
      summary: Update route
      requestBody: { $ref: "#/components/requestBodies/RouteUpdate" }
      responses: { "200": { $ref: "#/components/responses/RouteItem" } }
    delete:
      tags: [Routes]
      summary: Delete route
      responses: { "204": { description: Deleted } }

  /mocks/{mockId}/routes/{routeId}/examples:
    get:
      tags: [Examples]
      summary: List examples for route
      responses: { "200": { $ref: "#/components/responses/ExampleList" } }
    post:
      tags: [Examples]
      summary: Create example
      requestBody: { $ref: "#/components/requestBodies/ExampleCreate" }
      responses: { "201": { $ref: "#/components/responses/ExampleItem" } }

  /mocks/{mockId}/routes/{routeId}/examples/{exampleId}:
    parameters:
      - name: exampleId
        in: path
        required: true
        schema: { type: string, format: uuid }
    get:
      tags: [Examples]
      summary: Get example
      responses: { "200": { $ref: "#/components/responses/ExampleItem" }, "404": { $ref: "#/components/responses/Error" } }
    patch:
      tags: [Examples]
      summary: Update example
      requestBody: { $ref: "#/components/requestBodies/ExampleUpdate" }
      responses: { "200": { $ref: "#/components/responses/ExampleItem" } }
    delete:
      tags: [Examples]
      summary: Delete example
      responses: { "204": { description: Deleted } }

  /mocks/{mockId}/keys:
    get:
      tags: [API Keys]
      summary: List API keys for mock
      responses: { "200": { $ref: "#/components/responses/ApiKeyList" } }
    post:
      tags: [API Keys]
      summary: Create API key
      requestBody: { $ref: "#/components/requestBodies/ApiKeyCreate" }
      responses: { "201": { $ref: "#/components/responses/ApiKeyItem" } }

  /mocks/{mockId}/keys/{keyId}:
    delete:
      tags: [API Keys]
      summary: Revoke API key
      responses: { "204": { description: Revoked } }

  /mocks/{mockId}/logs:
    get:
      tags: [Logs]
      summary: List request logs
      parameters:
        - name: q
          in: query
          schema: { type: string, description: "filter: method:GET status:200 path:/users" }
        - name: limit
          in: query
          schema: { type: integer, default: 100, maximum: 1000 }
      responses: { "200": { $ref: "#/components/responses/LogList" } }

  /mocks/{mockId}/analytics:
    get:
      tags: [Analytics]
      summary: Summary analytics for mock
      responses: { "200": { $ref: "#/components/responses/AnalyticsSummary" } }

  /import/postman:
    post:
      tags: [Import]
      summary: Import Postman collection and environment
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              properties:
                workspaceId: { type: string, format: uuid }
                collection: { type: object, description: "Postman Collection v2.1/v2.0 JSON" }
                environment: { type: object, nullable: true, description: "Postman Environment JSON" }
                onConflict: { type: string, enum: [rename, skip, overwrite], default: rename }
              required: [workspaceId, collection]
      responses:
        "201": 
          description: Imported
          content:
            application/json:
              schema:
                type: object
                properties:
                  collectionId: { type: string, format: uuid }
                  environmentId: { type: string, format: uuid, nullable: true }
                  notes: { type: array, items: { type: string } }

  /import/openapi:
    post:
      tags: [Import]
      summary: Import OpenAPI to new collection
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              properties:
                workspaceId: { type: string, format: uuid }
                openapi: { type: object, description: "OpenAPI 3.0/3.1 document" }
                collectionName: { type: string }
              required: [workspaceId, openapi]
      responses:
        "201": { $ref: "#/components/responses/CollectionItem" }

components:
  securitySchemes:
    bearerAuth:
      type: http
      scheme: bearer
      bearerFormat: JWT
    workspaceKey:
      type: apiKey
      in: header
      name: x-workspace-key
  schemas:
    ErrorResponse:
      type: object
      properties:
        error: { type: string }
        code: { type: string }
        details: { type: object, additionalProperties: true }
        requestId: { type: string }
      required: [error, code]

    Workspace:
      type: object
      properties:
        id: { type: string, format: uuid }
        name: { type: string }
        createdAt: { type: string, format: date-time }
        role: { type: string, enum: [owner, admin, editor, viewer] }
      required: [id, name]

    Collection:
      type: object
      properties:
        id: { type: string, format: uuid }
        workspaceId: { type: string, format: uuid }
        name: { type: string }
        version: { type: string, nullable: true }
        description: { type: string, nullable: true }
        requests: 
          type: array
          items: { $ref: "#/components/schemas/Request" }

    Request:
      type: object
      properties:
        id: { type: string, format: uuid }
        method: { type: string, enum: [GET, POST, PUT, PATCH, DELETE, OPTIONS, HEAD] }
        path: { type: string, description: "Path template e.g., /users/:id" }
        headers: { type: object, additionalProperties: { type: string } }
        body:
          oneOf:
            - type: object
            - type: string
            - type: "null"
        examples:
          type: array
          items: { $ref: "#/components/schemas/Example" }

    Example:
      type: object
      properties:
        id: { type: string, format: uuid }
        name: { type: string }
        status: { type: integer, default: 200 }
        headers: { type: object, additionalProperties: { type: string } }
        body: { type: string, description: "Template body" }
      required: [id, name, status]

    Environment:
      type: object
      properties:
        id: { type: string, format: uuid }
        workspaceId: { type: string, format: uuid }
        name: { type: string }
        variables: 
          type: array
          items: { $ref: "#/components/schemas/Variable" }

    Variable:
      type: object
      properties:
        key: { type: string }
        value: { type: string }
        secret: { type: boolean, default: false }

    Mock:
      type: object
      properties:
        id: { type: string, format: uuid }
        workspaceId: { type: string, format: uuid }
        collectionId: { type: string, format: uuid }
        collectionVersionTag: { type: string, nullable: true }
        environmentId: { type: string, format: uuid, nullable: true }
        name: { type: string }
        baseUrl: { type: string }
        visibility: { type: string, enum: [public, private], default: public }
        runtime: { $ref: "#/components/schemas/RuntimeSettings" }
        createdAt: { type: string, format: date-time }

    RuntimeSettings:
      type: object
      properties:
        latency:
          type: object
          properties:
            mode: { type: string, enum: [none, fixed, range], default: none }
            fixedMs: { type: integer, nullable: true }
            minMs: { type: integer, nullable: true }
            maxMs: { type: integer, nullable: true }
        errorInjection:
          type: object
          properties:
            mode: { type: string, enum: [none, ratio, force], default: none }
            ratio: { type: number, minimum: 0, maximum: 1, nullable: true }
            errorStatus: { type: integer, nullable: true }
        defaultExampleStrategy:
          type: string
          enum: [first, named, statusPreferred]
          default: first
        defaultExampleName: { type: string, nullable: true }
        statusPreferred: { type: integer, nullable: true }

    Route:
      type: object
      properties:
        id: { type: string, format: uuid }
        mockId: { type: string, format: uuid }
        method: { type: string }
        pathPattern: { type: string }
        priority: { type: integer, default: 0 }
        requiredHeaders:
          type: object
          additionalProperties:
            type: object
            properties:
              value: { type: string }
              regex: { type: boolean, default: false }
        bodyMatch:
          type: object
          properties:
            mode: { type: string, enum: [none, schema, contains, exact], default: none }
            schema: { type: object, nullable: true }
            contains: { type: string, nullable: true }
        defaultExampleId: { type: string, format: uuid, nullable: true }

    ApiKey:
      type: object
      properties:
        id: { type: string, format: uuid }
        mockId: { type: string, format: uuid }
        prefix: { type: string }
        hashedKey: { type: string }
        scopes: { type: array, items: { type: string } }
        lastUsedAt: { type: string, format: date-time, nullable: true }
        createdAt: { type: string, format: date-time }

    LogEntry:
      type: object
      properties:
        id: { type: string, format: uuid }
        mockId: { type: string, format: uuid }
        ts: { type: string, format: date-time }
        method: { type: string }
        path: { type: string }
        status: { type: integer }
        exampleId: { type: string, format: uuid, nullable: true }
        latencyMs: { type: integer }
        routeId: { type: string, format: uuid, nullable: true }
        error: { type: string, nullable: true }

    AnalyticsSummary:
      type: object
      properties:
        window: { type: string, enum: [1h, 24h, 7d, 30d], default: 24h }
        totalRequests: { type: integer }
        byStatus: { type: object, additionalProperties: { type: integer } }
        topRoutes: 
          type: array
          items:
            type: object
            properties:
              routeId: { type: string, format: uuid }
              count: { type: integer }
        p50LatencyMs: { type: number }
        p95LatencyMs: { type: number }
        errorRate: { type: number }

  requestBodies:
    WorkspaceCreate:
      required: true
      content:
        application/json:
          schema:
            type: object
            properties: { name: { type: string } }
            required: [name]
    WorkspaceUpdate:
      required: true
      content:
        application/json:
          schema:
            type: object
            properties: { name: { type: string } }

    CollectionCreate:
      required: true
      content:
        application/json:
          schema:
            type: object
            properties:
              workspaceId: { type: string, format: uuid }
              name: { type: string }
              description: { type: string, nullable: true }
              requests:
                type: array
                items: { $ref: "#/components/schemas/Request" }
            required: [workspaceId, name]
    CollectionUpdate:
      required: true
      content:
        application/json:
          schema:
            type: object
            properties:
              name: { type: string }
              description: { type: string, nullable: true }

    EnvironmentCreate:
      required: true
      content:
        application/json:
          schema:
            type: object
            properties:
              workspaceId: { type: string, format: uuid }
              name: { type: string }
              variables:
                type: array
                items: { $ref: "#/components/schemas/Variable" }
            required: [workspaceId, name]
    EnvironmentUpdate:
      required: true
      content:
        application/json:
          schema:
            type: object
            properties:
              name: { type: string }
              variables:
                type: array
                items: { $ref: "#/components/schemas/Variable" }

    MockCreate:
      required: true
      content:
        application/json:
          schema:
            type: object
            properties:
              workspaceId: { type: string, format: uuid }
              name: { type: string }
              visibility: { type: string, enum: [public, private], default: public }
              collectionId: { type: string, format: uuid, nullable: true }
              collectionVersionTag: { type: string, nullable: true }
              newCollection:
                type: object
                nullable: true
                properties:
                  name: { type: string }
                  requests:
                    type: array
                    items: { $ref: "#/components/schemas/Request" }
              environmentId: { type: string, format: uuid, nullable: true }
              runtime: { $ref: "#/components/schemas/RuntimeSettings" }
            oneOf:
              - required: [workspaceId, name, collectionId]
              - required: [workspaceId, name, newCollection]
    MockUpdate:
      required: true
      content:
        application/json:
          schema:
            type: object
            properties:
              name: { type: string }
              visibility: { type: string, enum: [public, private] }
              environmentId: { type: string, format: uuid, nullable: true }
              runtime: { $ref: "#/components/schemas/RuntimeSettings" }

    RuntimeSettingsUpdate:
      required: true
      content:
        application/json:
          schema:
            $ref: "#/components/schemas/RuntimeSettings"

    RouteCreate:
      required: true
      content:
        application/json:
          schema:
            allOf:
              - $ref: "#/components/schemas/Route"
            required: [method, pathPattern]
    RouteUpdate:
      required: true
      content:
        application/json:
          schema:
            $ref: "#/components/schemas/Route"

    ExampleCreate:
      required: true
      content:
        application/json:
          schema:
            allOf:
              - $ref: "#/components/schemas/Example"
            required: [name, status, body]
    ExampleUpdate:
      required: true
      content:
        application/json:
          schema:
            $ref: "#/components/schemas/Example"

    ApiKeyCreate:
      required: true
      content:
        application/json:
          schema:
            type: object
            properties:
              scopes: { type: array, items: { type: string }, default: ["runtime:read"] }
            additionalProperties: false

  responses:
    Error:
      description: Error
      content:
        application/json:
          schema: { $ref: "#/components/schemas/ErrorResponse" }

    WorkspaceList:
      description: Workspaces
      content:
        application/json:
          schema:
            type: array
            items: { $ref: "#/components/schemas/Workspace" }
    WorkspaceItem:
      description: Workspace
      content:
        application/json:
          schema: { $ref: "#/components/schemas/Workspace" }

    CollectionList:
      description: Collections
      content:
        application/json:
          schema:
            type: array
            items: { $ref: "#/components/schemas/Collection" }
    CollectionItem:
      description: Collection
      content:
        application/json:
          schema: { $ref: "#/components/schemas/Collection" }
    CollectionVersionItem:
      description: Collection version
      content:
        application/json:
          schema:
            type: object
            properties:
              tag: { type: string }
              createdAt: { type: string, format: date-time }

    EnvironmentList:
      description: Environments
      content:
        application/json:
          schema:
            type: array
            items: { $ref: "#/components/schemas/Environment" }
    EnvironmentItem:
      description: Environment
      content:
        application/json:
          schema: { $ref: "#/components/schemas/Environment" }

    MockList:
      description: Mocks
      content:
        application/json:
          schema:
            type: array
            items: { $ref: "#/components/schemas/Mock" }
    MockItem:
      description: Mock
      content:
        application/json:
          schema: { $ref: "#/components/schemas/Mock" }

    RuntimeSettings:
      description: Runtime settings
      content:
        application/json:
          schema: { $ref: "#/components/schemas/RuntimeSettings" }

    RouteList:
      description: Routes
      content:
        application/json:
          schema:
            type: array
            items: { $ref: "#/components/schemas/Route" }
    RouteItem:
      description: Route
      content:
        application/json:
          schema: { $ref: "#/components/schemas/Route" }

    ExampleList:
      description: Examples
      content:
        application/json:
          schema:
            type: array
            items: { $ref: "#/components/schemas/Example" }
    ExampleItem:
      description: Example
      content:
        application/json:
          schema: { $ref: "#/components/schemas/Example" }

    ApiKeyList:
      description: API keys
      content:
        application/json:
          schema:
            type: array
            items: { $ref: "#/components/schemas/ApiKey" }
    ApiKeyItem:
      description: API key
      content:
        application/json:
          schema:
            allOf:
              - $ref: "#/components/schemas/ApiKey"
              - type: object
                properties:
                  plaintext: { type: string, description: "Returned once on creation" }

    LogList:
      description: Logs
      content:
        application/json:
          schema:
            type: array
            items: { $ref: "#/components/schemas/LogEntry" }

    AnalyticsSummary:
      description: Analytics
      content:
        application/json:
          schema: { $ref: "#/components/schemas/AnalyticsSummary" }
```

Consistent Error Format
- ErrorResponse schema above; always include requestId header x-request-id for correlation
- Typical codes: 400, 401, 403, 404, 409, 422, 429, 500



## 12. Postman Compatibility (v2.1 and v2.0)

Feature mapping
- Collections: imported 1:1; folders map to groups with slash-delimited names preserved
- Requests: method, URL path, headers, and body mapped to Request and Route definitions
- Examples: Postman examples become Examples; example “name” preserved
- Environments: name and variables imported; secrets flagged by heuristic (key names like token, secret)
- Matching: Postman path variables {id} map to :id style parameters; wildcards added when Postman uses variable segments with “/*”
- Example selection: Our runtime supports x-mock-example header and example query param (Postman uses x-mock-response-name); both are accepted for compatibility
- Status override: Postman x-mock-response-code supported via x-mock-status header and status query param

Deviations (with rationale)
- Scripts (pre-request/tests): not executed; security and determinism concerns; we support environment variable interpolation and helpers instead
- Response time simulation: supports fixed and range; Postman fixed only; we provide enhancement
- Header/body strict matching: optional enhancement beyond Postman
- Runtime host naming: both subdomain and path-based supported; Postman primarily uses subdomain

Compatibility table

| Area | Postman | This platform | Status |
|---|---|---|---|
| Collection import | v2.1, v2.0 | v2.1, v2.0 | Parity |
| Environment import | Yes | Yes | Parity |
| Example selection by name | x-mock-response-name | x-mock-example (also accept x-mock-response-name) | Parity+ |
| Example selection by status | x-mock-response-code | x-mock-status (also accept Postman header) | Parity+ |
| Latency | Fixed | Fixed, Range | Enhanced |
| Visibility and keys | Private/public with keys | Same | Parity |
| Matching | Method + path | Method + path + optional strict headers/body | Enhanced |
| Scripts | JS pre/test | Not executed | Deviation |



## 13. Security, Tenancy, and Privacy

Multi-tenant Workspaces and RBAC
- Roles: owner, admin, editor, viewer
- Scope: workspace-level and resource-level policies
- Authorization: JWT bearer for user operations; per-mock API keys for runtime access to private mocks

Per-mock API Keys
- Format: prefix_publicPart.randomSuffix; only prefix stored alongside hash
- Rotatable; lastUsedAt tracking; scopes limited to runtime usage
- Header: x-api-key or query param api_key (query allowed only if configured per mock)

Visibility
- public: no key
- private: key required; IP allowlist optional

Rate Limiting and Quotas
- Redis-based token bucket with default workspace quotas and per-mock overrides
- HTTP 429 on exceed; headers: X-RateLimit-Limit, X-RateLimit-Remaining, Retry-After

Audit Logs
- Admin actions (RBAC changes, key management, visibility changes) recorded with actor, timestamp, resource

Data Retention
- Logs retained for 30 days by default; configurable per workspace; older logs aggregated to analytics only

Encryption
- In transit: TLS enforced at ingress
- At rest: Postgres encryption via disk or cloud KMS; hashed API keys using Argon2id

Secrets Handling
- Environment variables flagged as secret redacted in logs/analytics and UI
- Export flows optionally exclude secret values

CORS Controls
- API Gateway sets strict allowed origins; runtime endpoints allow all by default unless restricted per mock
- Disallow credentialed requests to runtime endpoints

Privacy
- PII and secrets redaction in logs using pattern detection (emails, tokens) with whitelist for safe headers



## 14. Observability and Operations

Logs
- Structured JSON logs with requestId, userId/method/path/status/latency, routeId/exampleId
- Separate audit logs channel

Metrics
- Prometheus:
  - request_total{mockId,status}
  - latency_seconds_bucket
  - match_misses_total{reason}
  - error_injection_total{mockId,status}
  - rate_limit_exceeded_total

Traces
- OpenTelemetry spans across ingress, gateway, runtime, storage

Dashboards
- Grafana: Overview (RPS, latency, error rate), Per-mock detail, Top routes, Rate limit breaches

Operational Runbook
- Incident: 5xx surge -> check gateway health, DB connections, Redis availability
- No matches -> verify collection import and route compile; check path parameters; enable debug=true to inspect
- Slow responses -> inspect latency settings and DB slow queries
- Key leakage -> revoke keys; rotate; search logs for lastUsedAt



## 15. Performance and Availability

Performance budgets
- P50 mock response (without latency injection): < 20 ms runtime compute
- P95 mock response: < 60 ms
- Route match candidate lookup: < 2 ms (Redis cache)
- Example template rendering: < 10 ms

Scalability expectations
- 10K concurrent mocks per cluster
- 100K RPS aggregate across mocks
- 1M stored examples
- 10GB log retention per workspace

Availability targets
- API: 99.9% uptime SLA (monthly)
- Mock runtime: 99.95% uptime SLA
- Recovery Time Objective (RTO): 2 hours
- Recovery Point Objective (RPO): 24 hours

Load distribution
- Horizontal scaling via Kubernetes HPA based on CPU/memory
- Mock runtime pods scale independently from API pods
- Redis cluster mode for > 100K RPS
- Read replicas for analytics queries



## 16. Sequence Diagram — Request Flow (inline SVG)

<svg role="img" aria-labelledby="seqTitle seqDesc" viewBox="0 0 1200 820">
  <title id="seqTitle">Mock Server Request Flow Sequence</title>
  <desc id="seqDesc">Shows client request through ingress, API gateway, mock runtime, matching engine, storage, and response</desc>
  <rect x="10" y="10" width="1180" height="800" fill="#fff" stroke="#ddd"/>

  <!-- Actors -->
  <rect x="40" y="40" width="120" height="40" fill="#eef6ff" stroke="#99c1ff"/>
  <text x="100" y="65" font-family="Arial" font-size="13" text-anchor="middle">Client</text>
  <line x1="100" y1="80" x2="100" y2="760" stroke="#ccc" stroke-dasharray="3,3"/>

  <rect x="200" y="40" width="120" height="40" fill="#fff7e6" stroke="#f3ba63"/>
  <text x="260" y="65" font-family="Arial" font-size="13" text-anchor="middle">Ingress</text>
  <line x1="260" y1="80" x2="260" y2="760" stroke="#ccc" stroke-dasharray="3,3"/>

  <rect x="360" y="40" width="120" height="40" fill="#fff7e6" stroke="#f3ba63"/>
  <text x="420" y="65" font-family="Arial" font-size="13" text-anchor="middle">API Gateway</text>
  <line x1="420" y1="80" x2="420" y2="760" stroke="#ccc" stroke-dasharray="3,3"/>

  <rect x="520" y="40" width="120" height="40" fill="#e6fff2" stroke="#76d39b"/>
  <text x="580" y="65" font-family="Arial" font-size="13" text-anchor="middle">Mock Runtime</text>
  <line x1="580" y1="80" x2="580" y2="760" stroke="#ccc" stroke-dasharray="3,3"/>

  <rect x="680" y="40" width="120" height="40" fill="#e6fff2" stroke="#76d39b"/>
  <text x="740" y="65" font-family="Arial" font-size="13" text-anchor="middle">Matching Engine</text>
  <line x1="740" y1="80" x2="740" y2="760" stroke="#ccc" stroke-dasharray="3,3"/>

  <rect x="840" y="40" width="120" height="40" fill="#f0e6ff" stroke="#b29bff"/>
  <text x="900" y="65" font-family="Arial" font-size="13" text-anchor="middle">Redis Cache</text>
  <line x1="900" y1="80" x2="900" y2="760" stroke="#ccc" stroke-dasharray="3,3"/>

  <rect x="1000" y="40" width="120" height="40" fill="#f0e6ff" stroke="#b29bff"/>
  <text x="1060" y="65" font-family="Arial" font-size="13" text-anchor="middle">PostgreSQL</text>
  <line x1="1060" y1="80" x2="1060" y2="760" stroke="#ccc" stroke-dasharray="3,3"/>

  <!-- Messages -->
  <line x1="100" y1="120" x2="260" y2="120" stroke="#333" marker-end="url(#seqarr)"/>
  <text x="180" y="115" font-family="Arial" font-size="11">GET /users/:id</text>

  <line x1="260" y1="160" x2="420" y2="160" stroke="#333" marker-end="url(#seqarr)"/>
  <text x="340" y="155" font-family="Arial" font-size="11">Route to mock</text>

  <line x1="420" y1="200" x2="580" y2="200" stroke="#333" marker-end="url(#seqarr)"/>
  <text x="500" y="195" font-family="Arial" font-size="11">Auth check</text>

  <line x1="580" y1="240" x2="740" y2="240" stroke="#333" marker-end="url(#seqarr)"/>
  <text x="660" y="235" font-family="Arial" font-size="11">Find match</text>

  <line x1="740" y1="280" x2="900" y2="280" stroke="#333" marker-end="url(#seqarr)"/>
  <text x="820" y="275" font-family="Arial" font-size="11">Check cache</text>

  <rect x="880" y="300" width="40" height="20" fill="#f9f9f9" stroke="#999"/>
  <text x="900" y="313" font-family="Arial" font-size="10" text-anchor="middle">miss</text>

  <line x1="900" y1="340" x2="1060" y2="340" stroke="#333" marker-end="url(#seqarr)"/>
  <text x="980" y="335" font-family="Arial" font-size="11">Load routes</text>

  <line x1="1060" y1="380" x2="900" y2="380" stroke="#333" stroke-dasharray="4,2" marker-end="url(#seqarr)"/>
  <text x="980" y="375" font-family="Arial" font-size="11">Routes data</text>

  <line x1="900" y1="420" x2="740" y2="420" stroke="#333" stroke-dasharray="4,2" marker-end="url(#seqarr)"/>
  <text x="820" y="415" font-family="Arial" font-size="11">Candidates</text>

  <rect x="720" y="440" width="40" height="20" fill="#f9f9f9" stroke="#999"/>
  <text x="740" y="453" font-family="Arial" font-size="10" text-anchor="middle">score</text>

  <line x1="740" y1="480" x2="1060" y2="480" stroke="#333" marker-end="url(#seqarr)"/>
  <text x="900" y="475" font-family="Arial" font-size="11">Get example</text>

  <line x1="1060" y1="520" x2="740" y2="520" stroke="#333" stroke-dasharray="4,2" marker-end="url(#seqarr)"/>
  <text x="900" y="515" font-family="Arial" font-size="11">Example body</text>

  <line x1="740" y1="560" x2="580" y2="560" stroke="#333" stroke-dasharray="4,2" marker-end="url(#seqarr)"/>
  <text x="660" y="555" font-family="Arial" font-size="11">Route + Example</text>

  <rect x="560" y="580" width="40" height="20" fill="#f9f9f9" stroke="#999"/>
  <text x="580" y="593" font-family="Arial" font-size="10" text-anchor="middle">template</text>

  <line x1="580" y1="620" x2="1060" y2="620" stroke="#333" marker-end="url(#seqarr)"/>
  <text x="820" y="615" font-family="Arial" font-size="11">Log request</text>

  <line x1="580" y1="660" x2="420" y2="660" stroke="#333" stroke-dasharray="4,2" marker-end="url(#seqarr)"/>
  <text x="500" y="655" font-family="Arial" font-size="11">Response</text>

  <line x1="420" y1="700" x2="260" y2="700" stroke="#333" stroke-dasharray="4,2" marker-end="url(#seqarr)"/>
  <text x="340" y="695" font-family="Arial" font-size="11">HTTP 200</text>

  <line x1="260" y1="740" x2="100" y2="740" stroke="#333" stroke-dasharray="4,2" marker-end="url(#seqarr)"/>
  <text x="180" y="735" font-family="Arial" font-size="11">JSON response</text>

  <defs>
    <marker id="seqarr" markerWidth="8" markerHeight="8" refX="8" refY="4" orient="auto">
      <path d="M0,0 L8,4 L0,8 z" fill="#333"></path>
    </marker>
  </defs>
</svg>



## 17. UI Wireframes (Mock 1, Mock 2, Mock 3) — inline SVGs

### Mock 1: Create Mock from Existing Collection

<svg role="img" aria-labelledby="mock1Title mock1Desc" viewBox="0 0 1200 900">
  <title id="mock1Title">Mock 1: Create from Existing Collection</title>
  <desc id="mock1Desc">UI for creating a mock server from an existing collection, selecting workspace, collection, environment, and configuration options</desc>
  <rect x="10" y="10" width="1180" height="880" fill="#f8f9fa" stroke="#dee2e6"/>
  
  <!-- Header -->
  <rect x="10" y="10" width="1180" height="60" fill="#343a40"/>
  <text x="30" y="45" font-family="Arial" font-size="20" fill="#fff">httprest.dev</text>
  <text x="1050" y="45" font-family="Arial" font-size="14" fill="#adb5bd">user@example.com</text>
  
  <!-- Breadcrumb -->
  <text x="30" y="100" font-family="Arial" font-size="14" fill="#6c757d">Workspace / Mock Servers / Create New</text>
  
  <!-- Title -->
  <text x="30" y="140" font-family="Arial" font-size="28" font-weight="bold">Create Mock Server from Collection</text>
  
  <!-- Form Section -->
  <rect x="30" y="170" width="800" height="650" fill="#fff" stroke="#dee2e6" rx="8"/>
  
  <!-- Workspace Select -->
  <text x="50" y="210" font-family="Arial" font-size="14" font-weight="bold">Workspace *</text>
  <rect x="50" y="220" width="740" height="40" fill="#fff" stroke="#ced4da" rx="4"/>
  <text x="60" y="245" font-family="Arial" font-size="14">My Team Workspace</text>
  <text x="760" y="245" font-family="Arial" font-size="14" fill="#6c757d">▼</text>
  
  <!-- Collection Select -->
  <text x="50" y="290" font-family="Arial" font-size="14" font-weight="bold">Collection *</text>
  <rect x="50" y="300" width="740" height="40" fill="#fff" stroke="#ced4da" rx="4"/>
  <text x="60" y="325" font-family="Arial" font-size="14">User Service API v2</text>
  <text x="760" y="325" font-family="Arial" font-size="14" fill="#6c757d">▼</text>
  
  <!-- Version Radio -->
  <text x="50" y="370" font-family="Arial" font-size="14" font-weight="bold">Version</text>
  <circle cx="60" cy="390" r="6" fill="#007bff" stroke="#007bff"/>
  <text x="80" y="395" font-family="Arial" font-size="14">Latest</text>
  <circle cx="200" cy="390" r="6" fill="#fff" stroke="#ced4da"/>
  <text x="220" y="395" font-family="Arial" font-size="14">Tagged version: </text>
  <rect x="340" y="375" width="200" height="30" fill="#f8f9fa" stroke="#ced4da" rx="4"/>
  
  <!-- Environment Select -->
  <text x="50" y="440" font-family="Arial" font-size="14" font-weight="bold">Environment (optional)</text>
  <rect x="50" y="450" width="740" height="40" fill="#fff" stroke="#ced4da" rx="4"/>
  <text x="60" y="475" font-family="Arial" font-size="14" fill="#6c757d">Select environment...</text>
  <text x="760" y="475" font-family="Arial" font-size="14" fill="#6c757d">▼</text>
  
  <!-- Request Matching -->
  <text x="50" y="520" font-family="Arial" font-size="14" font-weight="bold">Request Matching</text>
  <rect x="50" y="530" width="20" height="20" fill="#fff" stroke="#ced4da" rx="2"/>
  <text x="80" y="545" font-family="Arial" font-size="13">Enable strict header matching</text>
  <rect x="50" y="560" width="20" height="20" fill="#fff" stroke="#ced4da" rx="2"/>
  <text x="80" y="575" font-family="Arial" font-size="13">Enable body validation</text>
  
  <!-- Default Response -->
  <text x="50" y="610" font-family="Arial" font-size="14" font-weight="bold">Default Response</text>
  <text x="50" y="635" font-family="Arial" font-size="13">Strategy:</text>
  <rect x="120" y="620" width="200" height="30" fill="#fff" stroke="#ced4da" rx="4"/>
  <text x="130" y="640" font-family="Arial" font-size="13">First example</text>
  <text x="290" y="640" font-family="Arial" font-size="13" fill="#6c757d">▼</text>
  
  <text x="350" y="635" font-family="Arial" font-size="13">Latency (ms):</text>
  <rect x="450" y="620" width="100" height="30" fill="#fff" stroke="#ced4da" rx="4"/>
  <text x="460" y="640" font-family="Arial" font-size="13">0</text>
  
  <!-- Visibility -->
  <text x="50" y="680" font-family="Arial" font-size="14" font-weight="bold">Visibility</text>
  <circle cx="60" cy="700" r="6" fill="#007bff" stroke="#007bff"/>
  <text x="80" y="705" font-family="Arial" font-size="14">Public</text>
  <circle cx="200" cy="700" r="6" fill="#fff" stroke="#ced4da"/>
  <text x="220" y="705" font-family="Arial" font-size="14">Private (requires API key)</text>
  
  <!-- Buttons -->
  <rect x="50" y="750" width="120" height="40" fill="#007bff" rx="4"/>
  <text x="110" y="775" font-family="Arial" font-size="14" fill="#fff" text-anchor="middle">Create Mock</text>
  <rect x="190" y="750" width="100" height="40" fill="#fff" stroke="#6c757d" rx="4"/>
  <text x="240" y="775" font-family="Arial" font-size="14" fill="#6c757d" text-anchor="middle">Cancel</text>
  
  <!-- Right Panel -->
  <rect x="860" y="170" width="320" height="400" fill="#f8f9fa" stroke="#dee2e6" rx="8"/>
  <text x="880" y="200" font-family="Arial" font-size="16" font-weight="bold">Quick Help</text>
  <text x="880" y="230" font-family="Arial" font-size="13">• Mock servers respond to HTTP</text>
  <text x="880" y="250" font-family="Arial" font-size="13">  requests with example data</text>
  <text x="880" y="280" font-family="Arial" font-size="13">• Use environments to switch</text>
  <text x="880" y="300" font-family="Arial" font-size="13">  between different configs</text>
  <text x="880" y="330" font-family="Arial" font-size="13">• Private mocks require API keys</text>
  <text x="880" y="350" font-family="Arial" font-size="13">  for security</text>
  <text x="880" y="380" font-family="Arial" font-size="13">• Latency simulation helps test</text>
  <text x="880" y="400" font-family="Arial" font-size="13">  real-world conditions</text>
</svg>

### Mock 2: Create Mock with New Collection

<svg role="img" aria-labelledby="mock2Title mock2Desc" viewBox="0 0 1200 900">
  <title id="mock2Title">Mock 2: Create with New Collection</title>
  <desc id="mock2Desc">UI for creating a mock server while simultaneously creating a new collection, with OpenAPI import option</desc>
  <rect x="10" y="10" width="1180" height="880" fill="#f8f9fa" stroke="#dee2e6"/>
  
  <!-- Header -->
  <rect x="10" y="10" width="1180" height="60" fill="#343a40"/>
  <text x="30" y="45" font-family="Arial" font-size="20" fill="#fff">httprest.dev</text>
  
  <!-- Title -->
  <text x="30" y="100" font-family="Arial" font-size="14" fill="#6c757d">Workspace / Mock Servers / Create New</text>
  <text x="30" y="140" font-family="Arial" font-size="28" font-weight="bold">Create Mock Server with New Collection</text>
  
  <!-- Main Form -->
  <rect x="30" y="170" width="800" height="680" fill="#fff" stroke="#dee2e6" rx="8"/>
  
  <!-- Mock Name -->
  <text x="50" y="210" font-family="Arial" font-size="14" font-weight="bold">Mock Server Name *</text>
  <rect x="50" y="220" width="740" height="40" fill="#fff" stroke="#ced4da" rx="4"/>
  <text x="60" y="245" font-family="Arial" font-size="14">Product Catalog Mock</text>
  
  <!-- Collection Name -->
  <text x="50" y="290" font-family="Arial" font-size="14" font-weight="bold">New Collection Name *</text>
  <rect x="50" y="300" width="740" height="40" fill="#fff" stroke="#ced4da" rx="4"/>
  <text x="60" y="325" font-family="Arial" font-size="14">Product Catalog API</text>
  
  <!-- Import Option -->
  <text x="50" y="370" font-family="Arial" font-size="14" font-weight="bold">Import from OpenAPI (optional)</text>
  <rect x="50" y="380" width="740" height="80" fill="#f8f9fa" stroke="#ced4da" stroke-dasharray="4,4" rx="4"/>
  <text x="380" y="415" font-family="Arial" font-size="13" fill="#6c757d" text-anchor="middle">Drop OpenAPI file here or click to browse</text>
  <text x="380" y="435" font-family="Arial" font-size="11" fill="#adb5bd" text-anchor="middle">Supports OpenAPI 3.0, 3.1 (JSON/YAML)</text>
  
  <!-- Starter Endpoints -->
  <text x="50" y="490" font-family="Arial" font-size="14" font-weight="bold">Starter Endpoints</text>
  <rect x="50" y="500" width="740" height="200" fill="#f8f9fa" stroke="#dee2e6" rx="4"/>
  
  <!-- Endpoint List -->
  <rect x="60" y="510" width="720" height="40" fill="#fff" stroke="#dee2e6" rx="2"/>
  <text x="70" y="535" font-family="Arial" font-size="13" font-weight="bold" fill="#28a745">GET</text>
  <text x="120" y="535" font-family="Arial" font-size="13">/products</text>
  <text x="700" y="535" font-family="Arial" font-size="13" fill="#dc3545">✕</text>
  
  <rect x="60" y="560" width="720" height="40" fill="#fff" stroke="#dee2e6" rx="2"/>
  <text x="70" y="585" font-family="Arial" font-size="13" font-weight="bold" fill="#28a745">GET</text>
  <text x="120" y="585" font-family="Arial" font-size="13">/products/:id</text>
  <text x="700" y="585" font-family="Arial" font-size="13" fill="#dc3545">✕</text>
  
  <rect x="60" y="610" width="720" height="40" fill="#fff" stroke="#dee2e6" rx="2"/>
  <text x="70" y="635" font-family="Arial" font-size="13" font-weight="bold" fill="#ffc107">POST</text>
  <text x="120" y="635" font-family="Arial" font-size="13">/products</text>
  <text x="700" y="635" font-family="Arial" font-size="13" fill="#dc3545">✕</text>
  
  <!-- Add Endpoint Button -->
  <rect x="60" y="660" width="150" height="30" fill="#007bff" rx="4"/>
  <text x="135" y="680" font-family="Arial" font-size="13" fill="#fff" text-anchor="middle">+ Add Endpoint</text>
  
  <!-- Environment Variables -->
  <text x="50" y="730" font-family="Arial" font-size="14" font-weight="bold">Environment Variables</text>
  <rect x="50" y="740" width="350" height="30" fill="#fff" stroke="#ced4da" rx="4"/>
  <text x="60" y="760" font-family="Arial" font-size="13" fill="#6c757d">Variable name</text>
  <rect x="410" y="740" width="350" height="30" fill="#fff" stroke="#ced4da" rx="4"/>
  <text x="420" y="760" font-family="Arial" font-size="13" fill="#6c757d">Value</text>
  
  <!-- Create Button -->
  <rect x="50" y="800" width="150" height="40" fill="#007bff" rx="4"/>
  <text x="125" y="825" font-family="Arial" font-size="14" fill="#fff" text-anchor="middle">Create Mock</text>
  
  <!-- Right Panel -->
  <rect x="860" y="170" width="320" height="400" fill="#f8f9fa" stroke="#dee2e6" rx="8"/>
  <text x="880" y="200" font-family="Arial" font-size="16" font-weight="bold">Tips</text>
  <text x="880" y="230" font-family="Arial" font-size="13">• Import OpenAPI to auto-generate</text>
  <text x="880" y="250" font-family="Arial" font-size="13">  endpoints and examples</text>
  <text x="880" y="280" font-family="Arial" font-size="13">• Use path parameters like :id</text>
  <text x="880" y="300" font-family="Arial" font-size="13">  for dynamic routes</text>
  <text x="880" y="330" font-family="Arial" font-size="13">• Environment variables can be</text>
  <text x="880" y="350" font-family="Arial" font-size="13">  referenced in responses</text>
</svg>

### Mock 3: Mock Server Detail Page

<svg role="img" aria-labelledby="mock3Title mock3Desc" viewBox="0 0 1200 1100">
  <title id="mock3Title">Mock 3: Mock Server Detail Page</title>
  <desc id="mock3Desc">Mock server management page showing URL, settings, routes, examples, logs, and analytics</desc>
  <rect x="10" y="10" width="1180" height="1080" fill="#f8f9fa" stroke="#dee2e6"/>
  
  <!-- Header -->
  <rect x="10" y="10" width="1180" height="60" fill="#343a40"/>
  <text x="30" y="45" font-family="Arial" font-size="20" fill="#fff">httprest.dev</text>
  
  <!-- Title Bar -->
  <text x="30" y="100" font-family="Arial" font-size="14" fill="#6c757d">Workspace / Mock Servers / Product Catalog Mock</text>
  <text x="30" y="140" font-family="Arial" font-size="28" font-weight="bold">Product Catalog Mock</text>
  <rect x="1000" y="115" width="80" height="35" fill="#dc3545" rx="4"/>
  <text x="1040" y="138" font-family="Arial" font-size="13" fill="#fff" text-anchor="middle">Delete</text>
  <rect x="1090" y="115" width="80" height="35" fill="#007bff" rx="4"/>
  <text x="1130" y="138" font-family="Arial" font-size="13" fill="#fff" text-anchor="middle">Settings</text>
  
  <!-- URL Section -->
  <rect x="30" y="170" width="1140" height="100" fill="#fff" stroke="#dee2e6" rx="8"/>
  <text x="50" y="200" font-family="Arial" font-size="14" font-weight="bold">Mock Server URL</text>
  <rect x="50" y="210" width="800" height="40" fill="#f8f9fa" stroke="#ced4da" rx="4"/>
  <text x="60" y="235" font-family="Arial" font-size="14" font-family="monospace">https://pc-mock-7f8g9.mock.httprest.dev</text>
  <rect x="860" y="210" width="80" height="40" fill="#007bff" rx="4"/>
  <text x="900" y="235" font-family="Arial" font-size="13" fill="#fff" text-anchor="middle">Copy</text>
  <rect x="950" y="210" width="100" height="40" fill="#28a745" rx="4"/>
  <text x="1000" y="235" font-family="Arial" font-size="13" fill="#fff" text-anchor="middle">Try in Browser</text>
  
  <!-- Tabs -->
  <rect x="30" y="290" width="1140" height="50" fill="#fff" stroke="#dee2e6"/>
  <rect x="30" y="290" width="150" height="50" fill="#007bff"/>
  <text x="105" y="320" font-family="Arial" font-size="14" fill="#fff" text-anchor="middle">Routes</text>
  <rect x="180" y="290" width="150" height="50" fill="#fff"/>
  <text x="255" y="320" font-family="Arial" font-size="14" text-anchor="middle">Environment</text>
  <rect x="330" y="290" width="150" height="50" fill="#fff"/>
  <text x="405" y="320" font-family="Arial" font-size="14" text-anchor="middle">Logs</text>
  <rect x="480" y="290" width="150" height="50" fill="#fff"/>
  <text x="555" y="320" font-family="Arial" font-size="14" text-anchor="middle">Analytics</text>
  <rect x="630" y="290" width="150" height="50" fill="#fff"/>
  <text x="705" y="320" font-family="Arial" font-size="14" text-anchor="middle">API Keys</text>
  
  <!-- Routes Table -->
  <rect x="30" y="340" width="1140" height="500" fill="#fff" stroke="#dee2e6" rx="8"/>
  
  <!-- Search Bar -->
  <rect x="50" y="360" width="300" height="35" fill="#f8f9fa" stroke="#ced4da" rx="4"/>
  <text x="60" y="382" font-family="Arial" font-size="13" fill="#6c757d">Search routes...</text>
  <rect x="1020" y="360" width="130" height="35" fill="#007bff" rx="4"/>
  <text x="1085" y="382" font-family="Arial" font-size="13" fill="#fff" text-anchor="middle">+ Add Route</text>
  
  <!-- Table Header -->
  <rect x="50" y="410" width="1100" height="40" fill="#f8f9fa"/>
  <text x="60" y="435" font-family="Arial" font-size="13" font-weight="bold">Method</text>
  <text x="150" y="435" font-family="Arial" font-size="13" font-weight="bold">Path</text>
  <text x="500" y="435" font-family="Arial" font-size="13" font-weight="bold">Default Example</text>
  <text x="750" y="435" font-family="Arial" font-size="13" font-weight="bold">Status</text>
  <text x="900" y="435" font-family="Arial" font-size="13" font-weight="bold">Actions</text>
  
  <!-- Table Rows -->
  <rect x="50" y="450" width="1100" height="50" fill="#fff" stroke="#f8f9fa"/>
  <text x="60" y="480" font-family="Arial" font-size="13" font-weight="bold" fill="#28a745">GET</text>
  <text x="150" y="480" font-family="Arial" font-size="13">/products</text>
  <text x="500" y="480" font-family="Arial" font-size="13">Product List</text>
  <text x="750" y="480" font-family="Arial" font-size="13">200</text>
  <text x="900" y="480" font-family="Arial" font-size="13" fill="#007bff">Edit</text>
  <text x="950" y="480" font-family="Arial" font-size="13" fill="#007bff">Examples</text>
  <text x="1030" y="480" font-family="Arial" font-size="13" fill="#dc3545">Delete</text>
  
  <rect x="50" y="500" width="1100" height="50" fill="#fff" stroke="#f8f9fa"/>
  <text x="60" y="530" font-family="Arial" font-size="13" font-weight="bold" fill="#28a745">GET</text>
  <text x="150" y="530" font-family="Arial" font-size="13">/products/:id</text>
  <text x="500" y="530" font-family="Arial" font-size="13">Single Product</text>
  <text x="750" y="530" font-family="Arial" font-size="13">200</text>
  <text x="900" y="530" font-family="Arial" font-size="13" fill="#007bff">Edit</text>
  <text x="950" y="530" font-family="Arial" font-size="13" fill="#007bff">Examples</text>
  <text x="1030" y="530" font-family="Arial" font-size="13" fill="#dc3545">Delete</text>
  
  <rect x="50" y="550" width="1100" height="50" fill="#fff" stroke="#f8f9fa"/>
  <text x="60" y="580" font-family="Arial" font-size="13" font-weight="bold" fill="#ffc107">POST</text>
  <text x="150" y="580" font-family="Arial" font-size="13">/products</text>
  <text x="500" y="580" font-family="Arial" font-size="13">Created Product</text>
  <text x="750" y="580" font-family="Arial" font-size="13">201</text>
  <text x="900" y="580" font-family="Arial" font-size="13" fill="#007bff">Edit</text>
  <text x="950" y="580" font-family="Arial" font-size="13" fill="#007bff">Examples</text>
  <text x="1030" y="580" font-family="Arial" font-size="13" fill="#dc3545">Delete</text>
  
  <!-- Try Console -->
  <rect x="30" y="860" width="1140" height="200" fill="#fff" stroke="#dee2e6" rx="8"/>
  <text x="50" y="890" font-family="Arial" font-size="16" font-weight="bold">Try it</text>
  <rect x="50" y="905" width="600" height="35" fill="#f8f9fa" stroke="#ced4da" rx="4"/>
  <text x="60" y="927" font-family="Arial" font-size="13" font-family="monospace">GET /products?category=electronics</text>
  <rect x="660" y="905" width="80" height="35" fill="#007bff" rx="4"/>
  <text x="700" y="927" font-family="Arial" font-size="13" fill="#fff" text-anchor="middle">Send</text>
  
  <!-- Response Preview -->
  <rect x="50" y="950" width="1100" height="90" fill="#263238" rx="4"/>
  <text x="60" y="975" font-family="monospace" font-size="12" fill="#aed581">{</text>
  <text x="70" y="995" font-family="monospace" font-size="12" fill="#aed581">  "products": [</text>
  <text x="70" y="1015" font-family="monospace" font-size="12" fill="#aed581">    { "id": "p1", "name": "Laptop", "price": 999 }</text>
  <text x="70" y="1035" font-family="monospace" font-size="12" fill="#aed581">  ]</text>
</svg>



## 18. End-to-End Usage Instructions and UI Microcopy

### Getting Started

1. **Create your first mock**
   - Navigate to Mock Servers in your workspace
   - Choose "Create from Collection" or "Create with New Collection"
   - Configure matching rules and visibility
   - Copy your unique mock URL

2. **Test the mock**
   ```
   curl https://your-mock.mock.httprest.dev/products
   ```

3. **Customize responses**
   - Edit examples directly in the UI
   - Use environment variables: `{{ env.API_KEY }}`
   - Add dynamic helpers: `{{ uuid.v4 }}`, `{{ now.iso }}`

### UI Microcopy Examples

**Empty States**
- "No routes yet. Add your first endpoint to get started."
- "No logs available. Make a request to see activity."
- "Create your first mock server to start testing your APIs."

**Tooltips**
- Visibility: "Public mocks are accessible without authentication. Private mocks require an API key."
- Latency: "Simulate network delay in milliseconds. Use 0 for instant responses."
- Strict Matching: "When enabled, requests must match all specified headers exactly."

**Success Messages**
- "Mock server created! Your URL is ready to use."
- "Example updated. Changes are live immediately."
- "API key generated. Copy it now - it won't be shown again."

**Error Messages**
- "Collection not found. Please select a valid collection."
- "Invalid path pattern. Use :param for parameters or * for wildcards."
- "Rate limit exceeded. Please wait before making more requests."

**Confirmation Dialogs**
- Delete Mock: "This will permanently delete the mock server and all associated data. This action cannot be undone."
- Rotate Keys: "Existing API keys will be revoked. Applications using them will lose access."



## 19. cURL Examples

### Public Mock - Basic Request
```bash
# GET request to public mock
curl https://pc-mock-7f8g9.mock.httprest.dev/products

# With query parameters
curl https://pc-mock-7f8g9.mock.httprest.dev/products?category=electronics&limit=10
```

### Private Mock - With API Key
```bash
# Using header authentication
curl -H "x-api-key: msk_live_a1b2c3d4e5f6" \
     https://private-mock.mock.httprest.dev/users

# Using query parameter (if enabled)
curl https://private-mock.mock.httprest.dev/users?api_key=msk_live_a1b2c3d4e5f6
```

### Example Selection
```bash
# Select example by name
curl -H "x-mock-example: Empty Cart" \
     https://mock.httprest.dev/cart

# Select by status code
curl -H "x-mock-status: 404" \
     https://mock.httprest.dev/products/xyz

# Postman compatibility headers
curl -H "x-mock-response-name: Success Response" \
     https://mock.httprest.dev/orders
```

### Path Parameters
```bash
# Single parameter
curl https://mock.httprest.dev/users/123

# Multiple parameters
curl https://mock.httprest.dev/workspaces/abc/collections/xyz

# Wildcard paths
curl https://mock.httprest.dev/files/documents/2024/report.pdf
```

### POST with Body
```bash
curl -X POST \
     -H "Content-Type: application/json" \
     -d '{"name":"New Product","price":99.99}' \
     https://mock.httprest.dev/products
```

### Debug Mode
```bash
# Get matching details in response headers
curl -v https://mock.httprest.dev/products?debug=true

# Response includes:
# x-mock-info: {"routeId":"r123","exampleId":"e456","matchScore":9}
```

### Environment Variable Override
```bash
# Override environment variables per request
curl -H "x-mock-var-API_VERSION: v2" \
     -H "x-mock-var-REGION: us-west" \
     https://mock.httprest.dev/config
```

### Import Collection via API
```bash
curl -X POST \
     -H "Authorization: Bearer $JWT_TOKEN" \
     -H "Content-Type: application/json" \
     -d @postman_collection.json \
     https://api.httprest.dev/v1/import/postman
```



## 20. Acceptance Criteria and Test Plan

### Functional Acceptance Criteria

**Mock Creation**
- ✓ Can create mock from existing collection within 3 clicks
- ✓ Can create mock with new collection and add endpoints
- ✓ OpenAPI import creates routes and examples correctly
- ✓ Mock URL is generated and immediately accessible

**Request Matching**
- ✓ Exact path matches take precedence over parameters
- ✓ Path parameters extract values correctly
- ✓ Wildcards match remaining path segments
- ✓ Method matching works (GET, POST, etc.)
- ✓ Optional strict header/body matching can be toggled

**Response Generation**
- ✓ Returns correct example based on selection strategy
- ✓ Environment variables are substituted in response
- ✓ Dynamic helpers generate unique values
- ✓ Configured latency is applied
- ✓ Error injection works at specified ratios

**Security**
- ✓ Private mocks reject requests without valid API key
- ✓ Public mocks accessible without authentication
- ✓ API keys can be created, rotated, and revoked
- ✓ Rate limiting enforced per mock
- ✓ Workspace isolation prevents cross-tenant access

### Performance Test Plan

**Load Testing**
- Target: 1000 RPS per mock sustained for 1 hour
- Measure: P50, P95, P99 latencies
- Monitor: CPU, memory, database connections

**Stress Testing**
- Gradually increase load to find breaking point
- Test route matching with 1000+ routes per mock
- Verify graceful degradation under overload

**Endurance Testing**
- Run at 80% capacity for 24 hours
- Check for memory leaks, connection pool exhaustion
- Verify log rotation and cleanup

### Integration Test Plan

**Postman Import**
- Import collection v2.1 with 50+ requests
- Import collection v2.0 with nested folders
- Import environment with 20+ variables
- Verify path variable conversion ({id} → :id)
- Verify example preservation

**OpenAPI Import**
- Import OpenAPI 3.1 with 30+ operations
- Import OpenAPI 3.0 with examples
- Verify schema-based validation works
- Verify response examples are created

### Security Test Plan

**Authentication/Authorization**
- Attempt access to private mock without key (expect 401)
- Use expired/revoked key (expect 403)
- Try cross-workspace access (expect 403)
- Verify JWT expiration and refresh

**Input Validation**
- Test SQL injection in path parameters
- Test XXS in response templates
- Test path traversal in wildcard routes
- Verify size limits on request bodies

### User Acceptance Testing

**Usability Testing**
- Time to create first mock: target < 2 minutes
- Success rate for importing Postman collection: > 95%
- User can find and edit examples: > 90% success rate
- Error messages are clear and actionable

**Browser Compatibility**
- Chrome 90+, Firefox 88+, Safari 14+, Edge 90+
- Responsive design works on tablet/mobile
- Console functionality works across browsers

### Regression Test Suite

**Core Flows**
1. Create mock from collection
2. Create mock with new collection
3. Import Postman collection
4. Edit example response
5. View logs and analytics
6. Manage API keys
7. Update runtime settings

**Edge Cases**
- Empty collection
- Collection with 500+ endpoints
- Circular environment variable references
- Conflicting route patterns
- Maximum path depth (20 segments)



## 21. Risks, Trade-offs, and Alternatives

### Technical Risks

**Risk: Route Matching Performance**
- Impact: High - affects every request
- Likelihood: Medium with 100+ routes
- Mitigation: Redis cache for compiled routes; indexed lookups; route priority optimization
- Alternative: Pre-compile routes at deploy time vs runtime

**Risk: Template Injection Vulnerabilities**
- Impact: High - security breach potential
- Likelihood: Low with proper sanitization
- Mitigation: Sandboxed template execution; whitelist helpers only; no arbitrary code execution
- Alternative: Static responses only (loses flexibility)

**Risk: Database Bottleneck**
- Impact: Medium - affects scalability
- Likelihood: Medium at high scale
- Mitigation: Read replicas; connection pooling; caching layer
- Alternative: NoSQL for logs/analytics (adds complexity)

### Business Risks

**Risk: Postman Lock-in Perception**
- Impact: Medium - limits adoption
- Likelihood: Medium
- Mitigation: Support multiple formats (OpenAPI, Insomnia, Thunder Client)
- Alternative: Focus on native format with import/export

**Risk: Free Tier Abuse**
- Impact: Medium - resource costs
- Likelihood: High
- Mitigation: Aggressive rate limits; require authentication; usage quotas
- Alternative: No free tier (limits adoption)

### Trade-offs Made

**Performance vs Features**
- Chose: Deterministic matching over ML-based fuzzy matching
- Rationale: Predictability crucial for testing; performance at scale
- Alternative considered: Smart matching with fallback to deterministic

**Security vs Convenience**
- Chose: API keys for private mocks over OAuth/SAML
- Rationale: Simpler integration; suitable for mock use case
- Alternative considered: Full OAuth2 with scopes

**Compatibility vs Innovation**
- Chose: Postman header compatibility while adding our own
- Rationale: Easy migration path; gradual adoption
- Alternative considered: Clean break with new API

**Stateless vs Stateful**
- Chose: Stateless mocks (no request correlation)
- Rationale: Simpler scaling; predictable behavior
- Alternative considered: Stateful scenarios with request chaining

### Architectural Alternatives Considered

**Alternative 1: Serverless Functions**
- Each mock as a Lambda/Cloud Function
- Pros: Infinite scale; pay-per-use
- Cons: Cold starts; vendor lock-in; complex local dev
- Decision: Traditional containers for predictable performance

**Alternative 2: Service Mesh Integration**
- Mocks as Envoy filters or Istio virtual services
- Pros: Native cloud integration; advanced routing
- Cons: Kubernetes requirement; operational complexity
- Decision: Standalone service for broader compatibility

**Alternative 3: Edge Computing**
- Deploy mocks to CDN edge locations
- Pros: Global low latency; DDoS protection
- Cons: Limited compute; deployment complexity; cost
- Decision: Centralized with option for edge later

### Migration Strategy from Alternatives

**From Postman Mock Servers**
1. Export Postman collection and environment
2. One-click import maintaining all examples
3. Update base URL in consuming applications
4. Parallel run period with traffic splitting

**From Local JSON Server**
1. Convert db.json to collection format
2. Auto-generate routes from REST conventions
3. Import with example data preservation

**From Wiremock/Mountebank**
1. Convert mappings via transformation tool
2. Import request matchers and response templates
3. Migrate recording/playback separately

### Sunset Planning

**Deprecation Path**
- 6-month notice for breaking changes
- Migration tools and documentation
- Grandfather existing plans/pricing
- Export functionality remains available

**Data Portability**
- Full export in open formats (OpenAPI, Postman)
- Bulk download of logs and analytics
- No vendor lock-in for mock definitions

---

End of Mock Server Platform Architecture and Specification Document v1.0
## 22. UI Design System and Specifications

This section defines the production-grade UI design system and page-level specifications for the three primary flows:
- Mock 1: Create new mock server from existing collection
- Mock 2: Create new mock server with a new collection (with optional OpenAPI import)
- Mock 3: Mock server detail page

The goal is to make the UI implementation deterministic, accessible, and consistent across responsive breakpoints, with clear component contracts and interaction patterns.

### 22.1 Design Principles
- Clarity first: obvious labels, consistent patterns, helpful in-context guidance
- Predictability: same action = same outcome; destructive actions require confirmation
- Accessibility: keyboard-first navigation, high contrast, ARIA semantics, screen-reader friendly microcopy
- Performance: snappy perceived performance via optimistic UI, skeletons, and deferred loading of heavy widgets
- Composability: shared components with clear props, states, and events

### 22.2 Design Tokens

Colors
- Semantic palette (WCAG AA contrast on default backgrounds)
  - Background: #FFFFFF (light), #0B0F14 (dark)
  - Surface: #F8F9FA (light), #11161C (dark)
  - Border: #DEE2E6 (light), #1F2730 (dark)
  - Primary: #0D6EFD
  - Success: #28A745
  - Warning: #FFC107
  - Danger: #DC3545
  - Text-primary: #212529 (light), #E6EDF3 (dark)
  - Text-secondary: #6C757D (light), #9AA7B2 (dark)
  - Info-chip: #E7F1FF (text #0B5ED7)

Typography
- Family: Inter, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, Noto Sans, "Apple Color Emoji", "Segoe UI Emoji"
- Scale (rem):
  - h1 2.0; h2 1.5; h3 1.25; h4 1.125; body 1.0; small 0.875; micro 0.75
- Font weights: 700 bold; 600 semibold; 500 medium; 400 regular

Spacing
- 4px base scale: 0, 4, 8, 12, 16, 20, 24, 28, 32, 40, 48, 56, 64

Shape and elevation
- Radius: 4 (sm), 8 (md), 12 (lg)
- Shadows:
  - sm: 0 1px 2px rgba(0,0,0,0.06)
  - md: 0 4px 12px rgba(0,0,0,0.08)
  - lg: 0 12px 32px rgba(0,0,0,0.12)

Borders and dividers
- Border default: 1px solid #CED4DA (light), #263040 (dark)
- Focus ring: 1px outline + 2px halo: rgba(13,110,253,0.4)

Z-index layers
- Base: 0; Sticky headers: 10; Dropdowns: 1000; Modals: 1200; Toasts: 1400

Density
- Default density: comfortable; compact mode reduces paddings by 25%

### 22.3 Component Library Specifications

Buttons
- Types: Primary (filled), Secondary (outline), Tertiary (text), Destructive (danger)
- Sizes: sm (28h, 8px x padding), md (36h, 12px x), lg (44h, 16px x)
- States: default, hover (4% darker), active (pressed shadow), disabled (40% opacity, no shadow), loading (spinner at left)
- Icon support: leading/trailing icons, 16px size; maintain 8px gap

Inputs
- TextField: label, optional helper, error message; states: default/hover/focus/invalid/disabled
- Select/Combobox: searchable for >8 options; keyboard navigation; typeahead; virtualized menu for >200 items
- TextArea: auto-resize up to max 12 rows; monospace option for JSON bodies
- Checkbox: 12px check; indeterminate state; label clickable area extends across row
- Radio: grouped by fieldset and legend
- Switch: binary toggles; accessible with aria-checked; shows On/Off labels when space allows
- Dropzone: drag-and-drop area with browse action; accepts JSON/YAML; shows filename, size, parse status, and validation messages
- CodeEditor: JSON/YAML modes; schema-aware validation; format on save; theme follows app

Data table
- Columns: customizable, resizable; sticky header; sort per column; server-side filtering
- Row selection (optional); keyboard navigation
- Empty state with actions; skeleton rows while loading
- Pagination: 25/50/100 per page; infinite scroll optional in logs

Tabs
- Underline or pill variant; responsive overflow -> scroll; aria-controls relationship

Toasts and alerts
- Inline alerts for form-level issues; toast for background operations; screen-reader polite announcements

Modals and drawers
- Destructive actions require typed confirmation when irreversible; consistent sizing (sm 420px, md 600px, lg 840px)

Copyable blocks
- Input-with-copy for URLs and API keys; masked secrets with “show” toggle; “copied” feedback for 1.5s

Monospace blocks
- For cURL/code snippets; “copy” and “expand” actions

Skeletons and loading
- Use line skeletons for text; block skeletons for cards and tables; 300ms delay before showing skeleton to avoid jank

### 22.4 Accessibility Guidelines

- Contrast: minimum 4.5:1 for text on backgrounds; 3:1 for large text
- Keyboard: all interactive elements reachable via Tab; Escape closes modals; Enter submits primary action; Space toggles switches
- Focus: visible focus ring on all components; maintain logical order
- ARIA:
  - role="dialog" with aria-labelledby/aria-describedby for modals
  - aria-live="polite" for toasts
  - aria-expanded and aria-controls for dropdowns
- Labels: Every input has an explicit label; helper text via aria-describedby
- Table semantics: proper use of thead/tbody/th scope; row actions accessible via “More actions” button
- Form validation: inline error next to field + summary at top of form on submit
- Screen reader microcopy: concise, avoids redundancy; announce result of copy actions

### 22.5 Responsive Layout

Breakpoints
- sm ≤ 640px (mobile), md ≤ 768px (tablet), lg ≤ 1024px (laptop), xl ≤ 1280px (desktop)

Grid and containers
- Page container: max-width 1200px, 24px side padding on sm/md, 32px on lg/xl
- Two-column forms collapse to single-column below md; actions bar sticks to bottom on sm

Tables
- On sm/md: horizontal scroll for columns; “stacked” row layout option for logs on sm

Dialogs
- Full-screen drawer on sm; centered modal on md+

### 22.6 Microcopy and Validation

Field labels and help
- Visibility: “Public mocks are accessible without authentication. Private mocks require an API key.”
- Latency: “Simulate network delay in milliseconds.”
- Strict matching: “When enabled, requests must match required headers and/or body as configured.”

Validation messages
- Required: “This field is required.”
- Pattern: “Invalid path pattern. Use :param for parameters or * for wildcards.”
- Conflict: “A mock with this name already exists in this workspace.”
- Import errors: show file name, line/column if available, and up to 5 specific issues with “Show all” expander

Success and destructive confirmation
- Success create: “Mock server created. Your base URL is ready.”
- Destructive confirm: “Type DELETE to confirm.” Button disabled until match.

### 22.7 Page Specifications

#### Mock 1: Create from Existing Collection
Layout
- Single-page wizard with sections: Workspace, Collection, Version, Environment, Matching, Default Response, Visibility
- Right rail: Quick Help and secondary guidance

Interactions
- Workspace select filters available collections
- Version: Latest (default) or Tagged (dropdown populated from /collections/{id}/versions)
- Environment: optional; search-as-you-type
- Matching:
  - Strict headers toggle reveals key/value list with regex option per header
  - Body validation toggle reveals schema select (if imported) or attach schema JSON
- Default response:
  - Strategy select: First (default) | Named | Status Preferred
  - Show dependent fields (example name/status)
- Visibility: default Public; Private reveals key creation prompt after submit
- Create: validates, posts /mocks; redirect to detail page on 201 with toast

Empty and error states
- If no collections: CTA to “Create new collection” or “Import Postman/OpenAPI”
- If no environments: keep field optional with helper

#### Mock 2: Create with New Collection
Layout
- Name fields at top (Mock Name, Collection Name)
- OpenAPI Import Dropzone:
  - Accepts .json/.yaml; parse server-side; preview endpoints count; import summary of paths/methods/examples
- Starter Endpoints list:
  - Adds/removes endpoints inline
  - Quick template options (CRUD set)
- Environment Variables inline editor:
  - Key/value; “secret” checkbox; add row button

Interactions
- If OpenAPI provided: endpoints pre-populate; users can remove rows
- Validation ensures unique method+path per collection
- Create: posts /collections and /mocks in one request via MockCreate.newCollection

Empty and error states
- Invalid OpenAPI: show parse errors and allow retry; file persists in control
- Large OpenAPI: stream preview (first 100 endpoints) with “Load more”

#### Mock 3: Mock Server Detail
Layout
- Header: breadcrumb, title, Delete and Settings buttons
- URL card: base URL with copy + Try in Browser
- Tabs: Routes (default), Environment, Logs, Analytics, API Keys

Routes tab
- Search by method/path/example; filter by status codes
- Table columns: Method (pill), Path, Default Example (name), Status (default), Actions
- Row actions:
  - Edit route (opens drawer): method, path pattern, priority, required headers, body match, default example
  - Examples (opens side panel): list of examples; clicking opens editor
  - Delete (confirm modal)
- Add Route button: opens Create Route drawer

Examples editor
- Name, status, headers (key/value), response body editor
- Live preview with templating variables sample
- Validate JSON if content-type application/json

Try it console
- Method selector + path input; auto-complete paths from routes
- Query params builder; header editor (with presets for x-mock-example/status)
- Request body editor for POST/PUT/PATCH
- Send: shows response status/time, headers, and body (pretty-printed)
- Debug toggle: shows x-mock-info header content in a panel

Environment tab
- Current environment binding select; variable list with add/edit/remove
- Secret values masked; individual “show” toggle; “copy name” action

Logs tab
- Search bar supports filters: method:GET status:>=400 path:/products
- Time window selector: 1h, 24h, 7d, 30d
- Table with timestamp, method, path, status, latency, example name, routeId
- Click row to open details with request/response snapshot (redacted secrets)

Analytics tab
- Summary cards: total requests, error rate, p50/p95 latency
- Top routes list; status code distribution chart
- Download CSV and Export JSON buttons

API Keys tab
- List keys with prefix, createdAt, lastUsedAt, scopes
- Create key modal: scopes multiselect; copy-only-once warning; rotate key button
- Revoke action with confirm

### 22.8 Inline SVGs — UI Grid and Component Map

UI Grid (12-column desktop, responsive collapse)
<svg role="img" aria-labelledby="gridTitle gridDesc" viewBox="0 0 1200 200">
  <title id="gridTitle">UI Grid Layout</title>
  <desc id="gridDesc">Demonstrates a 12-column grid with 24px gutters and 32px container padding</desc>
  <rect x="0" y="0" width="1200" height="200" fill="#fff" stroke="#ddd"/>
  <rect x="16" y="24" width="1168" height="152" fill="#f8f9fa" stroke="#dee2e6" rx="8"/>
  <!-- 12 columns -->
  <g>
    <rect x="32" y="40" width="76" height="120" fill="#e7f1ff" stroke="#99c1ff"/>
    <rect x="132" y="40" width="76" height="120" fill="#e7f1ff" stroke="#99c1ff"/>
    <rect x="232" y="40" width="76" height="120" fill="#e7f1ff" stroke="#99c1ff"/>
    <rect x="332" y="40" width="76" height="120" fill="#e7f1ff" stroke="#99c1ff"/>
    <rect x="432" y="40" width="76" height="120" fill="#e7f1ff" stroke="#99c1ff"/>
    <rect x="532" y="40" width="76" height="120" fill="#e7f1ff" stroke="#99c1ff"/>
    <rect x="632" y="40" width="76" height="120" fill="#e7f1ff" stroke="#99c1ff"/>
    <rect x="732" y="40" width="76" height="120" fill="#e7f1ff" stroke="#99c1ff"/>
    <rect x="832" y="40" width="76" height="120" fill="#e7f1ff" stroke="#99c1ff"/>
    <rect x="932" y="40" width="76" height="120" fill="#e7f1ff" stroke="#99c1ff"/>
    <rect x="1032" y="40" width="76" height="120" fill="#e7f1ff" stroke="#99c1ff"/>
    <rect x="1132" y="40" width="76" height="120" fill="#e7f1ff" stroke="#99c1ff"/>
  </g>
  <text x="600" y="190" font-family="Arial" font-size="12" text-anchor="middle">12 columns, 24px gutters, 32px container padding</text>
</svg>

Mock 3 Component Map (annotated)
<svg role="img" aria-labelledby="compMapTitle compMapDesc" viewBox="0 0 1200 680">
  <title id="compMapTitle">Mock Detail Page Component Map</title>
  <desc id="compMapDesc">Annotates primary components of the mock detail page with numbered callouts</desc>
  <rect x="10" y="10" width="1180" height="660" fill="#fff" stroke="#ddd"/>
  <!-- Header -->
  <rect x="10" y="10" width="1180" height="60" fill="#343a40"/>
  <text x="30" y="45" font-family="Arial" font-size="18" fill="#fff">1. AppHeader</text>
  <!-- URL card -->
  <rect x="30" y="90" width="1140" height="90" fill="#f8f9fa" stroke="#dee2e6" rx="8"/>
  <text x="40" y="120" font-family="Arial" font-size="14">2. UrlCard (Copyable)</text>
  <!-- Tabs -->
  <rect x="30" y="190" width="1140" height="44" fill="#fff" stroke="#dee2e6"/>
  <text x="40" y="218" font-family="Arial" font-size="14">3. PageTabs</text>
  <!-- Routes Table -->
  <rect x="30" y="244" width="1140" height="280" fill="#fff" stroke="#dee2e6" rx="8"/>
  <text x="40" y="270" font-family="Arial" font-size="14">4. RouteTable</text>
  <!-- Try Console -->
  <rect x="30" y="540" width="1140" height="120" fill="#fff" stroke="#dee2e6" rx="8"/>
  <text x="40" y="566" font-family="Arial" font-size="14">5. TryConsole</text>
  <!-- Callouts -->
  <circle cx="20" cy="40" r="10" fill="#0d6efd"/><text x="20" y="44" fill="#fff" font-size="10" text-anchor="middle">1</text>
  <circle cx="20" cy="120" r="10" fill="#0d6efd"/><text x="20" y="124" fill="#fff" font-size="10" text-anchor="middle">2</text>
  <circle cx="20" cy="212" r="10" fill="#0d6efd"/><text x="20" y="216" fill="#fff" font-size="10" text-anchor="middle">3</text>
  <circle cx="20" cy="270" r="10" fill="#0d6efd"/><text x="20" y="274" fill="#fff" font-size="10" text-anchor="middle">4</text>
  <circle cx="20" cy="600" r="10" fill="#0d6efd"/><text x="20" y="604" fill="#fff" font-size="10" text-anchor="middle">5</text>
</svg>

### 22.9 Interaction Details and State Machines

Route form (Create/Edit)
- States:
  - idle -> editing -> validating -> submitting -> success|error
- Transitions:
  - validating: client-side checks (required, pattern)
  - submitting: POST/PATCH; optimistic update to table on success
- Error handling:
  - 409 ambiguous or conflict -> inline banner + highlight conflicting fields
  - 422 invalid schema -> field-level messages

Example editor
- Save is disabled until dirty; shows unsaved indicator
- Format JSON action validates and reformats; errors shown inline
- Preview renders with template helpers (example inputs provided)

Try console
- Path input has route auto-complete; shows placeholders for parameters
- When example name or status override headers are used, chips appear above the response and can be removed to clear override
- Debug mode flattens x-mock-info JSON in a collapsible panel

Logs
- Live tail mode: subscribes to new entries (debounced); pause/resume button
- Preserves filters in URL query params for shareable views

### 22.10 Internationalization and Localization

- All user-facing strings sourced from i18n dictionary keys
- Numbers and dates localized; timestamps displayed relative with tooltip absolute ISO
- RTL readiness for core layouts; avoid direction-dependent icons without mirroring

### 22.11 Theming and Dark Mode

- Auto-detect prefers-color-scheme with manual toggle
- Token pairs for dark mode:
  - Background/surface/border/text tokens switch to dark variants
- Code editor themes synchronized; charts use dark palettes

### 22.12 Performance Budgets (UI)

- First interaction within 100ms after page paint
- Routes tab render under 50ms for 100 rows (virtualized if >1000)
- Code editor lazy-loaded only when opening example or try console body editor
- Images and non-critical assets deferred; inline SVG icons

### 22.13 QA Checklist (UI)

- Keyboard path to create a mock, select version, and submit without mouse
- Focus not trapped; Escape closes modals/drawers
- Copy buttons announce success via aria-live
- Error states: simulate 401/403/404/409/422 on forms and verify messages
- Responsive layout: verify forms and tables across sm, md, lg, xl
- Screen reader pass for wireframe sections and key actions

### 22.14 Implementation Mapping

Component mapping (frontend)
- AppHeader
- Breadcrumbs
- PageTabs
- UrlCard
- SearchBar
- DataTable (RouteTable specialization)
- RouteFormDrawer
- ExampleListPanel
- ExampleEditor
- TryConsole
- EnvironmentEditor
- LogsTable
- AnalyticsCards and Charts
- ApiKeysPanel
- Dropzone
- CopyableInput
- Toast and Alert
- ConfirmModal

APIs used per tab
- Routes tab: GET/POST/PATCH/DELETE /mocks/{id}/routes, /examples subresources
- Try console: mock runtime base URL with debug toggle; no admin auth required for public
- Logs: GET /mocks/{id}/logs
- Analytics: GET /mocks/{id}/analytics
- API Keys: GET/POST/DELETE /mocks/{id}/keys
- Environment: GET/PATCH /environments and binding via /mocks/{id}