package ia.athene;

import com.fasterxml.jackson.databind.*;
import com.networknt.schema.*;
import io.restassured.response.Response;
import java.util.UUID;
import java.util.concurrent.*;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;

import static io.restassured.RestAssured.given;
import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment=SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(LocalBooking.class)
class BookingTest {
    @LocalServerPort int port;
    @Autowired JdbcTemplate db;
    @Autowired ObjectMapper mapper;
    JsonNode contract;

    @BeforeEach void reset() throws Exception {
        db.update("DELETE FROM bookings");
        db.update("UPDATE events SET remaining=1 WHERE id=1");
        contract = mapper.readTree(given().port(port).get("/openapi.json").then().statusCode(200).extract().asString());
    }

    Response post(int event, String key) {
        var request = given().port(port);
        if (key != null) request.header("Idempotency-Key", key);
        return request.post("/events/" + event + "/bookings");
    }

    JsonSchema schema(int status) {
        var node = contract.at("/paths/~1events~1{eventId}~1bookings/post/responses/" + status + "/content/application~1json/schema");
        if (node.has("$ref")) node = contract.at(node.get("$ref").asText().substring(1));
        assertThat(node.isObject()).isTrue();
        return JsonSchemaFactory.getInstance(SpecVersion.VersionFlag.V202012).getSchema(node);
    }

    void check(Response r, int status) throws Exception {
        r.then().statusCode(status).contentType("application/json");
        assertThat(schema(status).validate(mapper.readTree(r.asString()))).isEmpty();
    }

    void race(boolean retry) throws Exception {
        String a = UUID.randomUUID().toString();
        String b = retry ? a : UUID.randomUUID().toString();
        var gate = new CyclicBarrier(2);
        try (var pool = Executors.newVirtualThreadPerTaskExecutor()) {
            var first = pool.submit(() -> {gate.await(5, TimeUnit.SECONDS); return post(1,a);});
            var second = pool.submit(() -> {gate.await(5, TimeUnit.SECONDS); return post(1,b);});
            var x = first.get(15, TimeUnit.SECONDS);
            var y = second.get(15, TimeUnit.SECONDS);
            boolean won = x.statusCode()==201;
            var created = won ? x : y;
            var other = won ? y : x;
            check(created,201);
            check(other,retry ? 200 : 409);
            var replay = post(1,won ? a : b);
            check(replay,200);
            assertThat(replay.asString()).isEqualTo(created.asString());
            if (retry) assertThat(other.asString()).isEqualTo(created.asString());
            assertThat(db.queryForObject("SELECT remaining FROM events WHERE id=1", Integer.class)).isZero();
            assertThat(db.queryForObject("SELECT id FROM bookings WHERE event_id=1", UUID.class))
                .isEqualTo(UUID.fromString(created.jsonPath().getString("bookingId")));
        }
    }

    @RepeatedTest(5) void lastSeat() throws Exception {race(false);}
    @RepeatedTest(5) void simultaneousRetry() throws Exception {race(true);}

    @Test void rejectsBadRequests() throws Exception {
        check(post(1,null),400);
        check(post(1,"invalid"),400);
        check(post(99,UUID.randomUUID().toString()),404);
        assertThat(db.queryForObject("SELECT count(*) FROM bookings", Integer.class)).isZero();
    }

    @Test void missingBookingIdBreaksContract() {
        assertThat(schema(201).validate(mapper.createObjectNode().put("eventId",1))).isNotEmpty();
    }
}
