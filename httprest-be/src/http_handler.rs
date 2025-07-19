use lambda_http::{Body, Error, Request, Response, http::{HeaderMap, StatusCode}};
use reqwest::Client;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::time::Instant;


#[derive(Deserialize, Debug)]
struct ProxyRequest {
    method: String,
    url: String,
    headers: HashMap<String, String>,
    #[serde(default)]
    body: Option<String>,
}


#[derive(Serialize, Debug)]
struct ProxyResponse {
    status: u16,
    headers: HashMap<String, String>,
    body: String,
    size: usize,
    time: u128,
}

pub(crate) async fn function_handler(event: Request) -> Result<Response<Body>, Error> {
    let payload: ProxyRequest = match event.body() {
        Body::Text(text) => serde_json::from_str(text)?,
        _ => return Ok(Response::builder().status(400).body("Invalid request body".into()).unwrap()),
    };

    let client = Client::new();

    let start = Instant::now();

    let method = match payload.method.to_uppercase().as_str() {
        "GET" => reqwest::Method::GET,
        "POST" => reqwest::Method::POST,
        "PUT" => reqwest::Method::PUT,
        "DELETE" => reqwest::Method::DELETE,
        "PATCH" => reqwest::Method::PATCH,
        "OPTIONS" => reqwest::Method::OPTIONS,
        "HEAD" => reqwest::Method::HEAD,
        _ => return Ok(Response::builder().status(400).body("Invalid HTTP method".into()).unwrap()),
    };

    let mut request_builder = client.request(method, &payload.url);

    let mut headers = HeaderMap::new();
    for (key, value) in payload.headers {
        if let (Ok(header_name), Ok(header_value)) = (
            key.parse::<lambda_http::http::HeaderName>(),
            value.parse::<lambda_http::http::HeaderValue>(),
        ) {
            headers.insert(header_name, header_value);
        }
    }
    request_builder = request_builder.headers(headers);

    if let Some(body) = payload.body {
        request_builder = request_builder.body(body);
    }

    let response = match request_builder.send().await {
        Ok(res) => res,
        Err(e) => {
            eprintln!("Request to target failed: {}", e);
            let error_response = ProxyResponse {
                status: 502, // Bad Gateway
                headers: HashMap::new(),
                body: format!("Proxy request failed: {}", e),
                size: 0,
                time: start.elapsed().as_millis(),
            };
            let json_response = serde_json::to_string(&error_response)?;
            return Ok(Response::builder()
                .status(StatusCode::OK)
                .header("content-type", "application/json")
                .body(json_response.into())
                .unwrap());
        }
    };

    let duration = start.elapsed().as_millis();

    let status = response.status().as_u16();
    let response_headers = response
        .headers()
        .iter()
        .map(|(k, v)| (k.to_string(), v.to_str().unwrap_or("").to_string()))
        .collect();

    let body_bytes = match response.bytes().await {
        Ok(bytes) => bytes,
        Err(_) => return Ok(Response::builder().status(500).body("Failed to read response body".into()).unwrap()),
    };

    let body_string = String::from_utf8_lossy(&body_bytes).to_string();
    let body_size = body_bytes.len();

    let proxy_response = ProxyResponse {
        status,
        headers: response_headers,
        body: body_string,
        size: body_size,
        time: duration,
    };

    let json_response = serde_json::to_string(&proxy_response)?;

    let resp = Response::builder()
        .status(StatusCode::OK)
        .header("content-type", "application/json")
        .header("Access-Control-Allow-Origin", "*")
        .header("Access-Control-Allow-Methods", "POST, OPTIONS")
        .header("Access-Control-Allow-Headers", "Content-Type")
        .body(json_response.into())
        .map_err(Box::new)?;

    Ok(resp)
}