package com.expensetracker.controller;

import com.expensetracker.service.NominatimReverseGeocodingService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/location")
public class LocationController {

    private final NominatimReverseGeocodingService geocodingService;

    public LocationController(NominatimReverseGeocodingService geocodingService) {
        this.geocodingService = geocodingService;
    }

    @PostMapping("/reverse")
    public ResponseEntity<Map<String, String>> reverse(@RequestBody CoordinatesRequest coordinates) {
        if (coordinates == null || coordinates.latitude() == null || coordinates.longitude() == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "Latitude and longitude are required."));
        }
        try {
            return ResponseEntity.ok(Map.of("location",
                    geocodingService.reverseGeocode(coordinates.latitude(), coordinates.longitude())));
        } catch (IllegalArgumentException exception) {
            return ResponseEntity.badRequest().body(Map.of("error", exception.getMessage()));
        } catch (NominatimReverseGeocodingService.RateLimitException exception) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .body(Map.of("error", exception.getMessage()));
        } catch (NominatimReverseGeocodingService.NoPlaceFoundException exception) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", exception.getMessage()));
        } catch (NominatimReverseGeocodingService.GeocoderUnavailableException exception) {
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY).body(Map.of("error", exception.getMessage()));
        }
    }

    public record CoordinatesRequest(Double latitude, Double longitude) { }
}
