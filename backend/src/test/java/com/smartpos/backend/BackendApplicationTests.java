package com.smartpos.backend;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(properties = {
		"jwt.secret=TEST_ONLY_FAKE_JWT_SECRET_FOR_CONTEXT_BOOTSTRAP_1234567890",
		"jwt.expirationMs=86400000"
})
class BackendApplicationTests {

	@Test
	void contextLoads() {
	}

}
