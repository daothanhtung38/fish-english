package vn.luma;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.test.context.ActiveProfiles;
@ActiveProfiles(value="test-postgres",inheritProfiles=false)
@EnabledIfEnvironmentVariable(named="POSTGRES_TEST_URL",matches=".+")
class PostgresCatalogApiTests extends CatalogApiTests {}
