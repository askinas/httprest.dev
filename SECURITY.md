# Security Analysis of httprest.dev Backend

This document identifies potential security vulnerabilities in the `httprest.dev` backend code, specifically within the `backend/src/main.rs` file, and proposes detailed mitigations for each.

## 1. Server-Side Request Forgery (SSRF)

### Vulnerability Explanation
The `proxy_handler` function takes a `url` parameter directly from the incoming `ProxyRequest` payload and uses it to make an outgoing request via `reqwest::Client`. There are no validation or sanitization checks on this `url`. An attacker could provide an internal IP address (e.g., `127.0.0.1`, `192.168.1.1`), a local file path (e.g., `file:///etc/passwd`), or other sensitive internal resources as the `url`. The server would then attempt to fetch these resources, and if successful, the response body and headers would be returned to the attacker through the `ProxyResponse`. This could lead to:

*   **Access to internal systems:** An attacker could scan internal networks, access administrative interfaces, or interact with services not exposed to the public internet.
*   **Access to local files:** If the server has file system access, an attacker could read sensitive files.
*   **Port scanning:** An attacker could use the proxy to scan for open ports on internal or external servers.
*   **Bypassing firewalls/network segmentation:** The proxy acts as a bridge, allowing attackers to bypass network restrictions.

### Mitigation
To mitigate SSRF, the `url` provided by the client must be strictly validated.

1.  **Whitelist-based URL Validation:**
    *   **Preferred Method:** Instead of blacklisting, which is prone to bypasses, maintain a whitelist of allowed domains or IP ranges that the proxy is permitted to access.
