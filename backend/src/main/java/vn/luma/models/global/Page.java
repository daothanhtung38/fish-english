package vn.luma.models.global;

import java.util.List;

/** Common page response shared by paginated APIs. */
public record Page<T>(List<T> items, String nextCursor, boolean hasMore, long total) {}
