use axum::{
    http::{HeaderMap, Method, StatusCode},
    routing::post,
    Json, Router,
};
use reqwest::Client;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::net::SocketAddr;
use std::time::Instant;
use tower_http::cors::{Any, CorsLayer};

/// The main entry point for the application.
#[tokio::main]
async fn main() {
    // Define a permissive CORS layer to allow requests from our Vue frontend.
    let cors = CorsLayer::new()
        .allow_methods([Method::POST]) // Only allow POST for the proxy endpoint
        .allow_origin(Any) // In production, you might want to restrict this to your frontend's domain.
        .allow_headers(Any);

    // Build our application router.
    let app = Router::new()
        .route("/proxy", post(proxy_handler))
        .layer(cors);

    // Define the address and port to run the server on.
    let addr = SocketAddr::from(([127, 0, 0, 1], 8000));
    println!("CORS proxy listening on http://{}", addr);

    // Run the server.
    let listener = tokio::net::TcpListener::bind(addr).await.unwrap();
    axum::serve(listener, app).await.unwrap();
}

/// The request structure sent from the Vue frontend.
#[derive(Deserialize, Debug)]
struct ProxyRequest {
    method: String,
    url: String,
    headers: HashMap<String, String>,
    #[serde(default)] // Allows the body to be optional
    body: Option<String>,
}

/// The response structure sent back to the Vue frontend.
#[derive(Serialize, Debug)]
struct ProxyResponse {
    status: u16,
    headers: HashMap<String, String>,
    body: String,
    size: usize,
    time: u128,
}

/// Handles the proxy request. It receives a request description,
/// executes it, and returns the full response.
async fn proxy_handler(Json(payload): Json<ProxyRequest>) -> Result<Json<ProxyResponse>, StatusCode> {
    // Create a reqwest client. It's good practice to reuse the client.
    let client = Client::new();

    // Start timing the request.
    let start = Instant::now();

    // Convert the method string from the payload to a reqwest::Method.
    let method = match payload.method.to_uppercase().as_str() {
        "GET" => reqwest::Method::GET,
        "POST" => reqwest::Method::POST,
        "PUT" => reqwest::Method::PUT,
        "DELETE" => reqwest::Method::DELETE,
        "PATCH" => reqwest::Method::PATCH,
        "OPTIONS" => reqwest::Method::OPTIONS,
        "HEAD" => reqwest::Method::HEAD,
        _ => return Err(StatusCode::BAD_REQUEST), // Invalid HTTP method
    };

    // Build the request.
    let mut request_builder = client.request(method, &payload.url);

    // Add headers from the payload.
    let mut headers = HeaderMap::new();
    for (key, value) in payload.headers {
        if let (Ok(header_name), Ok(header_value)) = (
            key.parse::<axum::http::HeaderName>(),
            value.parse::<axum::http::HeaderValue>(),
        ) {
            headers.insert(header_name, header_value);
        }
    }
    request_builder = request_builder.headers(headers);

    // Add the body if it exists.
    if let Some(body) = payload.body {
        request_builder = request_builder.body(body);
    }

    // Send the request and handle potential errors.
    let response = match request_builder.send().await {
        Ok(res) => res,
        Err(e) => {
            // If the request fails (e.g., DNS error, connection refused),
            // create a custom error response.
            eprintln!("Request to target failed: {}", e);
            let error_response = ProxyResponse {
                status: 502, // Bad Gateway
                headers: HashMap::new(),
                body: format!("Proxy request failed: {}", e),
                size: 0,
                time: start.elapsed().as_millis(),
            };
            return Ok(Json(error_response));
        }
    };

    // Stop timing the request.
    let duration = start.elapsed().as_millis();

    // Extract status and headers from the response.
    let status = response.status().as_u16();
    let response_headers = response
        .headers()
        .iter()
        .map(|(k, v)| (k.to_string(), v.to_str().unwrap_or("").to_string()))
        .collect();

    // Read the response body as text.
    // Using `bytes` first and then `from_utf8_lossy` is safer for non-UTF8 responses.
    let body_bytes = match response.bytes().await {
        Ok(bytes) => bytes,
        Err(_) => return Err(StatusCode::INTERNAL_SERVER_ERROR),
    };

    let body_string = String::from_utf8_lossy(&body_bytes).to_string();
    let body_size = body_bytes.len();

    // Construct the final response to send back to the frontend.
    let proxy_response = ProxyResponse {
        status,
        headers: response_headers,
        body: body_string,
        size: body_size,
        time: duration,
    };

    Ok(Json(proxy_response))
}