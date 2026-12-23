package ia.athene;

import java.util.UUID;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@SpringBootApplication
public class BookingApp {
    public static void main(String[] args) {
        SpringApplication.run(BookingApp.class, args);
    }
}

@RestController
class Reservations {
    record Booking(UUID bookingId, long eventId) {}
    record Problem(String code) {}
    private final JdbcTemplate db;

    Reservations(JdbcTemplate db) {
        this.db = db;
    }

    @PostMapping("/events/{eventId}/bookings")
    @Transactional
    public ResponseEntity<?> book(@PathVariable long eventId,
                                  @RequestHeader(value="Idempotency-Key", required=false) String key) {
        if (key == null || !key.matches("(?i)[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}")) {
            return ResponseEntity.badRequest().body(new Problem("INVALID_KEY"));
        }
        UUID request = UUID.fromString(key);
        // Only requests for this event wait. Check retries after acquiring the lock.
        var seats = db.queryForList("SELECT remaining FROM events WHERE id=? FOR UPDATE", Integer.class, eventId);
        if (seats.isEmpty()) return ResponseEntity.status(404).body(new Problem("EVENT_NOT_FOUND"));

        var existing = db.queryForList("SELECT id FROM bookings WHERE event_id=? AND request_key=?",
                                       UUID.class, eventId, request);
        if (!existing.isEmpty()) return ResponseEntity.ok(new Booking(existing.getFirst(), eventId));
        if (seats.getFirst() == 0) return ResponseEntity.status(409).body(new Problem("SOLD_OUT"));

        UUID id = UUID.randomUUID();
        db.update("UPDATE events SET remaining=remaining-1 WHERE id=?", eventId);
        db.update("INSERT INTO bookings(id,event_id,request_key) VALUES (?,?,?)", id, eventId, request);
        db.update("INSERT INTO booking_outbox(booking_id) VALUES (?)", id);
        return ResponseEntity.status(201).body(new Booking(id, eventId));
    }
}
