package com.expensetracker.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;

class NominatimReverseGeocodingServiceTest {

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Test
    void extractsNeighborhoodAndCityAsAConcisePlaceName() throws Exception {
        var result = objectMapper.readTree("""
                {
                  "address": {
                    "neighbourhood": "Sector 18",
                    "city": "Noida",
                    "road": "A long road name"
                  }
                }
                """);

        assertEquals("Sector 18, Noida", NominatimReverseGeocodingService.extractLocality(result));
    }

    @Test
    void usesAvailableLocalityWhenNeighborhoodIsMissing() throws Exception {
        var result = objectMapper.readTree("""
                {
                  "address": {
                    "village": "Dankaur"
                  }
                }
                """);

        assertEquals("Dankaur", NominatimReverseGeocodingService.extractLocality(result));
    }

    @Test
    void doesNotReturnAPlaceNameWhenNoLocalityIsAvailable() throws Exception {
        var result = objectMapper.readTree("""
                {
                  "address": {
                    "road": "A long road name",
                    "postcode": "201301"
                  }
                }
                """);

        assertNull(NominatimReverseGeocodingService.extractLocality(result));
    }

    @Test
    void rejectsCoordinatesOutsideValidRangesBeforeLookingThemUp() {
        var service = new NominatimReverseGeocodingService(
                objectMapper, "https://nominatim.openstreetmap.org/reverse", "ExpenseTracker/test");

        assertThrows(IllegalArgumentException.class, () -> service.reverseGeocode(91, 0));
        assertThrows(IllegalArgumentException.class, () -> service.reverseGeocode(0, Double.NaN));
    }
}
