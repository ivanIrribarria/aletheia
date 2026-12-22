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
    Response spec;

    private final java.util.List<Object[]> exchanges = new java.util.concurrent.CopyOnWriteArrayList<>();
    private int iteration = 1;

    @AfterEach void saveHttp(TestInfo test) throws Exception {
        var name = test.getTestMethod().orElseThrow().getName();
        var out = java.nio.file.Path.of("target", "http");
        java.nio.file.Files.createDirectories(out);
        mapper.writeValue(out.resolve(name + "-" + iteration + ".json").toFile(), exchanges);
    }

    // One verified exchange per scenario. Only synthetic identifiers and numbers leave CI.
    void record(String name, String a, String b, String id, Response... responses) throws Exception {
        var trace = mapper.createArrayNode().add(a).add(b).add(id);
        for (Response response : responses) trace.add(response.statusCode()).add(response.time());
        java.nio.file.Files.writeString(java.nio.file.Path.of("target", name + ".json"), trace.toString());
    }

    @BeforeEach void reset() throws Exception {
        db.update("DELETE FROM bookings");
        db.update("UPDATE events SET remaining=1 WHERE id=1");
        spec = given().port(port).get("/openapi.json");
        exchanges.add(new Object[]{0, null, spec.statusCode(), spec.time(), null, spec.contentType()});
        contract = mapper.readTree(spec.then().statusCode(200).extract().asString());
    }

    Response post(int event, String key) {
        var request = given().port(port);
        if (key != null) request.header("Idempotency-Key", key);
        var response = request.post("/events/" + event + "/bookings");
        JsonNode body = null;
        try { body = mapper.readTree(response.asString()); }
        catch (java.io.IOException ignored) { /* malformed responses have no publishable fields */ }
        exchanges.add(new Object[]{event, key, response.statusCode(), response.time(), body, response.contentType()});
        return response;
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

    void race(boolean retry, RepetitionInfo repetition) throws Exception {
        iteration = repetition.getCurrentRepetition();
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
            assertThat(created.jsonPath().getInt("eventId")).isEqualTo(1);
            if (repetition.getCurrentRepetition() == 1)
                record(retry ? "simultaneousRetry" : "lastSeat", a, b,
                    created.jsonPath().getString("bookingId"), spec, x, y, replay);
        }
    }

    @Tag("backend")
    @RepeatedTest(5) void lastSeat(RepetitionInfo repetition) throws Exception {race(false, repetition);}
    @Tag("backend")
    @RepeatedTest(5) void simultaneousRetry(RepetitionInfo repetition) throws Exception {race(true, repetition);}

    @Tag("backend")
    @Test void rejectsBadRequests() throws Exception {
        String key = UUID.randomUUID().toString();
        Response missing = post(1,null), invalid = post(1,"invalid"), unknown = post(99,key);
        check(missing,400);
        check(invalid,400);
        check(unknown,404);
        assertThat(db.queryForObject("SELECT count(*) FROM bookings", Integer.class)).isZero();
        record("rejectsBadRequests", key, "", "", spec, missing, invalid, unknown);
    }

    @Tag("contracts")
    @Test void missingBookingIdBreaksContract() {
        assertThat(schema(201).validate(mapper.createObjectNode().put("eventId",1))).isNotEmpty();
    }
}
