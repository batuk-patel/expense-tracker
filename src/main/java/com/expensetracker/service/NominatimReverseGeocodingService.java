package com.expensetracker.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.util.UriComponentsBuilder;

import java.net.URI;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class NominatimReverseGeocodingService {

    private static final long MIN_REQUEST_INTERVAL_NANOS = 1_000_000_000L;
    private static final long CACHE_TTL_MILLIS = 24 * 60 * 60 * 1000L;
    private static final int MAX_CACHE_ENTRIES = 256;

    private final ObjectMapper objectMapper;
    private final RestTemplate restTemplate;
    private final String nominatimUrl;
    private final String userAgent;
    private final Map<String, CachedLocation> cache = new LinkedHashMap<>(16, 0.75f, true);
    private long lastRequestNanos;

    public NominatimReverseGeocodingService(
            ObjectMapper objectMapper,
            @Value("${app.geocoding.nominatim-url}") String nominatimUrl,
            @Value("${app.geocoding.user-agent}") String userAgent) {
        this.objectMapper = objectMapper;
        this.nominatimUrl = nominatimUrl;
        this.userAgent = userAgent;

        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(3_000);
        requestFactory.setReadTimeout(5_000);
        this.restTemplate = new RestTemplate(requestFactory);
    }

    public String reverseGeocode(double latitude, double longitude) {
        validateCoordinates(latitude, longitude);

        double coarseLatitude = Math.round(latitude * 1_000d) / 1_000d;
        double coarseLongitude = Math.round(longitude * 1_000d) / 1_000d;
        String cacheKey = String.format(Locale.ROOT, "%.3f,%.3f", coarseLatitude, coarseLongitude);
        String cachedLocation = getCachedLocation(cacheKey);
        if (cachedLocation != null) {
            return cachedLocation;
        }

        enforceRequestInterval();
        URI uri = UriComponentsBuilder.fromUriString(nominatimUrl)
                .queryParam("format", "jsonv2")
                .queryParam("lat", coarseLatitude)
                .queryParam("lon", coarseLongitude)
                .queryParam("zoom", 14)
                .queryParam("addressdetails", 1)
                .build()
                .encode()
                .toUri();

        HttpHeaders headers = new HttpHeaders();
        headers.set(HttpHeaders.USER_AGENT, userAgent);
        headers.setAccept(List.of(MediaType.APPLICATION_JSON));

        try {
            ResponseEntity<String> response = restTemplate.exchange(
                    uri, HttpMethod.GET, new HttpEntity<>(headers), String.class);
            String body = response.getBody();
            if (body == null || body.isBlank()) {
                throw new GeocoderUnavailableException("The location service returned an empty response.");
            }

            String location = extractLocality(objectMapper.readTree(body));
            if (location == null) {
                throw new NoPlaceFoundException("No nearby place name was found.");
            }
            cacheLocation(cacheKey, location);
            return location;
        } catch (RestClientException | JsonProcessingException exception) {
            throw new GeocoderUnavailableException("The location service is unavailable.", exception);
        }
    }

    static String extractLocality(JsonNode result) {
        JsonNode address = result.path("address");
        String area = firstNonBlank(address, "neighbourhood", "suburb", "quarter", "city_district");
        String locality = firstNonBlank(address, "city", "town", "village", "municipality", "county");

        if (area != null && locality != null && !area.equalsIgnoreCase(locality)) {
            return area + ", " + locality;
        }
        if (area != null) {
            return area;
        }
        return locality;
    }

    private static String firstNonBlank(JsonNode node, String... names) {
        for (String name : names) {
            String value = node.path(name).asText().trim();
            if (!value.isEmpty()) {
                return value;
            }
        }
        return null;
    }

    private static void validateCoordinates(double latitude, double longitude) {
        if (!Double.isFinite(latitude) || latitude < -90 || latitude > 90) {
            throw new IllegalArgumentException("Latitude must be between -90 and 90.");
        }
        if (!Double.isFinite(longitude) || longitude < -180 || longitude > 180) {
            throw new IllegalArgumentException("Longitude must be between -180 and 180.");
        }
    }

    private synchronized void enforceRequestInterval() {
        long now = System.nanoTime();
        if (lastRequestNanos != 0 && now - lastRequestNanos < MIN_REQUEST_INTERVAL_NANOS) {
            throw new RateLimitException("Please wait briefly before requesting another location.");
        }
        lastRequestNanos = now;
    }

    private String getCachedLocation(String key) {
        synchronized (cache) {
            CachedLocation cached = cache.get(key);
            if (cached == null) {
                return null;
            }
            if (cached.expiresAtMillis() <= System.currentTimeMillis()) {
                cache.remove(key);
                return null;
            }
            return cached.location();
        }
    }

    private void cacheLocation(String key, String location) {
        synchronized (cache) {
            if (cache.size() >= MAX_CACHE_ENTRIES && !cache.containsKey(key)) {
                Iterator<String> oldestKey = cache.keySet().iterator();
                if (oldestKey.hasNext()) {
                    oldestKey.next();
                    oldestKey.remove();
                }
            }
            cache.put(key, new CachedLocation(location, System.currentTimeMillis() + CACHE_TTL_MILLIS));
        }
    }

    private record CachedLocation(String location, long expiresAtMillis) { }

    public static class RateLimitException extends RuntimeException {
        public RateLimitException(String message) {
            super(message);
        }
    }

    public static class NoPlaceFoundException extends RuntimeException {
        public NoPlaceFoundException(String message) {
            super(message);
        }
    }

    public static class GeocoderUnavailableException extends RuntimeException {
        public GeocoderUnavailableException(String message) {
            super(message);
        }

        public GeocoderUnavailableException(String message, Throwable cause) {
            super(message, cause);
        }
    }
}