2.  **Blacklist-based URL Validation (Less Secure):**
    *   **Prohibit Private IP Ranges:** Check if the parsed IP address of the `url` falls within private IP ranges (e.g., `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `127.0.0.0/8`).
    *   **Prohibit `file://` scheme:** Disallow `file://` and other potentially dangerous schemes.
    *   **Resolve Hostname to IP:** Before making the request, resolve the hostname to an IP address and then check if that IP address is a private or internal IP.

### Proposed Code Changes
```rust
use url::Url;
use std::net::IpAddr;

async fn validate_url(url_str: &str) -> Result<Url, &'static str> {
    let url = Url::parse(url_str).map_err(|_| "Invalid URL format")?;

    if url.scheme() != "http" && url.scheme() != "https" {
        return Err("URL scheme must be http or https");
    }

    if let Some(host) = url.host() {
        let addrs = tokio::net::lookup_host((host.to_string(), url.port().unwrap_or(80))).await.map_err(|_| "Failed to resolve host")?;
        for addr in addrs {
            let ip = addr.ip();
            if ip.is_loopback() || ip.is_private() {
                return Err("Access to private or loopback IP addresses is forbidden");
            }
        }
    } else {
        return Err("URL has no host");
    }

    Ok(url)
}
```

## 2. Unrestricted Cross-Origin Resource Sharing (CORS)

### Vulnerability Explanation
The CORS configuration `allow_origin(Any)` explicitly permits requests from *any* origin. In a production environment, this is a security risk, as any malicious website could make requests to the proxy and read the responses, potentially exploiting a user's session if the proxy forwards authentication details.

### Mitigation
The CORS policy should be as restrictive as possible, allowing only trusted origins.

1.  **Specify Allowed Origins:** Instead of `Any`, specify the exact domains that are allowed to make requests to your proxy (e.g., your frontend's domain).
2.  **Limit Allowed Methods and Headers:** Ensure that only the necessary HTTP methods and headers are allowed.

### Proposed Code Changes
```rust
use tower_http::cors::{CorsLayer, Origin};
use http::header::{ACCEPT, AUTHORIZATION, CONTENT_TYPE};
use http::Method;

// In production, replace with your actual frontend domains
let allowed_origins = Origin::list(vec![
    "https://your-frontend.com".parse().unwrap(),
]);

let cors = CorsLayer::new()
    .allow_origin(allowed_origins)
    .allow_methods([Method::POST])
    .allow_headers([CONTENT_TYPE, AUTHORIZATION, ACCEPT]);
```

## 3. Arbitrary Header Forwarding/Manipulation

### Vulnerability Explanation
The proxy directly forwards all client-supplied headers without filtering. This can lead to overwriting critical headers, leaking sensitive internal headers to external services, or causing unintended behavior with hop-by-hop headers (`Connection`, `Keep-Alive`, etc.) which should not be forwarded.

### Mitigation
Implement a robust header filtering strategy. Maintain a blacklist of headers that should never be forwarded. This list should include hop-by-hop headers and any other headers deemed sensitive.

### Proposed Code Changes
```rust
use std::collections::HashSet;
use axum::http::HeaderMap;

let blacklisted_headers: HashSet<&str> = [
    "connection", "keep-alive", "proxy-authenticate", "proxy-authorization",
    "te", "trailers", "transfer-encoding", "upgrade", "host", "cookie", "authorization"
].iter().cloned().collect();

let mut forwarded_headers = HeaderMap::new();
for (key, value) in payload.headers {
    if !blacklisted_headers.contains(key.to_lowercase().as_str()) {
        if let (Ok(header_name), Ok(header_value)) = (
            key.parse(),
            value.parse(),
        ) {
            forwarded_headers.insert(header_name, header_value);
        }
    }
}
// Use forwarded_headers in the reqwest builder
```

## 4. Denial of Service (DoS) via Large Bodies/Headers

### Vulnerability Explanation
Without explicit size limits on the incoming JSON payload, an attacker could send extremely large requests, leading to memory exhaustion or CPU overload on the server. A large request body or a high number of headers could consume significant resources.

### Mitigation
Implement size limits and timeouts.

1.  **Limit Incoming Payload Size:** Use Axum's `DefaultBodyLimit` layer to enforce a maximum size for the incoming request body.
2.  **Timeouts:** Configure timeouts on the `reqwest` client to prevent the proxy from hanging on slow or unresponsive external services.

### Proposed Code Changes
```rust
use axum::extract::DefaultBodyLimit;
use axum::Router;
use std::time::Duration;
use reqwest::Client;

const MAX_PAYLOAD_SIZE: usize = 1024 * 1024; // 1 MB

let app = Router::new()
    .route("/proxy", post(proxy_handler))
    .layer(DefaultBodyLimit::max(MAX_PAYLOAD_SIZE));

let client = Client::builder()
    .timeout(Duration::from_secs(30))
    .build()
    .unwrap();
```

## 5. Information Disclosure in Error Handling

### Vulnerability Explanation
The current error handling for a failed `reqwest` client call formats the raw error message and sends it back to the client. This can leak sensitive details about the internal network, server configuration, or software versions, which is valuable information for an attacker.

### Mitigation
Return a generic error message to the client and log the detailed error server-side for debugging.

### Proposed Code Changes
```rust
// Inside the Err arm of the request_builder.send().await match
Err(e) => {
    // Log the detailed error for internal review
    eprintln!("Proxy request to target failed: {}", e);

    // Create a generic error response for the client
    let error_response = ProxyResponse {
        status: 502, // Bad Gateway
        headers: HashMap::new(),
        body: "The proxy failed to handle the request.".to_string(),
        size: 0,
        time: start.elapsed().as_millis(),
    };
    return Ok(Json(error_response));
}
```

## 6. Ambiguous URL Parsing/Interpretation

### Vulnerability Explanation
Relying solely on the HTTP client's URL parsing without explicit validation can be risky. Different libraries might interpret ambiguous URLs differently, potentially allowing an attacker to bypass security controls like SSRF protection.

### Mitigation
Use a dedicated, well-vetted URL parsing library to canonicalize and validate the URL *before* performing any security checks. All security decisions must be based on this consistent and unambiguous interpretation. The SSRF mitigation already addresses this by using the `url` crate. The key is to perform all checks on the parsed `Url` object.

### Proposed Code Changes
The logic proposed for the SSRF mitigation is the correct approach here. By parsing the URL with the `url` crate first and then performing checks on the parsed components (scheme, host, IP address), this vulnerability is effectively mitigated.