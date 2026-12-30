package vn.luma.models.configuration;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** Typed local demo configuration, bound only when the local seed is enabled. */
@ConfigurationProperties(prefix = "luma")
public record DemoProperties(String demoPassword) {}
