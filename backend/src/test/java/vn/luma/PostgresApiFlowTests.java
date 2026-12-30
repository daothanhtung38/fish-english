package vn.luma;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.test.context.ActiveProfiles;

/** Runs the same complete identity flow against real PostgreSQL in CI. */
@ActiveProfiles(value="test-postgres",inheritProfiles=false)
@EnabledIfEnvironmentVariable(named="POSTGRES_TEST_URL",matches=".+")
class PostgresApiFlowTests extends ApiFlowTests {}
